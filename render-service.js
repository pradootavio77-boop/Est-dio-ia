import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ENTRY = './src/remotion.jsx';
const DEFAULT_OUTPUT_DIR = process.env.OUTPUT_DIR || './out';
const BROWSER_EXECUTABLE = process.env.REMOTION_BROWSER_EXECUTABLE || null;
const RENDER_CONCURRENCY = Math.max(1, Number(process.env.RENDER_CONCURRENCY) || 1);
const RENDER_MAX_QUEUE = Math.max(1, Number(process.env.RENDER_MAX_QUEUE) || 10);
const MAX_RENDER_TIMEOUT_MS = Math.max(30000, Number(process.env.MAX_RENDER_TIMEOUT_MS) || 600000);
const RENDER_LEASE_MS = Math.max(30 * 60 * 1000, MAX_RENDER_TIMEOUT_MS + 20 * 60 * 1000);
const MAX_JOBS_MEMORIA = 100;

let serveUrlPromise = null;
let filaRenderizacao = Promise.resolve();
let jobsAtivos = 0;

// Registro em memória dos jobs recentes (também pode ser persistido via callback no Supabase)
const jobs = new Map();

export function obterDiretorioSaida() {
  return path.resolve(DEFAULT_OUTPUT_DIR);
}

async function obterBundle() {
  if (!serveUrlPromise) {
    serveUrlPromise = import('@remotion/bundler').then(({ bundle }) => bundle({
      entryPoint: path.resolve(ENTRY)
    })).catch((erro) => {
      serveUrlPromise = null;
      throw erro;
    });
  }

  return serveUrlPromise;
}

function capturarUsoMemoria() {
  const mem = process.memoryUsage();
  return {
    rssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
    heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
    heapTotalMb: Number((mem.heapTotal / (1024 * 1024)).toFixed(1))
  };
}

function sanitizarJobPublico(job) {
  if (!job) return null;
  return {
    id: job.id,
    userId: job.userId || null,
    titulo: job.titulo,
    status: job.status,
    progresso: job.progresso,
    videoUrl: job.videoUrl,
    fileName: job.fileName,
    tamanhoBytes: job.tamanhoBytes,
    duracaoSegundos: job.duracaoSegundos,
    tempoRenderMs: job.tempoRenderMs,
    erro: job.erro,
    tentativas: job.tentativas || 0,
    maxTentativas: job.maxTentativas || 3,
    metricas: job.metricas,
    criadoEm: job.criadoEm,
    iniciadoEm: job.iniciadoEm,
    concluidoEm: job.concluidoEm
  };
}

function podarJobsAntigos() {
  if (jobs.size <= MAX_JOBS_MEMORIA) return;
  const ordenados = Array.from(jobs.values()).sort(
    (a, b) => new Date(a.criadoEm) - new Date(b.criadoEm)
  );
  for (const job of ordenados) {
    if (jobs.size <= MAX_JOBS_MEMORIA) break;
    if (job.status === 'concluido' || job.status === 'erro') {
      jobs.delete(job.id);
    }
  }
}

const ESPERA_CANCELAMENTO_MS = 30000;

// Recuperado da branch do Claude (64394d3): no tempo limite, cancela de fato
// o renderMedia e espera ele encerrar antes de liberar a fila. Sem isso, uma
// renderização antiga poderia continuar consumindo memória/CPU e disputar o
// arquivo de saída com outro job.
export async function executarComCancelamento(executar, timeoutMs, {
  esperaCancelamentoMs = ESPERA_CANCELAMENTO_MS,
  criarSinal = async () => (await import('@remotion/renderer')).makeCancelSignal()
} = {}) {
  const { cancelSignal, cancel } = await criarSinal();
  const controle = { cancelado: false };
  const tarefa = Promise.resolve().then(() => executar({ cancelSignal, controle }));
  let timer;

  const limite = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controle.cancelado = true;
      const erro = new Error(
        `A renderização ultrapassou o limite de tempo (${Math.round(timeoutMs / 1000)}s). Tente um vídeo mais curto ou aumente os recursos do servidor.`
      );
      erro.renderTimeout = true;
      try { cancel(); } catch {}
      reject(erro);
    }, timeoutMs);
  });

  try {
    return await Promise.race([tarefa, limite]);
  } catch (erro) {
    if (controle.cancelado) {
      let espera;
      await Promise.race([
        tarefa.catch(() => {}),
        new Promise(resolve => {
          espera = setTimeout(resolve, esperaCancelamentoMs);
        })
      ]);
      clearTimeout(espera);
    }
    throw erro;
  } finally {
    clearTimeout(timer);
  }
}

