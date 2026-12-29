// Armazenamento de cotas diárias preparado para Supabase (public.uso_cotas_diarias)
// com degradação segura (fallback em memória) em caso de indisponibilidade do banco.

import { precisaRender3D } from '../render-service.js';
import { criarControladorCotaDiaria, LIMITES_PADRAO } from './queuePolicy.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatarDiaUtc(agora = new Date()) {
  return agora.toISOString().slice(0, 10);
}

function avaliarLimites(uso, { usa3D, duracao }, cfg) {
  const total = Number(uso?.total) || 0;
  const total3D = Number(uso?.total3D) || 0;
  const segundos3D = Number(uso?.segundos3D) || 0;

  if (duracao > cfg.limiteSegundosPorVideo) {
    return {
      permitido: false,
      motivo: `Duração acima do limite de ${cfg.limiteSegundosPorVideo}s.`,
      usadosHoje: total,
      usados3DHoje: total3D,
      segundos3DHoje: segundos3D,
      restantesTotal: Math.max(0, cfg.limiteDiarioTotal - total),
      restantes3D: Math.max(0, cfg.limiteDiario3D - total3D)
    };
  }
  if (total >= cfg.limiteDiarioTotal) {
    return {
      permitido: false,
      motivo: `Limite diário de ${cfg.limiteDiarioTotal} vídeos atingido.`,
      usadosHoje: total,
      usados3DHoje: total3D,
      segundos3DHoje: segundos3D,
      restantesTotal: 0,
      restantes3D: Math.max(0, cfg.limiteDiario3D - total3D)
    };
  }
  if (usa3D && total3D >= cfg.limiteDiario3D) {
    return {
      permitido: false,
      motivo: `Limite diário de ${cfg.limiteDiario3D} vídeos 3D atingido.`,
      usadosHoje: total,
      usados3DHoje: total3D,
      segundos3DHoje: segundos3D,
      restantesTotal: Math.max(0, cfg.limiteDiarioTotal - total),
      restantes3D: 0
    };
  }
  if (usa3D && segundos3D + duracao > cfg.limiteSegundos3DPorDia) {
    return {
      permitido: false,
      motivo: `Cota diária de tempo 3D (${cfg.limiteSegundos3DPorDia}s) excedida.`,
      usadosHoje: total,
      usados3DHoje: total3D,
      segundos3DHoje: segundos3D,
      restantesTotal: Math.max(0, cfg.limiteDiarioTotal - total),
      restantes3D: Math.max(0, cfg.limiteDiario3D - total3D)
    };
  }

  return {
    permitido: true,
    motivo: null,
    usadosHoje: total,
    usados3DHoje: total3D,
    segundos3DHoje: segundos3D,
    restantesTotal: Math.max(0, cfg.limiteDiarioTotal - total),
    restantes3D: Math.max(0, cfg.limiteDiario3D - total3D)
  };
}

export function createQuotaStore({
  supabase = null,
  limites = {},
  tabela = 'uso_cotas_diarias',
  rpcIncrementar = 'incrementar_cota_diaria',
  logger = console
} = {}) {
  const cfg = { ...LIMITES_PADRAO, ...limites };
  const memoria = criarControladorCotaDiaria(cfg);

  function podeUsarSupabase(userId) {
    return Boolean(supabase && typeof userId === 'string' && UUID_REGEX.test(userId));
  }

  async function lerUso(userId, agora = new Date()) {
    const dia = formatarDiaUtc(agora);
    if (!podeUsarSupabase(userId)) {
      const local = memoria.ler(userId, agora);
      return { ...local, dia, origem: 'memoria' };
    }

    try {
      const { data, error } = await supabase
        .from(tabela)
        .select('total_videos,total_3d,segundos_3d')
        .eq('user_id', userId)
        .eq('dia', dia)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        return { total: 0, total3D: 0, segundos3D: 0, dia, origem: 'supabase' };
      }

      return {
        total: Number(data.total_videos) || 0,
        total3D: Number(data.total_3d) || 0,
        segundos3D: Number(data.segundos_3d) || 0,
        dia,
        origem: 'supabase'
      };
    } catch (erro) {
      logger.warn?.('Cotas: falha ao ler Supabase, usando fallback em memória.', erro?.message || erro);
      const local = memoria.ler(userId, agora);
      return {
        ...local,
        dia,
        origem: 'memoria_fallback',
        aviso: 'Persistência de cotas temporariamente indisponível; operando em memória.'
      };
    }
  }

  async function verificar(job = {}, agora = new Date()) {
    const usa3D = precisaRender3D(job);
    const duracao = Math.max(1, Number(job.durationInSeconds) || 10);
    const uso = await lerUso(job.userId, agora);
    const resultado = avaliarLimites(uso, { usa3D, duracao }, cfg);
    return {
      ...resultado,
      dia: uso.dia,
      origem: uso.origem,
      ...(uso.aviso ? { aviso: uso.aviso } : {})
    };
  }

  async function registrar(job = {}, agora = new Date()) {
    const usa3D = precisaRender3D(job);
    const duracao = Math.max(1, Number(job.durationInSeconds) || 10);
    const dia = formatarDiaUtc(agora);

    // Mantém cópia local atualizada para consistência caso o banco oscile.
    const usoLocal = memoria.registrar(job, agora);

    if (!podeUsarSupabase(job.userId)) {
      return { ...usoLocal, dia, origem: 'memoria' };
    }

    try {
      const { data, error } = await supabase.rpc(rpcIncrementar, {
        p_user_id: job.userId,
        p_dia: dia,
        p_usa_3d: usa3D,
        p_duracao_segundos: duracao
      });

      if (error) {
        throw error;
      }

      const row = Array.isArray(data) ? data[0] : data;
      if (row && typeof row === 'object') {
        return {
          total: Number(row.total_videos) || usoLocal.total,
          total3D: Number(row.total_3d) || usoLocal.total3D,
          segundos3D: Number(row.segundos_3d) || usoLocal.segundos3D,
          dia,
          origem: 'supabase'
        };
      }

      return { ...usoLocal, dia, origem: 'supabase' };
    } catch (erro) {
      logger.warn?.('Cotas: falha ao gravar no Supabase, mantendo registro em memória.', erro?.message || erro);
      return {
        ...usoLocal,
        dia,
        origem: 'memoria_fallback',
        aviso: 'Persistência de cotas temporariamente indisponível; registro mantido em memória.'
      };
    }
  }

  async function obterResumo(userId, agora = new Date()) {
    const uso = await lerUso(userId, agora);
    return {
      dia: uso.dia,
      origem: uso.origem,
      usadosHoje: uso.total,
      usados3DHoje: uso.total3D,
      segundos3DHoje: uso.segundos3D,
      limites: { ...cfg },
      restantesTotal: Math.max(0, cfg.limiteDiarioTotal - uso.total),
      restantes3D: Math.max(0, cfg.limiteDiario3D - uso.total3D),
      ...(uso.aviso ? { aviso: uso.aviso } : {})
    };
  }

  return { verificar, registrar, lerUso, obterResumo, limites: { ...cfg } };
}
