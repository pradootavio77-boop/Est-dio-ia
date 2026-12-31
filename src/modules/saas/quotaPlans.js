// Departamento 29 — Administração SaaS, Cotas e Planos Futuros
// Definições preparatórias somente leitura. Nenhuma cobrança ou gateway está ativo.

export const PLANOS_FUTUROS = [
  {
    id: 'gratis_staging',
    nome: 'Gratuito (Staging / Teste)',
    precoMensalBRL: 0,
    cobrancaAtiva: false,
    limites: {
      videosPorDia: 5,
      videos3DPorDia: 1,
      resolucaoMaxima: '1080p',
      duracaoMaximaSeg: 60,
      armazenamentoMB: 500
    }
  },
  {
    id: 'criador_futuro',
    nome: 'Criador (Planejado)',
    precoMensalBRL: null,
    cobrancaAtiva: false,
    limites: {
      videosPorDia: 20,
      videos3DPorDia: 5,
      resolucaoMaxima: '1080p',
      duracaoMaximaSeg: 180,
      armazenamentoMB: 5120
    }
  },
  {
    id: 'estudio_futuro',
    nome: 'Estúdio (Planejado)',
    precoMensalBRL: null,
    cobrancaAtiva: false,
    limites: {
      videosPorDia: 60,
      videos3DPorDia: 12,
      resolucaoMaxima: '4k',
      duracaoMaximaSeg: 600,
      armazenamentoMB: 51200
    }
  }
];

export function listarPlanosFuturos() {
  return PLANOS_FUTUROS.map(p => ({ ...p, limites: { ...p.limites } }));
}

export function obterPlanoPorId(id = 'gratis_staging') {
  return PLANOS_FUTUROS.find(p => p.id === id) || PLANOS_FUTUROS[0];
}

export function verificarLimitePlano({ planoId = 'gratis_staging', videosHoje = 0, videos3DHoje = 0, quer3D = false } = {}) {
  const plano = obterPlanoPorId(planoId);
  const excedeuTotal = Number(videosHoje) >= plano.limites.videosPorDia;
  const excedeu3D = Boolean(quer3D) && Number(videos3DHoje) >= plano.limites.videos3DPorDia;
  return {
    permitido: !excedeuTotal && !excedeu3D,
    planoId: plano.id,
    cobrancaAtiva: false,
    motivo: excedeuTotal
      ? `Limite diário de ${plano.limites.videosPorDia} vídeo(s) atingido.`
      : excedeu3D
        ? `Limite diário de ${plano.limites.videos3DPorDia} vídeo(s) 3D atingido.`
        : null
  };
}