export async function executarTentativasRender(operacao, {
  tentativasIniciais = 0,
  maxTentativas = 3,
  aoIniciar = async () => {},
  aoFalhar = async () => {},
  esperar = ms => new Promise(resolve => setTimeout(resolve, ms))
} = {}) {
  let erroFinal;
  for (let tentativa = Math.max(0, Number(tentativasIniciais) || 0) + 1;
    tentativa <= Math.max(1, Number(maxTentativas) || 3);
    tentativa += 1) {
    await aoIniciar(tentativa);
    try {
      return await operacao(tentativa);
    } catch (erro) {
      erroFinal = erro;
      await aoFalhar(erro, tentativa);
      // Depois do timeout o renderMedia foi cancelado via cancelSignal; mesmo
      // assim não repetimos automaticamente para não disputar recursos ou o
      // arquivo caso o cancelamento não tenha terminado dentro da espera.
      if (erro.renderTimeout) break;
      if (tentativa < maxTentativas) await esperar(Math.min(30000, 1000 * 2 ** (tentativa - 1)));
    }
  }
  throw erroFinal || new Error('Não há tentativas restantes para este job.');
}

export function precisaRender3D({ videoType = '', motor = '', scenes = [] } = {}) {
  if (videoType === 'animacao_3d' || motor === 'rig_3d') return true;
  return Array.isArray(scenes) && scenes.some(
    s => s && (s.motor === 'rig_3d' || s.characterRenderMode === 'rig_3d')
  );
}

