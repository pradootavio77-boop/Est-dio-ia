import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ENTRY = './src/remotion.jsx';
const DEFAULT_OUTPUT_DIR = process.env.OUTPUT_DIR || './out';
const RENDER_CONCURRENCY = Math.max(1, Number(process.env.RENDER_CONCURRENCY) || 1);
const RENDER_MAX_QUEUE = Math.max(1, Number(process.env.RENDER_MAX_QUEUE) || 10);
const MAX_RENDER_TIMEOUT_MS = Math.max(30000, Number(process.env.MAX_RENDER_TIMEOUT_MS) || 600000);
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
    serveUrlPromise = bundle({
      entryPoint: path.resolve(ENTRY)
    }).catch((erro) => {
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

async function executarComTimeout(promise, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error(
              `A renderização ultrapassou o limite de tempo (${Math.round(timeoutMs / 1000)}s). Tente um vídeo mais curto ou aumente os recursos do servidor.`
            )
          );
        }, timeoutMs);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function renderizarVideo({
  title = 'Meu vídeo criado no Estúdio IA',
  background = '#101a35',
  durationInSeconds = 10,
  characters = [],
  scenes = [],
  sceneDurations = [],
  audioClips = [],
  onProgress = null
}) {
  const outputDir = obterDiretorioSaida();
  await fs.mkdir(outputDir, { recursive: true });

  const serveUrl = await obterBundle();

  const inputProps = {
    title,
    background,
    characters,
    scenes,
    sceneDurations,
    audioClips
  };

  const composition = await selectComposition({
    serveUrl,
    id: 'EstudioIA',
    inputProps
  });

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

  const fileName = `video-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.mp4`;
  const outputLocation = path.resolve(outputDir, fileName);

  const memoriaAntes = capturarUsoMemoria();
  const inicio = Date.now();

  await renderMedia({
    composition: {
      ...composition,
      durationInFrames
    },
    serveUrl,
    codec: 'h264',
    audioCodec: 'aac',
    outputLocation,
    inputProps,
    concurrency: RENDER_CONCURRENCY,
    onProgress: info => {
      if (typeof onProgress === 'function') {
        const pct = Math.min(99, Math.max(0, Math.round((info?.progress || 0) * 100)));
        onProgress(pct);
      }
    }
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
      concurrency: RENDER_CONCURRENCY,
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
  if (userId && job.userId && job.userId !== userId) {
    return null;
  }
  return sanitizarJobPublico(job);
}

export function listarJobsRender(userId = null) {
  return Array.from(jobs.values())
    .filter(job => !userId || !job.userId || job.userId === userId)
    .sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm))
    .slice(0, 30)
    .map(sanitizarJobPublico);
}

export function enfileirarRender(opcoes, { userId = null, onUpdate = null } = {}) {
  const pendentes = Array.from(jobs.values()).filter(
    j => j.status === 'em_fila' || j.status === 'renderizando'
  ).length;

  if (pendentes >= RENDER_MAX_QUEUE) {
    const err = new Error(
      `A fila de renderização está cheia (${RENDER_MAX_QUEUE} jobs). Aguarde um vídeo terminar e tente novamente.`
    );
    err.status = 429;
    throw err;
  }

  const jobId = `job-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const job = {
    id: jobId,
    userId,
    titulo: String(opcoes.title || 'Meu vídeo'),
    status: 'em_fila',
    progresso: 0,
    videoUrl: null,
    fileName: null,
    tamanhoBytes: null,
    duracaoSegundos: Number(opcoes.durationInSeconds) || null,
    tempoRenderMs: null,
    erro: null,
    metricas: {
      memoriaCriacao: capturarUsoMemoria()
    },
    criadoEm: new Date().toISOString(),
    iniciadoEm: null,
    concluidoEm: null
  };

  jobs.set(jobId, job);
  podarJobsAntigos();

  const notificar = () => {
    if (typeof onUpdate === 'function') {
      Promise.resolve(onUpdate(sanitizarJobPublico(job))).catch(() => {});
    }
  };

  notificar();

  const execucao = filaRenderizacao.then(async () => {
    jobsAtivos += 1;
    job.status = 'renderizando';
    job.iniciadoEm = new Date().toISOString();
    job.progresso = 1;
    notificar();

    try {
      const resultado = await executarComTimeout(
        renderizarVideo({
          ...opcoes,
          onProgress: pct => {
            if (pct !== job.progresso) {
              job.progresso = pct;
              notificar();
            }
          }
        }),
        MAX_RENDER_TIMEOUT_MS
      );

      job.status = 'concluido';
      job.progresso = 100;
      job.fileName = resultado.fileName;
      job.videoUrl = `/videos/${resultado.fileName}`;
      job.tamanhoBytes = resultado.tamanhoBytes;
      job.duracaoSegundos = resultado.duracaoSegundos;
      job.tempoRenderMs = resultado.tempoRenderMs;
      job.metricas = resultado.metricas;
      job.concluidoEm = new Date().toISOString();
      notificar();

      return resultado;
    } catch (erro) {
      job.status = 'erro';
      job.erro = erro.message || 'Falha desconhecida ao renderizar o vídeo.';
      job.concluidoEm = new Date().toISOString();
      notificar();
      throw erro;
    } finally {
      jobsAtivos = Math.max(0, jobsAtivos - 1);
    }
  });

  filaRenderizacao = execucao.catch(() => {});

  return {
    job: sanitizarJobPublico(job),
    promise: execucao
  };
}

// Mantido compatível com chamadas síncronas existentes em /api/render
export function renderVideo(opcoes, meta = {}) {
  const { promise } = enfileirarRender(opcoes, meta);
  return promise;
}
