// Ciclo 17 — Ciclo de Vida de Jobs de Renderização e Estimativa de Memória

export const TRANSICOES_VALIDAS_JOB = {
  em_fila: ['renderizando', 'cancelado', 'erro'],
  renderizando: ['concluido', 'erro', 'cancelado'],
  erro: ['em_fila', 'cancelado'],
  concluido: [],
  cancelado: []
};

export function podeTransicionarStatusJob(statusAtual, proximoStatus) {
  const permitidos = TRANSICOES_VALIDAS_JOB[statusAtual] || [];
  return permitidos.includes(proximoStatus);
}

export function cancelarJobSeguro(job = {}) {
  if (!podeTransicionarStatusJob(job.status, 'cancelado')) {
    return {
      ok: false,
      job,
      motivo: `Job no status "${job.status}" não pode ser cancelado.`
    };
  }
  return {
    ok: true,
    job: {
      ...job,
      status: 'cancelado',
      canceladoEm: new Date().toISOString()
    },
    motivo: null
  };
}

export function estimarMemoriaRenderMb({ tem3D = false, resolucao = '1080p', workers = 1 } = {}) {
  const base = resolucao === '4k' ? 2400 : resolucao === '1080p' ? 900 : 500;
  const extra3D = tem3D ? 1100 : 0;
  const porWorkerMb = base + extra3D;
  const totalRecomendadoMb = Math.ceil(porWorkerMb * Math.max(1, Number(workers) || 1) * 1.25);
  return {
    porWorkerMb,
    totalRecomendadoMb,
    compativelRenderFree512Mb: totalRecomendadoMb <= 512
  };
}
