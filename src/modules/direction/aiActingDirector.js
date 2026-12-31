// Parte C — Diretor de Atuação com IA & Memória de Continuidade por Projeto
// Transforma cenas de roteiro em instruções determinísticas de atuação sem ações aleatórias.

import { selecionarGestoPorIntencao } from '../animation/actingEngine.js';

export function dirigirAtuacaoCena(cena = {}, personagens = [], estadoAnterior = null) {
  const elenco = Array.isArray(personagens) ? personagens : [];
  const oradorId = cena.oradorId || elenco[0]?.id || null;
  const ouvinte = elenco.find(p => String(p.id) !== String(oradorId)) || null;
  const fala = String(cena.dialogue || cena.narracao || cena.texto || '');
  const gestoSugerido = selecionarGestoPorIntencao(fala);

  const emocao = cena.expression || cena.emocaoInicio || estadoAnterior?.emocaoFinal || 'Feliz';
  const roupaMapa = {};
  for (const p of elenco) {
    const id = String(p.id || p.name || 'personagem');
    roupaMapa[id] = p.roupaId || p.outfit || estadoAnterior?.roupas?.[id] || 'padrao';
  }

  return {
    sceneId: cena.id || null,
    oradorId,
    ouvinteId: ouvinte?.id || null,
    contatoVisual: Boolean(oradorId && ouvinte),
    emocao,
    gestoOrador: gestoSugerido,
    reacaoOuvinte: ouvinte ? 'atento' : null,
    acaoAmbiente: cena.clima === 'chuva' ? 'chuva_ativa' : cena.clima === 'neve' ? 'neve_ativa' : 'estavel',
    movimento: cena.action || (fala ? 'conversar' : 'parado'),
    sugestaoCorteCamera: fala.length > 90 ? 'plano_medio_para_close' : 'plano_medio',
    continuidadeSaida: {
      emocaoFinal: cena.emocaoFim || emocao,
      periodoDia: cena.periodoDia || estadoAnterior?.periodoDia || 'dia',
      ambiente: cena.cenarioId || cena.ambiente || estadoAnterior?.ambiente || 'padrao',
      roupas: roupaMapa
    }
  };
}

export function construirRegistroContinuidade(cenas = [], personagens = []) {
  const lista = Array.isArray(cenas) ? cenas : [];
  const historico = [];
  let anterior = null;

  for (let i = 0; i < lista.length; i++) {
    const direcao = dirigirAtuacaoCena(lista[i], personagens, anterior);
    historico.push({ indice: i, ...direcao });
    anterior = direcao.continuidadeSaida;
  }

  return {
    totalCenas: historico.length,
    estadoFinal: anterior,
    cenas: historico
  };
}
