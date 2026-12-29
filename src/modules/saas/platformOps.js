// Ciclos 41–50 — Operações SaaS, Isolamento, Escala, Mobile e Preparação Comercial

import { listarPlanosFuturos } from './quotaPlans.js';
function mascararChaveApi(chave = '') {
  const limpo = String(chave || '').trim();
  if (!limpo) return '';
  if (limpo.length <= 8) return '****';
  return `${limpo.slice(0, 3)}...${limpo.slice(-4)}`;
}

export function criarMetadadosProjetoConta({ userId, titulo = 'Sem título', aspectRatio = '16:9', videoType = 'animacao_2d' } = {}) {
  if (!userId || !String(userId).trim()) {
    throw new Error('userId é obrigatório para criar projeto isolado por conta.');
  }
  return {
    user_id: String(userId).trim(),
    titulo: String(titulo || 'Sem título').trim().slice(0, 120),
    aspectRatio: ['16:9', '9:16', '1:1'].includes(aspectRatio) ? aspectRatio : '16:9',
    videoType: String(videoType || 'animacao_2d'),
    criadoEm: new Date().toISOString()
  };
}

export function verificarPropriedadeRecurso(recurso = null, userIdAutenticado = '') {
  if (!userIdAutenticado) {
    return { autorizado: false, codigoHttp: 401, motivo: 'Autenticação necessária.' };
  }
  if (!recurso) {
    return { autorizado: false, codigoHttp: 404, motivo: 'Recurso não encontrado.' };
  }
  const dono = String(recurso.userId ?? recurso.user_id ?? '');
  if (!dono || dono !== String(userIdAutenticado)) {
    return { autorizado: false, codigoHttp: 403, motivo: 'Acesso negado ao recurso de outra conta.' };
  }
  return { autorizado: true, codigoHttp: 200, motivo: null };
}

export function listarStatusChavesMascaradas(registroChaves = {}) {
  return Object.entries(registroChaves || {}).map(([provedor, valor]) => ({
    provedor,
    configurada: Boolean(valor),
    mascara: valor ? mascararChaveApi(valor) : ''
  }));
}

export function ordenarLotePorPrioridadeSaas(jobs = []) {
  const pesoPlano = { studio: 1, criador: 2, gratis_staging: 3 };
  return [...(Array.isArray(jobs) ? jobs : [])].sort((a, b) => {
    const pa = pesoPlano[a.planoId] || 3;
    const pb = pesoPlano[b.planoId] || 3;
    if (pa !== pb) return pa - pb;
    const durA = Number(a.durationInSeconds) || 30;
    const durB = Number(b.durationInSeconds) || 30;
    return durA - durB;
  });
}

export function gerarResumoCapacidadeDispositivo({ larguraPx = 1280, memoriaGb = 8 } = {}) {
  const mobile = (Number(larguraPx) || 1280) <= 640;
  const baixaMemoria = (Number(memoriaGb) || 4) <= 4;
  return {
    perfil: mobile ? 'mobile' : 'desktop',
    previewResolucao: baixaMemoria || mobile ? '720p' : '1080p',
    renderLocalRecomendado: !baixaMemoria && !mobile,
    usarRenderServidor: baixaMemoria || mobile
  };
}

export function calcularSaudeOperacional({ errosRecentes = 0, totalJobs = 0, latenciaMediaMs = 0 } = {}) {
  const total = Math.max(0, Number(totalJobs) || 0);
  const erros = Math.max(0, Number(errosRecentes) || 0);
  const taxaErro = total > 0 ? erros / total : 0;
  const lat = Math.max(0, Number(latenciaMediaMs) || 0);

  let status = 'saudavel';
  if (taxaErro >= 0.25 || lat > 5000) status = 'critico';
  else if (taxaErro >= 0.08 || lat > 2000) status = 'atencao';

  return {
    status,
    taxaErroPct: Number((taxaErro * 100).toFixed(2)),
    latenciaMediaMs: Math.round(lat),
    totalJobs: total
  };
}

export function compararPlanosComerciais() {
  return {
    cobrancaAtiva: false,
    integracaoPagamentoPendente: true,
    planos: listarPlanosFuturos()
  };
}
