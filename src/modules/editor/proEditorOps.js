// Ciclos 31–40 — Operações Avançadas do Editor Profissional e Recuperação de Render

import { montarFiltroTransicaoFFmpeg } from '../vfx/transitions.js';
import { formatarTempoSRT } from '../subtitles/subtitleEngine.js';
import { obterSegmentosPendentes } from '../render/segmentPlanner.js';

export function clonarCenaComAjustes(scenes = [], index = 0, ajustes = {}) {
  if (!Array.isArray(scenes) || index < 0 || index >= scenes.length) return [...(scenes || [])];
  const copia = { ...scenes[index], ...ajustes, name: ajustes.name || `${scenes[index].name || 'Cena'} (cópia)` };
  return [...scenes.slice(0, index + 1), copia, ...scenes.slice(index + 1)];
}

export function removerCenaEAlinharTimeline(scenes = [], sceneDurations = [], index = 0) {
  if (!Array.isArray(scenes) || index < 0 || index >= scenes.length) {
    return { scenes: [...(scenes || [])], sceneDurations: [...(sceneDurations || [])] };
  }
  return {
    scenes: scenes.filter((_, i) => i !== index),
    sceneDurations: (Array.isArray(sceneDurations) ? sceneDurations : []).filter((_, i) => i !== index)
  };
}

export function aplicarDuracaoEmLote(sceneDurations = [], novaDuracao = 5) {
  const dur = Math.max(1, Math.min(120, Number(novaDuracao) || 5));
  return (Array.isArray(sceneDurations) ? sceneDurations : []).map(() => dur);
}

export function aplicarTransicoesEntreCenas(scenes = [], tipo = 'dissolve', duracaoSeg = 0.5) {
  const lista = Array.isArray(scenes) ? scenes : [];
  let cursor = 0;
  const transicoes = [];
  for (let i = 0; i < lista.length - 1; i += 1) {
    cursor += Math.max(1, Number(lista[i]?.durationInSeconds) || 5);
    const offset = Math.max(0, cursor - duracaoSeg);
    transicoes.push({
      deCena: i,
      paraCena: i + 1,
      tipo,
      filtroFFmpeg: montarFiltroTransicaoFFmpeg({ tipo, offsetSeg: offset, duracaoSeg })
    });
  }
  return transicoes;
}

export function sincronizarDublagemCenas(scenes = [], duracoesAudio = []) {
  return (Array.isArray(scenes) ? scenes : []).map((cena, i) => {
    const durCena = Math.max(1, Number(cena?.durationInSeconds) || 5);
    const durAudio = Number(duracoesAudio[i]) || 0;
    const durFinal = durAudio > durCena ? Number((durAudio + 0.35).toFixed(2)) : durCena;
    return { ...cena, durationInSeconds: durFinal };
  });
}

export function exportarLegendasVtt(blocos = []) {
  const linhas = ['WEBVTT', ''];
  (Array.isArray(blocos) ? blocos : []).forEach(b => {
    const inicio = formatarTempoSRT(b.inicio || 0).replace(',', '.');
    const fim = formatarTempoSRT(b.fim || 1).replace(',', '.');
    linhas.push(`${inicio} --> ${fim}`);
    linhas.push(String(b.texto || '').trim());
    linhas.push('');
  });
  return linhas.join('\n');
}

export function planejarRecuperacaoRender(checkpoint = {}, mensagemErro = '') {
  const msg = String(mensagemErro || '').toLowerCase();
  const erroFatal = msg.includes('invalid') || msg.includes('invalido') || msg.includes('codec não suportado');
  const pendentes = obterSegmentosPendentes(checkpoint);
  const tipoErro = msg.includes('memory') || msg.includes('oom')
    ? 'oom'
    : msg.includes('timeout')
      ? 'timeout'
      : msg.includes('network') || msg.includes('502')
        ? 'network'
        : erroFatal
          ? 'invalid_input'
          : 'transitorio';

  return {
    recuperavel: !erroFatal && pendentes.length > 0,
    tipoErro,
    segmentosRestantes: pendentes.length,
    backoffMs: tipoErro === 'oom' ? 10_000 : tipoErro === 'timeout' ? 5_000 : 3_000,
    reduzirConcorrencia: tipoErro === 'oom'
  };
}