export async function renderizarVideo({
  title = 'Meu vídeo criado no Estúdio IA',
  background = '#101a35',
  estiloVisual = '',
  videoType = 'animacao_2d',
  motor = '',
  aspectRatio = '16:9',
  formato = '',
  resolution = '1080p',
  sceneNumber = null,
  totalScenes = null,
  showSubtitles = true,
  subtitles = [],
  durationInSeconds = 10,
  characters = [],
  scenes = [],
  sceneDurations = [],
  audioClips = [],
  renderJobId = '',
  onProgress = null,
  cancelSignal,
  controle
}) {
  const { renderMedia, selectComposition } = await import('@remotion/renderer');
  const outputDir = obterDiretorioSaida();
  await fs.mkdir(outputDir, { recursive: true });

  const serveUrl = await obterBundle();

  const inputProps = {
    title,
    background,
    estiloVisual,
    videoType,
    motor,
    aspectRatio: aspectRatio || formato || '16:9',
    resolution,
    sceneNumber,
    totalScenes,
    showSubtitles,
    subtitles,
    characters,
    scenes,
    sceneDurations,
    audioClips
  };

  const usarWebGL3D = precisaRender3D({ videoType, motor, scenes });
  const concurrencyEfetiva = usarWebGL3D ? 1 : RENDER_CONCURRENCY;

  // Permite usar um Chromium instalado no sistema (container/imagem própria)
  // e ativa automaticamente gl: 'swangle' quando houver cena rig_3d (WebGL CPU).
  const opcoesNavegador = {
    ...(BROWSER_EXECUTABLE ? { browserExecutable: BROWSER_EXECUTABLE } : {}),
    ...(usarWebGL3D ? { chromiumOptions: { gl: 'swangle' } } : {})
  };

  if (controle?.cancelado) throw new Error('Renderização cancelada.');
  const composition = await selectComposition({
    serveUrl,
    id: 'EstudioIA',
    inputProps,
    ...opcoesNavegador
  });
  if (controle?.cancelado) throw new Error('Renderização cancelada.');

  const duracaoCalculada = sceneDurations.length
    ? sceneDurations.reduce(
        (total, valor) => total + Math.max(1, Number(valor) || 5),
        0
      )
    : durationInSeconds;

  const duracaoFinal = Math.min(
    1800,
    Math.max(1, Number(duracaoCalculada) || 10)
  );

  const durationInFrames = Math.max(
    1,
    Math.ceil(duracaoFinal * composition.fps)
  );

  const safeJobId = /^[a-zA-Z0-9_-]{1,100}$/.test(renderJobId) ? renderJobId : '';
  const fileName = safeJobId
    ? `video-${safeJobId}.mp4`
    : `video-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.mp4`;
  const outputLocation = path.resolve(outputDir, fileName);

  const memoriaAntes = capturarUsoMemoria();
  const inicio = Date.now();

  if (controle?.cancelado) throw new Error('Renderização cancelada.');
  await renderMedia({
    cancelSignal,
    composition: {
      ...composition,
      durationInFrames
    },
    serveUrl,
    codec: 'h264',
    audioCodec: 'aac',
    outputLocation,
    inputProps,
    ...opcoesNavegador,
    concurrency: concurrencyEfetiva,
    onProgress: info => {
      if (typeof onProgress === 'function') {
        const pct = Math.min(99, Math.max(0, Math.round((info?.progress || 0) * 100)));
        onProgress(pct);
      }
    }
  }).catch(async erro => {
    // Remove apenas o MP4 incompleto desta própria renderização.
    await fs.rm(outputLocation, { force: true }).catch(() => {});
    throw erro;
  });

  const stat = await fs.stat(outputLocation);
  const tempoRenderMs = Date.now() - inicio;
  const memoriaDepois = capturarUsoMemoria();

  return {
    fileName,
    outputLocation,
    tamanhoBytes: stat.size,
    duracaoSegundos: duracaoFinal,
    tempoRenderMs,
    metricas: {
      memoriaAntes,
      memoriaDepois,
      concurrency: concurrencyEfetiva,
      webgl3d: usarWebGL3D,
      aspectRatio: inputProps.aspectRatio,
      videoType: inputProps.videoType,
      fps: composition.fps,
      durationInFrames
    }
  };
}

export function obterStatusFila() {
  const todos = Array.from(jobs.values());
  const emFila = todos.filter(j => j.status === 'em_fila').length;
  const renderizando = todos.filter(j => j.status === 'renderizando').length;
  const concluidos = todos.filter(j => j.status === 'concluido').length;
  const erros = todos.filter(j => j.status === 'erro').length;

  return {
    emFila,
    renderizando,
    jobsAtivos,
    concluidos,
    erros,
    limiteFila: RENDER_MAX_QUEUE,
    concorrencia: RENDER_CONCURRENCY,
    timeoutMs: MAX_RENDER_TIMEOUT_MS,
    memoria: capturarUsoMemoria(),
    uptimeSegundos: Math.round(process.uptime())
  };
}

export function obterJobRender(jobId, userId = null) {
  const job = jobs.get(jobId);
  if (!job) return null;
  if (userId && job.userId !== userId) {
    return null;
  }
  return sanitizarJobPublico(job);
}

export function listarJobsRender(userId = null) {
  return Array.from(jobs.values())
    .filter(job => !userId || job.userId === userId)
    .sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm))
    .slice(0, 30)
    .map(sanitizarJobPublico);
}

