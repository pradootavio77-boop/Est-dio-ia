// Teste ponta a ponta do backend real com um Supabase falso em memória.
// Só roda quando E2E_RENDER=1 e há um Chromium configurado em
// REMOTION_BROWSER_EXECUTABLE (além de FFmpeg/ffprobe no PATH).
// Execute:
//   E2E_RENDER=1 REMOTION_BROWSER_EXECUTABLE=/caminho/chromium \
//     node --test tests/render-e2e.test.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';

const E2E_ATIVO = process.env.E2E_RENDER === '1' && Boolean(process.env.REMOTION_BROWSER_EXECUTABLE);
const USUARIO_A = '11111111-1111-4111-8111-111111111111';
const USUARIO_B = '22222222-2222-4222-8222-222222222222';
const TOKEN_A = 'token-user-a';
const TOKEN_B = 'token-user-b';
const SERVICE_KEY = 'fake-service-role-key';
const BUCKET = 'videos-finais';

function listen(server) {
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

async function lerCorpo(req) {
  const partes = [];
  for await (const parte of req) partes.push(parte);
  return Buffer.concat(partes);
}

function projetar(row, select) {
  if (!select || select.trim() === '*') return { ...row };
  const campos = select.split(',').map(c => c.trim()).filter(Boolean);
  return Object.fromEntries(campos.map(campo => [campo, row[campo] ?? null]));
}

function combinaFiltros(row, params, ignorar) {
  for (const [chave, valor] of params) {
    if (ignorar.has(chave)) continue;
    if (valor.startsWith('eq.')) {
      if (String(row[chave] ?? '') !== valor.slice(3)) return false;
    } else if (valor.startsWith('neq.')) {
      if (String(row[chave] ?? '') === valor.slice(4)) return false;
    } else if (valor.startsWith('is.')) {
      const alvo = valor.slice(3);
      if (alvo === 'null' && row[chave] !== null && row[chave] !== undefined) return false;
    } else if (valor.startsWith('in.(') && valor.endsWith(')')) {
      const lista = valor.slice(4, -1).split(',').map(item => item.replace(/^"|"$/g, ''));
      if (!lista.includes(String(row[chave] ?? ''))) return false;
    } else if (valor.startsWith('gt.')) {
      if (!(String(row[chave] ?? '') > valor.slice(3))) return false;
    }
  }
  return true;
}

function usuarioDoToken(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (token === TOKEN_A) return USUARIO_A;
  if (token === TOKEN_B) return USUARIO_B;
  return null;
}

function criarSupabaseFalso() {
  const estado = {
    tabelas: {
      render_jobs: [],
      videos_finais: [],
      agent_runs: []
    },
    storage: new Map(),
    rpc: [],
    requisicoes: []
  };

  function acharTabela(nome) {
    if (!estado.tabelas[nome]) estado.tabelas[nome] = [];
    return estado.tabelas[nome];
  }

  function respostaJson(res, status, body) {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(body === undefined ? '' : JSON.stringify(body));
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      estado.requisicoes.push(`${req.method} ${url.pathname}`);

      if (url.pathname === '/auth/v1/user') {
        const userId = usuarioDoToken(req);
        if (!userId) return respostaJson(res, 401, { message: 'invalid token' });
        return respostaJson(res, 200, {
          id: userId,
          aud: 'authenticated',
          role: 'authenticated',
          email: `${userId}@example.test`,
          app_metadata: { provider: 'email', providers: ['email'] },
          user_metadata: {},
          created_at: '2026-01-01T00:00:00.000Z'
        });
      }

      if (url.pathname.startsWith('/rest/v1/rpc/')) {
        const funcao = url.pathname.split('/').pop();
        const params = JSON.parse((await lerCorpo(req)).toString('utf8') || '{}');
        estado.rpc.push({ funcao, params });

        if (funcao === 'claim_render_job') {
          const job = acharTabela('render_jobs').find(item => item.id === params.p_job_id);
          if (!job || !params.p_worker_id) return respostaJson(res, 200, false);
          const expirado = !job.lease_until || new Date(job.lease_until).getTime() < Date.now();
          const podeReservar = job.status === 'em_fila' || (job.status === 'renderizando' && expirado);
          if (!podeReservar) return respostaJson(res, 200, false);
          const lease = Math.min(21600, Math.max(1800, Number(params.p_lease_seconds) || 1800));
          job.status = 'renderizando';
          job.worker_id = params.p_worker_id;
          job.lease_until = new Date(Date.now() + lease * 1000).toISOString();
          job.iniciado_em ||= new Date().toISOString();
          job.progresso = Math.max(Number(job.progresso) || 0, 1);
          return respostaJson(res, 200, true);
        }

        if (funcao === 'complete_render_job') {
          const jobs = acharTabela('render_jobs');
          const videos = acharTabela('videos_finais');
          const job = jobs.find(item => item.id === params.p_job_id);
          const padrao = new RegExp(
            `^${params.p_user_id}/${params.p_job_id}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.mp4$`
          );
          if (!job || job.user_id !== params.p_user_id || !padrao.test(String(params.p_storage_path || ''))) {
            return respostaJson(res, 200, false);
          }
          if (job.status === 'concluido') {
            const existente = videos.find(item => item.render_job_id === job.id);
            return respostaJson(res, 200, Boolean(
              existente && existente.user_id === params.p_user_id && existente.storage_path === params.p_storage_path
            ));
          }
          if (job.status !== 'renderizando' || job.worker_id !== params.p_worker_id) {
            return respostaJson(res, 200, false);
          }
          let video = videos.find(item => item.render_job_id === job.id);
          if (!video) {
            video = { id: randomUUID(), criado_em: new Date().toISOString() };
            videos.push(video);
          }
          Object.assign(video, {
            user_id: job.user_id,
            titulo: job.titulo,
            storage_path: params.p_storage_path,
            render_job_id: job.id,
            tamanho_bytes: params.p_tamanho_bytes,
            duracao_segundos: params.p_duracao_segundos,
            formato: 'mp4',
            origem: 'servidor',
            atualizado_em: new Date().toISOString()
          });
          Object.assign(job, {
            status: 'concluido',
            progresso: 100,
            video_url: `/api/videos/by-job/${job.id}/content`,
            arquivo_nome: params.p_arquivo_nome,
            tamanho_bytes: params.p_tamanho_bytes,
            duracao_segundos: params.p_duracao_segundos,
            tempo_render_ms: params.p_tempo_render_ms,
            metricas: params.p_metricas || {},
            erro: null,
            concluido_em: new Date().toISOString(),
            worker_id: null,
            lease_until: null
          });
          return respostaJson(res, 200, true);
        }

        return respostaJson(res, 404, { message: `RPC desconhecida: ${funcao}` });
      }

      if (url.pathname.startsWith('/rest/v1/')) {
        const tabela = decodeURIComponent(url.pathname.slice('/rest/v1/'.length));
        const linhas = acharTabela(tabela);
        const params = Array.from(url.searchParams.entries());
        const select = url.searchParams.get('select') || '*';
        const singular = String(req.headers.accept || '').includes('application/vnd.pgrst.object+json');
        const ignorar = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);

        if (req.method === 'GET' || req.method === 'HEAD') {
          let resultado = linhas.filter(row => combinaFiltros(row, params, ignorar));
          const order = url.searchParams.get('order');
          if (order) {
            const [campo, direcao] = order.split('.');
            resultado = [...resultado].sort((a, b) => {
              const va = a[campo] ?? '';
              const vb = b[campo] ?? '';
              const cmp = va < vb ? -1 : va > vb ? 1 : 0;
              return direcao?.startsWith('desc') ? -cmp : cmp;
            });
          }
          const limit = Number(url.searchParams.get('limit'));
          if (Number.isFinite(limit) && limit > 0) resultado = resultado.slice(0, limit);
          const projetado = resultado.map(row => projetar(row, select));
          if (singular) {
            if (projetado.length !== 1) {
              return respostaJson(res, 406, {
                code: 'PGRST116',
                details: `The result contains ${projetado.length} rows`,
                message: 'JSON object requested, multiple (or no) rows returned'
              });
            }
            return respostaJson(res, 200, projetado[0]);
          }
          return respostaJson(res, 200, projetado);
        }

        if (req.method === 'POST') {
          const corpo = JSON.parse((await lerCorpo(req)).toString('utf8') || '[]');
          const itens = Array.isArray(corpo) ? corpo : [corpo];
          const onConflict = url.searchParams.get('on_conflict');
          const prefer = String(req.headers.prefer || '').toLowerCase();
          const merge = prefer.includes('merge-duplicates') || prefer.includes('resolution=merge');
          const representacao = prefer.includes('return=representation');
          const gravados = [];
          for (const item of itens) {
            const chaves = onConflict ? onConflict.split(',') : ['id'];
            const existente = linhas.find(row => chaves.every(chave => String(row[chave]) === String(item[chave])));
            if (existente) {
              if (!merge) return respostaJson(res, 409, { code: '23505', message: 'duplicate key' });
              Object.assign(existente, item);
              gravados.push(existente);
            } else {
              const novo = { ...item };
              linhas.push(novo);
              gravados.push(novo);
            }
          }
          if (!representacao) {
            res.writeHead(201);
            return res.end();
          }
          return respostaJson(res, 201, gravados.map(row => projetar(row, select)));
        }

        if (req.method === 'PATCH') {
          const corpo = JSON.parse((await lerCorpo(req)).toString('utf8') || '{}');
          const prefer = String(req.headers.prefer || '').toLowerCase();
          const representacao = prefer.includes('return=representation');
          const atualizados = [];
          for (const row of linhas) {
            if (!combinaFiltros(row, params, ignorar)) continue;
            Object.assign(row, corpo);
            atualizados.push(row);
          }
          if (!representacao) {
            res.writeHead(204);
            return res.end();
          }
          return respostaJson(res, 200, atualizados.map(row => projetar(row, select)));
        }

        return respostaJson(res, 405, { message: 'método não suportado no fake' });
      }

      if (url.pathname.startsWith(`/storage/v1/object/${BUCKET}/`)) {
        const prefixo = `/storage/v1/object/${BUCKET}/`;
        const caminho = url.pathname.slice(prefixo.length).split('/').map(decodeURIComponent).join('/');
        if (req.method === 'POST' || req.method === 'PUT') {
          const bytes = await lerCorpo(req);
          estado.storage.set(caminho, bytes);
          return respostaJson(res, 200, { Key: `${BUCKET}/${caminho}` });
        }
        if (req.method === 'GET' || req.method === 'HEAD') {
          const bytes = estado.storage.get(caminho);
          if (!bytes) return respostaJson(res, 404, { message: 'not found' });
          const range = req.headers.range;
          if (range) {
            const match = /^bytes=(\d*)-(\d*)$/.exec(String(range));
            if (!match) {
              res.writeHead(416, { 'content-type': 'application/json' });
              return res.end(JSON.stringify({ message: 'invalid range' }));
            }
            const inicio = match[1] ? Number(match[1]) : 0;
            const fim = match[2] ? Math.min(Number(match[2]), bytes.length - 1) : bytes.length - 1;
            if (inicio > fim || inicio >= bytes.length) {
              res.writeHead(416, {
                'content-type': 'application/json',
                'content-range': `bytes */${bytes.length}`
              });
              return res.end(JSON.stringify({ message: 'range not satisfiable' }));
            }
            const parte = bytes.subarray(inicio, fim + 1);
            res.writeHead(206, {
              'content-type': 'video/mp4',
              'content-length': parte.length,
              'content-range': `bytes ${inicio}-${fim}/${bytes.length}`,
              'accept-ranges': 'bytes'
            });
            return res.end(parte);
          }
          res.writeHead(200, {
            'content-type': 'video/mp4',
            'content-length': bytes.length,
            'accept-ranges': 'bytes'
          });
          return res.end(bytes);
        }
      }

      respostaJson(res, 404, { message: 'rota não encontrada no fake' });
    } catch (erro) {
      respostaJson(res, 500, { message: erro.message });
    }
  });

  return { server, estado };
}

