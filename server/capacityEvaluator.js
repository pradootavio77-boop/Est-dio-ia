// Etapa 10 (Ciclos 141–150) — Avaliador de Capacidade para 50–60 curtos/dia + 5–7 longos/dia
// Baseado estritamente nos benchmarks reais medidos localmente em CPU (2 vCPUs, sem GPU).
// Deixa explícito que é projeção matemática — não substitui teste de carga contínuo de 24h.

import { BENCHMARK_RENDER_CPU } from './queuePolicy.js';

export function avaliarMetaCapacidadeDiaria({
  workers = 2,
  curtosPorDia = 60,
  duracaoCurtoSeg = 60,
  longosPorDia = 7,
  duracaoLongoSeg = 600,
  fatorUtilizacao = 0.8
} = {}) {
  const w = Math.max(1, Math.floor(Number(workers) || 1));
  const segUteisDia = 86400 * Math.max(0.1, Math.min(1, Number(fatorUtilizacao) || 0.8)) * w;
  const totalSegConteudo =
    Math.max(0, Number(curtosPorDia) || 0) * Math.max(1, Number(duracaoCurtoSeg) || 60) +
    Math.max(0, Number(longosPorDia) || 0) * Math.max(1, Number(duracaoLongoSeg) || 600);

  const tempoRender2dSeg = totalSegConteudo * BENCHMARK_RENDER_CPU.segundosRenderPorSegundo2D;
  const tempoRender3dSeg = totalSegConteudo * BENCHMARK_RENDER_CPU.segundosRenderPorSegundo3D;

  const ocupacao2dPct = Number(((tempoRender2dSeg / segUteisDia) * 100).toFixed(1));
  const ocupacao3dPct = Number(((tempoRender3dSeg / segUteisDia) * 100).toFixed(1));

  return {
    tipoAvaliacao: 'projecao_matematica_benchmark_cpu',
    testeCarga24hRealizado: false,
    workers: w,
    cargaAlvo: {
      curtosPorDia: Math.max(0, Number(curtosPorDia) || 0),
      duracaoCurtoSeg: Math.max(1, Number(duracaoCurtoSeg) || 60),
      longosPorDia: Math.max(0, Number(longosPorDia) || 0),
      duracaoLongoSeg: Math.max(1, Number(duracaoLongoSeg) || 600),
      totalSegConteudo
    },
    capacidade2D: {
      tempoRenderNecessarioSeg: Math.round(tempoRender2dSeg),
      ocupacaoPct: ocupacao2dPct,
      atendeMeta: tempoRender2dSeg <= segUteisDia
    },
    capacidade3D: {
      tempoRenderNecessarioSeg: Math.round(tempoRender3dSeg),
      ocupacaoPct: ocupacao3dPct,
      atendeMeta: tempoRender3dSeg <= segUteisDia
    },
    memoriaMinimaRecomendadaPorWorkerMb: 2048,
    compativelRenderFree512Mb: false
  };
}