function agendarExecucao(job, opcoes, onUpdate, onClaim, onFinalize) {
  let notificacoes = Promise.resolve();
  const notificar = () => {
    const atual = notificacoes.then(async () => {
      if (typeof onUpdate === 'function') {
        if (job.status === 'renderizando' && job.workerId) {
          job.leaseUntil = new Date(Date.now() + (job.leaseMs || RENDER_LEASE_MS)).toISOString();
        }
        await onUpdate(sanitizarJobPublico(job), opcoes, job);
      }
    });
    notificacoes = atual.catch(() => {});
    return atual;
  };

  const finalizar = async resultado => {
    job.fileName = resultado.fileName;
    job.videoUrl = `/api/videos/by-job/${encodeURIComponent(job.id)}/content`;
    job.tamanhoBytes = resultado.tamanhoBytes;
    job.duracaoSegundos = resultado.duracaoSegundos;
    job.tempoRenderMs = resultado.tempoRenderMs;
    job.metricas = resultado.metricas;
    job.progresso = 100;
    job.erro = null;
    if (onFinalize) await onFinalize(sanitizarJobPublico(job), resultado, job);
    else await notificar();
    job.status = 'concluido';
    job.concluidoEm = new Date().toISOString();
    job.workerId = null;
    job.leaseUntil = null;
    return true;
  };

  const agendarFinalizacao = resultado => {
    const timer = setTimeout(async () => {
      if (job.status !== 'renderizando' || !job.fileName || job.finalizando) return;
      job.finalizando = true;
      try {
        await finalizar(resultado);
      } catch (erro) {
        if (erro?.renderWorkerLost) {
          jobs.delete(job.id);
          return;
        }
        job.erro = `MP4 renderizado; armazenamento pendente: ${erro.message || 'falha transitória'}`;
        try { await notificar(); } catch {}
        agendarFinalizacao(resultado);
      } finally {
        job.finalizando = false;
      }
    }, 30000);
    timer.unref?.();
  };

  const execucao = filaRenderizacao.then(async () => {
    if (typeof onClaim === 'function') {
      let claim = null;
      try { claim = await onClaim(job.id); } catch {}
      if (claim?.terminal) {
        Object.assign(job, claim.terminal);
        return null;
      }
      if (!claim?.claimed) {
        const timer = setTimeout(() => agendarExecucao(job, opcoes, onUpdate, onClaim, onFinalize), 30000);
        timer.unref?.();
        return null;
      }
      job.workerId = claim.workerId;
      job.leaseMs = claim.leaseMs || RENDER_LEASE_MS;
      job.leaseUntil = new Date(Date.now() + job.leaseMs).toISOString();
    }
    jobsAtivos += 1;
    try {
      job.status = 'renderizando';
      job.iniciadoEm = job.iniciadoEm || new Date().toISOString();
      job.progresso = Math.max(1, job.progresso || 0);
      await notificar();

      const resultado = await executarTentativasRender(
        () => executarComCancelamento(
          ({ cancelSignal, controle }) => renderizarVideo({
            ...opcoes,
            renderJobId: job.id,
            cancelSignal,
            controle,
            onProgress: pct => {
              if (pct !== job.progresso) {
                job.progresso = pct;
                void notificar().catch(() => {});
              }
            }
          }),
          MAX_RENDER_TIMEOUT_MS
        ),
        {
          tentativasIniciais: job.tentativas,
          maxTentativas: job.maxTentativas,
          aoIniciar: tentativa => {
            job.tentativas = tentativa;
            return notificar();
          },
          aoFalhar: (erro) => {
            job.erro = erro.message || 'Falha desconhecida ao renderizar o vídeo.';
            return notificar();
          }
        }
      );

      if (onFinalize) {
        job.finalizando = true;
        try {
          let persistido = false;
          let erroPersistencia;
          for (let tentativa = 0; tentativa < 3; tentativa += 1) {
            try {
              await finalizar(resultado);
              persistido = true;
              break;
            } catch (erro) {
              erroPersistencia = erro;
              if (erro?.renderWorkerLost) break;
              if (tentativa < 2) await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** tentativa));
            }
          }
          if (!persistido) {
            if (erroPersistencia?.renderWorkerLost) {
              jobs.delete(job.id);
              return null;
            }
            job.erro = `MP4 renderizado; armazenamento pendente: ${erroPersistencia?.message || 'falha transitória'}`;
            await notificar();
            agendarFinalizacao(resultado);
            return null;
          }
        } finally {
          job.finalizando = false;
        }
      } else {
        await finalizar(resultado);
      }
      return resultado;
    } catch (erro) {
      job.status = 'erro';
      job.erro = erro.message || 'Falha desconhecida ao renderizar o vídeo.';
      job.concluidoEm = new Date().toISOString();
      try { await notificar(); }
      catch (persistErro) {
        if (persistErro?.renderWorkerLost) jobs.delete(job.id);
      }
      if (job.status === 'concluido') return job;
      job.workerId = null;
      job.leaseUntil = null;
      throw erro;
    } finally {
      jobsAtivos = Math.max(0, jobsAtivos - 1);
    }
  });
  filaRenderizacao = execucao.catch(() => {});
  return execucao;
}

