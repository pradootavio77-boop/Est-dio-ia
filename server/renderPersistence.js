import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export function createRenderPersistence({
  supabase,
  supabaseUrl,
  serviceRoleKey,
  videoBucket = 'videos-finais',
  outputDir,
  workerId,
  leaseMs,
  fetchImpl = fetch
}) {
  async function persistirJobRender(job, renderData = {}, internal = {}) {
    if (!supabase || !job?.id) return;
    const registroJob = {
      id: job.id,
      user_id: job.userId || null,
      titulo: job.titulo || 'Meu vídeo',
      status: job.status,
      progresso: job.progresso || 0,
      video_url: job.videoUrl || null,
      arquivo_nome: job.fileName || null,
      tamanho_bytes: job.tamanhoBytes || null,
      duracao_segundos: job.duracaoSegundos || null,
      tempo_render_ms: job.tempoRenderMs || null,
      erro: job.erro || null,
      metricas: job.metricas || {},
      render_data: renderData,
      tentativas: job.tentativas || 0,
      max_tentativas: job.maxTentativas || 3,
      worker_id: job.status === 'renderizando' ? (internal.workerId || null) : null,
      lease_until: job.status === 'renderizando' ? (internal.leaseUntil || null) : null,
      criado_em: job.criadoEm,
      iniciado_em: job.iniciadoEm,
      concluido_em: job.concluidoEm
    };
    if (job.status === 'em_fila' && !internal.workerId) {
      const { error } = await supabase.from('render_jobs').upsert(registroJob);
      if (error) throw new Error(`Falha ao persistir job de render: ${error.message}`);
      return;
    }
    const { data, error } = await supabase.from('render_jobs').update(registroJob)
      .eq('id', job.id).eq('worker_id', internal.workerId || '').select('id');
    if (error) throw new Error(`Falha ao persistir job de render: ${error.message}`);
    if (!data?.length) {
      const erro = new Error('Este worker perdeu a reserva do job de render.');
      erro.renderWorkerLost = true;
      throw erro;
    }
  }

  async function claimRenderJob(jobId) {
    if (!supabase) return { claimed: false };
    // O token muda a cada claim, inclusive após reinícios com o mesmo worker
    // configurado; um processo antigo não herda novamente a propriedade.
    const claimWorkerId = `${workerId}:${randomUUID()}`;
    const { data, error } = await supabase.rpc('claim_render_job', {
      p_job_id: jobId,
      p_worker_id: claimWorkerId,
      p_lease_seconds: Math.ceil(leaseMs / 1000)
    });
    if (error) throw new Error(`Falha ao reservar job de render: ${error.message}`);
    if (data === true) return { claimed: true, workerId: claimWorkerId, leaseMs };
    const { data: atual, error: leituraErro } = await supabase.from('render_jobs')
      .select('id,user_id,titulo,status,progresso,video_url,arquivo_nome,tamanho_bytes,duracao_segundos,tempo_render_ms,erro,tentativas,max_tentativas,metricas,criado_em,iniciado_em,concluido_em')
      .eq('id', jobId).maybeSingle();
    if (leituraErro) throw leituraErro;
    if (atual && ['concluido', 'erro'].includes(atual.status)) {
      return { claimed: false, terminal: mapearJob(atual) };
    }
    return { claimed: false };
  }

  async function finalizarRenderPersistente(job, resultado, internal = {}) {
    if (!supabase || !job?.userId || !internal.workerId) {
      throw new Error('Não foi possível validar a reserva do vídeo final.');
    }
    if (!/^job-[a-zA-Z0-9_-]{1,120}$/.test(job.id)) {
      throw new Error('Identificador inválido para salvar o MP4.');
    }
    // Cada claim ganha um objeto imutável. Um worker antigo que termine o
    // upload depois de perder o lease não pode sobrescrever o MP4 do worker novo.
    internal.storagePath ||= `${job.userId}/${job.id}/${randomUUID()}.mp4`;
    const storagePath = internal.storagePath;
    const arquivo = path.join(outputDir, path.basename(resultado.fileName));
    const arquivoInfo = await fs.stat(arquivo);
    const storageUrl = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${encodeURIComponent(videoBucket)}/${storagePath.split('/').map(encodeURIComponent).join('/')}`;
    const uploadResponse = await fetchImpl(storageUrl, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'video/mp4',
        'Content-Length': String(arquivoInfo.size),
        'Cache-Control': '3600',
        'x-upsert': 'true'
      },
      body: createReadStream(arquivo),
      duplex: 'half'
    });
    if (!uploadResponse.ok) {
      const motivo = await uploadResponse.text();
      throw new Error(`Falha ao salvar MP4 no Supabase Storage (${uploadResponse.status}): ${motivo.slice(0, 300)}`);
    }

    const { data, error } = await supabase.rpc('complete_render_job', {
      p_job_id: job.id,
      p_worker_id: internal.workerId,
      p_user_id: job.userId,
      p_storage_path: storagePath,
      p_arquivo_nome: resultado.fileName,
      p_tamanho_bytes: resultado.tamanhoBytes,
      p_duracao_segundos: resultado.duracaoSegundos,
      p_tempo_render_ms: resultado.tempoRenderMs,
      p_metricas: resultado.metricas || {}
    });
    if (!error && data === true) return;

    const { data: atual, error: leituraErro } = await supabase.from('render_jobs')
      .select('status,user_id,worker_id').eq('id', job.id).maybeSingle();
    if (!leituraErro && atual?.status === 'concluido' && atual.user_id === job.userId) {
      const { data: video, error: videoError } = await supabase.from('videos_finais')
        .select('storage_path').eq('render_job_id', job.id).eq('user_id', job.userId).maybeSingle();
      if (!videoError && video?.storage_path === storagePath) return;
    }
    if (!leituraErro && atual?.status === 'renderizando' && atual.worker_id !== internal.workerId) {
      const erroWorker = new Error('Este worker perdeu a reserva antes de finalizar o MP4.');
      erroWorker.renderWorkerLost = true;
      throw erroWorker;
    }
    throw new Error(error?.message || 'O banco não confirmou a finalização do job.');
  }

  return { persistirJobRender, claimRenderJob, finalizarRenderPersistente };
}

function mapearJob(row) {
  return {
    id: row.id,
    userId: row.user_id,
    titulo: row.titulo,
    status: row.status,
    progresso: row.progresso,
    videoUrl: row.video_url,
    fileName: row.arquivo_nome,
    tamanhoBytes: row.tamanho_bytes,
    duracaoSegundos: row.duracao_segundos,
    tempoRenderMs: row.tempo_render_ms,
    erro: row.erro,
    tentativas: row.tentativas || 0,
    maxTentativas: row.max_tentativas || 3,
    metricas: row.metricas,
    criadoEm: row.criado_em,
    iniciadoEm: row.iniciado_em,
    concluidoEm: row.concluido_em
  };
}