async function iniciarServidor({ fakeUrl, outputDir, log }) {
  const probe = createServer();
  const port = await new Promise(resolve => {
    probe.listen(0, '127.0.0.1', () => {
      const escolhida = probe.address().port;
      probe.close(() => resolve(escolhida));
    });
  });

  const app = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      SUPABASE_URL: fakeUrl,
      SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
      SUPABASE_VIDEO_BUCKET: BUCKET,
      AI_ENCRYPTION: '0'.repeat(64),
      OUTPUT_DIR: outputDir,
      RENDER_WORKER_ID: 'e2e-local-worker',
      RENDER_CONCURRENCY: '1',
      MAX_RENDER_TIMEOUT_MS: '180000',
      TEMP_MAX_AGE_MS: '60000'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  app.stdout.on('data', chunk => { if (log) log.text += chunk.toString(); });
  app.stderr.on('data', chunk => { if (log) log.text += chunk.toString(); });

  const base = `http://127.0.0.1:${port}`;
  for (let tentativa = 0; tentativa < 200; tentativa += 1) {
    if (app.exitCode !== null) break;
    try {
      const resp = await fetch(`${base}/api/status`);
      if (resp.ok) return { app, base, port };
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  const detalhe = log?.text || '';
  throw new Error(`Servidor não iniciou: ${detalhe.slice(-2000)}`);
}

async function pararServidor(app) {
  if (!app || app.exitCode !== null) return;
  app.kill('SIGTERM');
  await Promise.race([once(app, 'exit'), new Promise(resolve => setTimeout(resolve, 5000))]);
  if (app.exitCode === null) app.kill('SIGKILL');
}

async function aguardarJob(base, token, jobId, timeoutMs = 180000) {
  const inicio = Date.now();
  let ultimo = null;
  while (Date.now() - inicio < timeoutMs) {
    const resp = await fetch(`${base}/api/render/jobs/${jobId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    const dados = await resp.json();
    if (resp.ok && dados.sucesso) {
      ultimo = dados.job;
      if (dados.job.status === 'concluido') return dados.job;
      if (dados.job.status === 'erro') {
        throw new Error(`Job falhou: ${dados.job.erro || 'sem mensagem'}`);
      }
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error(`Tempo esgotado aguardando job ${jobId}; último estado: ${JSON.stringify(ultimo)}`);
}

const PAYLOAD_CURTO = {
  title: 'Render E2E local',
  background: '#101a35',
  durationInSeconds: 1,
  characters: [],
  scenes: [{ name: 'Cena única', description: 'Teste real de renderização', duration: 1, background: '#1e3a8a' }],
  sceneDurations: [1],
  audioClips: []
};

test('E2E real: auth, isolamento, fila, render MP4, Storage, biblioteca e Range', { skip: !E2E_ATIVO }, async t => {
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-e2e-'));
  const fake = criarSupabaseFalso();
  const fakePort = await listen(fake.server);
  const fakeUrl = `http://127.0.0.1:${fakePort}`;
  const log = { text: '' };
  let servidor = null;

  t.after(async () => {
    await pararServidor(servidor?.app);
    fake.server.closeAllConnections?.();
    fake.server.closeAllConnections?.();
    await new Promise(resolve => fake.server.close(() => resolve()));
    await rm(outputDir, { recursive: true, force: true });
  });

  servidor = await iniciarServidor({ fakeUrl, outputDir, log });
  const base = servidor.base;

  // Autenticação obrigatória.
  assert.equal((await fetch(`${base}/api/render/jobs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 401);
  assert.equal((await fetch(`${base}/api/render/jobs`, { headers: { Authorization: 'Bearer token-invalido' } })).status, 401);

  // Política de mídia bloqueia URL externa antes de qualquer render.
  const bloqueado = await fetch(`${base}/api/render`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({ ...PAYLOAD_CURTO, scenes: [{ ...PAYLOAD_CURTO.scenes[0], imageData: 'https://exemplo.invalid/foto.jpg' }] })
  });
  assert.equal(bloqueado.status, 400);
  assert.match((await bloqueado.json()).mensagem, /imagem|URL|http/i);

  // Agentes: pipeline local real conclui os 12 e isola histórico por usuário.
  const respAgentes = await fetch(`${base}/api/agentes/executar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({
      title: 'Teste agentes E2E',
      roteiro: 'Uma heroína atravessa a floresta e comemora ao encontrar a luz.',
      genero: 'Aventura',
      estiloVisual: '2D animado',
      quantidadeCenas: 2,
      usarIA: false
    })
  });
  assert.equal(respAgentes.status, 200);
  const dadosAgentes = await respAgentes.json();
  assert.equal(dadosAgentes.status, 'concluido');
  assert.equal(dadosAgentes.etapas.length, 12);
  assert.equal(dadosAgentes.saidas.legenda.blocos.length, 2);
  const historicoA = await (await fetch(`${base}/api/agentes/execucoes`, {
    headers: { Authorization: `Bearer ${TOKEN_A}` }
  })).json();
  assert.equal(historicoA.execucoes.length, 1);
  const historicoB = await (await fetch(`${base}/api/agentes/execucoes`, {
    headers: { Authorization: `Bearer ${TOKEN_B}` }
  })).json();
  assert.equal(historicoB.execucoes.length, 0);

  // Fila assíncrona: usuário A cria job; usuário B não vê nem consegue consultar.
  const respJob = await fetch(`${base}/api/render/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify(PAYLOAD_CURTO)
  });
  assert.equal(respJob.status, 202);
  const dadosJob = await respJob.json();
  assert.equal(dadosJob.sucesso, true);
  const jobId = dadosJob.job.id;
  assert.match(jobId, /^job-/);

  const jobB = await fetch(`${base}/api/render/jobs/${jobId}`, { headers: { Authorization: `Bearer ${TOKEN_B}` } });
  assert.equal(jobB.status, 404);
  const listaB = await (await fetch(`${base}/api/render/jobs`, { headers: { Authorization: `Bearer ${TOKEN_B}` } })).json();
  assert.equal(listaB.jobs.some(job => job.id === jobId), false);

  const jobConcluido = await aguardarJob(base, TOKEN_A, jobId);
  assert.equal(jobConcluido.status, 'concluido');
  assert.equal(jobConcluido.progresso, 100);
  assert.equal(jobConcluido.videoUrl, `/api/videos/by-job/${jobId}/content`);
  assert.ok(jobConcluido.tamanhoBytes > 10000, `MP4 muito pequeno: ${jobConcluido.tamanhoBytes}`);
  assert.ok(jobConcluido.tempoRenderMs > 0);
  assert.equal(jobConcluido.metricas.durationInFrames, 30);
  assert.equal(jobConcluido.metricas.fps, 30);

  const linhaJob = fake.estado.tabelas.render_jobs.find(item => item.id === jobId);
  assert.equal(linhaJob.status, 'concluido');
  assert.equal(linhaJob.worker_id, null);
  const linhaVideo = fake.estado.tabelas.videos_finais.find(item => item.render_job_id === jobId);
  assert.ok(linhaVideo, 'videos_finais deveria conter o vídeo do job');
  assert.equal(linhaVideo.user_id, USUARIO_A);
  assert.match(linhaVideo.storage_path, new RegExp(`^${USUARIO_A}/${jobId}/[0-9a-f-]+\\.mp4$`));

  const mp4Storage = fake.estado.storage.get(linhaVideo.storage_path);
  assert.ok(Buffer.isBuffer(mp4Storage), 'objeto MP4 deveria estar no Storage');
  assert.equal(mp4Storage.subarray(4, 8).toString('ascii'), 'ftyp');
  assert.ok(mp4Storage.length > 10000);
  const arquivoLocal = path.join(outputDir, jobConcluido.fileName);
  assert.equal((await stat(arquivoLocal)).size, mp4Storage.length);

  // Listagem da biblioteca isolada por usuário.
  const videosA = await (await fetch(`${base}/api/videos`, { headers: { Authorization: `Bearer ${TOKEN_A}` } })).json();
  assert.equal(videosA.videos.length, 1);
  assert.equal(videosA.videos[0].render_job_id, jobId);
  const videosB = await (await fetch(`${base}/api/videos`, { headers: { Authorization: `Bearer ${TOKEN_B}` } })).json();
  assert.equal(videosB.videos.length, 0);

  // Reprodução/download protegidos + Range; outro usuário recebe 404.
  assert.equal((await fetch(`${base}/api/videos/by-job/${jobId}/content`)).status, 401);
  assert.equal((await fetch(`${base}/api/videos/by-job/${jobId}/content`, { headers: { Authorization: `Bearer ${TOKEN_B}` } })).status, 404);
  const conteudo = await fetch(`${base}/api/videos/by-job/${jobId}/content`, {
    headers: { Authorization: `Bearer ${TOKEN_A}` }
  });
  assert.equal(conteudo.status, 200);
  assert.equal(conteudo.headers.get('content-type'), 'video/mp4');
  assert.equal(conteudo.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(Buffer.from(await conteudo.arrayBuffer()), mp4Storage);

  const parcial = await fetch(`${base}/api/videos/by-job/${jobId}/content`, {
    headers: { Authorization: `Bearer ${TOKEN_A}`, Range: 'bytes=0-99' }
  });
  assert.equal(parcial.status, 206);
  assert.equal(parcial.headers.get('content-range'), `bytes 0-99/${mp4Storage.length}`);
  assert.deepEqual(Buffer.from(await parcial.arrayBuffer()), mp4Storage.subarray(0, 100));

  // URL legada /videos/<arquivo> também exige token e confere o dono.
  const arquivoUrl = `${base}/videos/${encodeURIComponent(jobConcluido.fileName)}`;
  assert.equal((await fetch(arquivoUrl)).status, 401);
  assert.equal((await fetch(arquivoUrl, { headers: { Authorization: `Bearer ${TOKEN_B}` } })).status, 404);
  const legado = await fetch(arquivoUrl, { headers: { Authorization: `Bearer ${TOKEN_A}` } });
  assert.equal(legado.status, 200);
  assert.equal((await legado.arrayBuffer()).byteLength, mp4Storage.length);

  // Recuperação após reinício: job em_fila persistido de outro usuário.
  await pararServidor(servidor.app);
  servidor = null;
  const jobRecuperadoId = `job-recuperado-${Date.now()}`;
  fake.estado.tabelas.render_jobs.push({
    id: jobRecuperadoId,
    user_id: USUARIO_B,
    titulo: 'Job recuperado do banco',
    status: 'em_fila',
    progresso: 0,
    video_url: null,
    arquivo_nome: null,
    tamanho_bytes: null,
    duracao_segundos: 1,
    tempo_render_ms: null,
    erro: null,
    metricas: {},
    render_data: { ...PAYLOAD_CURTO, title: 'Job recuperado do banco' },
    tentativas: 0,
    max_tentativas: 2,
    worker_id: null,
    lease_until: null,
    criado_em: new Date().toISOString(),
    iniciado_em: null,
    concluido_em: null
  });

  servidor = await iniciarServidor({ fakeUrl, outputDir, log });
  const jobRecuperado = await aguardarJob(servidor.base, TOKEN_B, jobRecuperadoId);
  assert.equal(jobRecuperado.status, 'concluido');
  assert.equal(jobRecuperado.titulo, 'Job recuperado do banco');
  assert.ok(jobRecuperado.tamanhoBytes > 10000);
  assert.ok(fake.estado.rpc.some(chamada => chamada.funcao === 'claim_render_job' && chamada.params.p_job_id === jobRecuperadoId));

  const videosDepois = await (await fetch(`${servidor.base}/api/videos`, { headers: { Authorization: `Bearer ${TOKEN_B}` } })).json();
  assert.equal(videosDepois.videos.length, 1);
  assert.equal(videosDepois.videos[0].render_job_id, jobRecuperadoId);
  const outroUsuario = await fetch(`${servidor.base}/api/videos/by-job/${jobRecuperadoId}/content`, {
    headers: { Authorization: `Bearer ${TOKEN_A}` }
  });
  assert.equal(outroUsuario.status, 404);
  const conteudoRecuperado = await fetch(`${servidor.base}/api/videos/by-job/${jobRecuperadoId}/content`, {
    headers: { Authorization: `Bearer ${TOKEN_B}` }
  });
  assert.equal(conteudoRecuperado.status, 200);
  const bytesRecuperado = Buffer.from(await conteudoRecuperado.arrayBuffer());
  assert.equal(bytesRecuperado.subarray(4, 8).toString('ascii'), 'ftyp');
  assert.equal(bytesRecuperado.length, jobRecuperado.tamanhoBytes);
});