export async function enfileirarRender(opcoes, { userId = null, onUpdate = null, onClaim = null, onFinalize = null, id = null, tentativas = 0, maxTentativas = 3, status = 'em_fila', persistInicial = true, restauracao = false } = {}) {
  const pendentes = Array.from(jobs.values()).filter(
    j => j.status === 'em_fila' || j.status === 'renderizando'
  ).length;

  if (!restauracao && pendentes >= RENDER_MAX_QUEUE) {
    const err = new Error(
      `A fila de renderização está cheia (${RENDER_MAX_QUEUE} jobs). Aguarde um vídeo terminar e tente novamente.`
    );
    err.status = 429;
    throw err;
  }

  const jobId = id || `job-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const job = {
    id: jobId,
    userId,
    titulo: String(opcoes.title || 'Meu vídeo'),
    status: status === 'renderizando' ? 'em_fila' : status,
    progresso: 0,
    videoUrl: null,
    fileName: null,
    tamanhoBytes: null,
    duracaoSegundos: Number(opcoes.durationInSeconds) || null,
    tempoRenderMs: null,
    erro: null,
    tentativas: Number(tentativas) || 0,
    maxTentativas: Math.min(5, Math.max(1, Number(maxTentativas) || 3)),
    renderData: opcoes,
    metricas: {
      memoriaCriacao: capturarUsoMemoria()
    },
    criadoEm: new Date().toISOString(),
    iniciadoEm: null,
    concluidoEm: null
  };

  jobs.set(jobId, job);
  podarJobsAntigos();

  try {
    if (persistInicial && typeof onUpdate === 'function') await onUpdate(sanitizarJobPublico(job), opcoes, job);
  } catch (erro) {
    jobs.delete(jobId);
    throw erro;
  }
  const execucao = agendarExecucao(job, opcoes, onUpdate, onClaim, onFinalize);

  return {
    job: sanitizarJobPublico(job),
    promise: execucao
  };
}

export async function restaurarJobsRender(registros = [], { onUpdate = null, onClaim = null, onFinalize = null } = {}) {
  const restaurados = [];
  for (const registro of registros) {
    const opcoes = registro.render_data || {};
    if (!registro.id || !registro.user_id || !Object.keys(opcoes).length) continue;
    const { job } = await enfileirarRender(opcoes, {
      id: registro.id,
      userId: registro.user_id,
      tentativas: registro.tentativas,
      maxTentativas: registro.max_tentativas,
      status: 'em_fila',
      onUpdate,
      onClaim,
      onFinalize,
      persistInicial: false,
      restauracao: true
    });
    restaurados.push(job.id);
  }
  return restaurados;
}

// Mantido compatível com chamadas síncronas existentes em /api/render
export async function renderVideo(opcoes, meta = {}) {
  const { promise } = await enfileirarRender(opcoes, meta);
  return promise;
}
