// Política de fila justa, cota diária por conta e estimativa honesta de capacidade
// para preparar o MOTION STUDIO para a meta de 60+ vídeos/dia.

import { precisaRender3D } from '../render-service.js';

export const LIMITES_PADRAO = {
  limiteDiarioTotal: 60,
  limiteDiario3D: 12,
  limiteSegundosPorVideo: 1800,
  limiteSegundos3DPorDia: 1200 // 20 min de vídeo 3D/dia por conta em CPU
};

// Benchmarks reais medidos localmente em 2 cores CPU (sem GPU)
export const BENCHMARK_RENDER_CPU = {
  segundosRenderPorSegundo2D: 4.5,
  segundosRenderPorSegundo3D: 11.5
};

function chaveDia(userId, agora = new Date()) {
  const dia = agora.toISOString().slice(0, 10);
  return `${String(userId || 'anon')}:${dia}`;
}

/**
 * Prioriza vídeos rápidos (2D/vertical curtos) antes de 3D longo
 * para evitar que um único job pesado trave toda a fila.
 * Menor número = maior prioridade.
 */
export function calcularPrioridadeJob(job = {}) {
  const usa3D = precisaRender3D(job);
  const duracao = Math.max(1, Number(job.durationInSeconds) || 10);
  if (!usa3D && duracao <= 30) return 1; // Shorts/Reels e 2D curtos
  if (!usa3D && duracao <= 90) return 2; // 2D/educativo/cinematográfico médios
  if (!usa3D) return 3;                  // 2D longos
  if (usa3D && duracao <= 30) return 3;  // 3D curtos
  return 4;                              // 3D longos
}

export function ordenarFilaJusta(jobs = []) {
  return [...jobs].sort((a, b) => {
    const pa = calcularPrioridadeJob(a);
    const pb = calcularPrioridadeJob(b);
    if (pa !== pb) return pa - pb;
    return (Number(a.criadoEm) || 0) - (Number(b.criadoEm) || 0);
  });
}

export function criarControladorCotaDiaria(limites = {}) {
  const cfg = { ...LIMITES_PADRAO, ...limites };
  const uso = new Map();

  function ler(userId, agora = new Date()) {
    const k = chaveDia(userId, agora);
    if (!uso.has(k)) {
      uso.set(k, { total: 0, total3D: 0, segundos3D: 0 });
    }
    return uso.get(k);
  }

  function verificar(job = {}, agora = new Date()) {
    const atual = ler(job.userId, agora);
    const usa3D = precisaRender3D(job);
    const duracao = Math.max(1, Number(job.durationInSeconds) || 10);

    if (duracao > cfg.limiteSegundosPorVideo) {
      return { permitido: false, motivo: `Duração acima do limite de ${cfg.limiteSegundosPorVideo}s.` };
    }
    if (atual.total >= cfg.limiteDiarioTotal) {
      return { permitido: false, motivo: `Limite diário de ${cfg.limiteDiarioTotal} vídeos atingido.` };
    }
    if (usa3D && atual.total3D >= cfg.limiteDiario3D) {
      return { permitido: false, motivo: `Limite diário de ${cfg.limiteDiario3D} vídeos 3D atingido.` };
    }
    if (usa3D && atual.segundos3D + duracao > cfg.limiteSegundos3DPorDia) {
      return { permitido: false, motivo: `Cota diária de tempo 3D (${cfg.limiteSegundos3DPorDia}s) excedida.` };
    }

    return {
      permitido: true,
      motivo: null,
      usadosHoje: atual.total,
      usados3DHoje: atual.total3D,
      restantesTotal: cfg.limiteDiarioTotal - atual.total,
      restantes3D: cfg.limiteDiario3D - atual.total3D
    };
  }

  function registrar(job = {}, agora = new Date()) {
    const atual = ler(job.userId, agora);
    const usa3D = precisaRender3D(job);
    const duracao = Math.max(1, Number(job.durationInSeconds) || 10);
    atual.total += 1;
    if (usa3D) {
      atual.total3D += 1;
      atual.segundos3D += duracao;
    }
    return { ...atual };
  }

  return { verificar, registrar, ler };
}

/**
 * Estima capacidade diária real (24h com margem operacional de 80%).
 */
export function estimarCapacidadeDiaria({
  workers = 2,
  duracaoMediaSegundos = 60,
  fatorUtilizacao = 0.8
} = {}) {
  const segUteis = 86400 * Math.max(0.1, Math.min(1, fatorUtilizacao)) * Math.max(1, workers);
  const seg2D = duracaoMediaSegundos * BENCHMARK_RENDER_CPU.segundosRenderPorSegundo2D;
  const seg3D = duracaoMediaSegundos * BENCHMARK_RENDER_CPU.segundosRenderPorSegundo3D;
  const videos2dPorDia = Math.floor(segUteis / Math.max(1, seg2D));
  const videos3dPorDia = Math.floor(segUteis / Math.max(1, seg3D));

  return {
    workers: Math.max(1, workers),
    duracaoMediaSegundos,
    videos2dPorDia,
    videos3dPorDia,
    atingeMeta60_2d: videos2dPorDia >= 60,
    atingeMeta60_3d: videos3dPorDia >= 60
  };
}
