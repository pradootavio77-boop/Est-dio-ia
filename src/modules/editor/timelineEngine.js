// Equipe 7 — Editor Profissional
// Motor de timeline multipista imutável com corte/divisão (split), velocidade e undo/redo.

export function criarHistoricoTimeline(estadoInicial = { clips: [] }) {
  return {
    passado: [],
    presente: structuredClone(estadoInicial),
    futuro: []
  };
}

export function aplicarAcaoTimeline(historico, novoEstado) {
  return {
    passado: [...historico.passado.slice(-49), structuredClone(historico.presente)],
    presente: structuredClone(novoEstado),
    futuro: []
  };
}

export function desfazerTimeline(historico) {
  if (!historico.passado.length) return historico;
  const anterior = historico.passado[historico.passado.length - 1];
  return {
    passado: historico.passado.slice(0, -1),
    presente: structuredClone(anterior),
    futuro: [structuredClone(historico.presente), ...historico.futuro]
  };
}

export function refazerTimeline(historico) {
  if (!historico.futuro.length) return historico;
  const proximo = historico.futuro[0];
  return {
    passado: [...historico.passado, structuredClone(historico.presente)],
    presente: structuredClone(proximo),
    futuro: historico.futuro.slice(1)
  };
}

export function dividirClipeNoTempo(clips = [], clipId, tempoCorteSeg) {
  const resultado = [];
  for (const clip of clips) {
    if (clip.id !== clipId) {
      resultado.push(clip);
      continue;
    }
    const inicio = Number(clip.start) || 0;
    const dur = Math.max(0.1, Number(clip.duration) || 1);
    const fim = inicio + dur;
    if (tempoCorteSeg <= inicio + 0.05 || tempoCorteSeg >= fim - 0.05) {
      resultado.push(clip);
      continue;
    }
    const dur1 = Number((tempoCorteSeg - inicio).toFixed(3));
    const dur2 = Number((fim - tempoCorteSeg).toFixed(3));
    resultado.push(
      { ...clip, id: `${clip.id}-a`, duration: dur1 },
      { ...clip, id: `${clip.id}-b`, start: tempoCorteSeg, duration: dur2 }
    );
  }
  return resultado;
}

export function ajustarVelocidadeClipe(clips = [], clipId, velocidade = 1) {
  const vel = Math.max(0.25, Math.min(4, Number(velocidade) || 1));
  return clips.map(clip => {
    if (clip.id !== clipId) return clip;
    const durOriginal = Number(clip.originalDuration ?? clip.duration) || 1;
    return {
      ...clip,
      originalDuration: durOriginal,
      speed: vel,
      duration: Number((durOriginal / vel).toFixed(3))
    };
  });
}

/**
 * Adiciona ou atualiza um keyframe de forma imutável em um clipe.
 */
export function adicionarKeyframe(clip = {}, propriedade = 'opacidade', tempoLocal = 0, valor = 1) {
  const prop = String(propriedade || 'opacidade');
  const tempo = Math.max(0, Number(tempoLocal) || 0);
  const atuais = Array.isArray(clip?.keyframes?.[prop]) ? clip.keyframes[prop] : [];
  const filtrados = atuais.filter(k => Math.abs((Number(k.tempo) || 0) - tempo) > 0.001);
  const ordenados = [...filtrados, { tempo: Number(tempo.toFixed(3)), valor: Number(valor) }].sort(
    (a, b) => a.tempo - b.tempo
  );
  return {
    ...clip,
    keyframes: {
      ...(clip?.keyframes || {}),
      [prop]: ordenados
    }
  };
}

export function removerKeyframe(clip = {}, propriedade = 'opacidade', tempoLocal = 0) {
  const prop = String(propriedade || 'opacidade');
  const tempo = Number(tempoLocal) || 0;
  const atuais = Array.isArray(clip?.keyframes?.[prop]) ? clip.keyframes[prop] : [];
  const filtrados = atuais.filter(k => Math.abs((Number(k.tempo) || 0) - tempo) > 0.001);
  return {
    ...clip,
    keyframes: {
      ...(clip?.keyframes || {}),
      [prop]: filtrados
    }
  };
}

/**
 * Interpola linearmente o valor de uma propriedade a partir de keyframes ordenados.
 */
export function interpolarKeyframes(keyframes = [], tempoLocal = 0, valorPadrao = 0) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return valorPadrao;
  const ordenados = [...keyframes].sort((a, b) => (Number(a.tempo) || 0) - (Number(b.tempo) || 0));
  const t = Number(tempoLocal) || 0;

  if (t <= ordenados[0].tempo) return Number(ordenados[0].valor);
  const ultimo = ordenados[ordenados.length - 1];
  if (t >= ultimo.tempo) return Number(ultimo.valor);

  for (let i = 0; i < ordenados.length - 1; i += 1) {
    const a = ordenados[i];
    const b = ordenados[i + 1];
    if (t >= a.tempo && t <= b.tempo) {
      const span = Math.max(0.0001, b.tempo - a.tempo);
      const ratio = (t - a.tempo) / span;
      return Number((Number(a.valor) + (Number(b.valor) - Number(a.valor)) * ratio).toFixed(4));
    }
  }
  return valorPadrao;
}

/**
 * Reordena clipes (drag-and-drop) recalculando posições sequenciais sem mutação.
 */
export function reordenarClipesTimeline(clips = [], origemIdx = 0, destinoIdx = 0) {
  if (!Array.isArray(clips) || clips.length < 2) return Array.isArray(clips) ? [...clips] : [];
  const from = Math.max(0, Math.min(clips.length - 1, Math.floor(Number(origemIdx) || 0)));
  const to = Math.max(0, Math.min(clips.length - 1, Math.floor(Number(destinoIdx) || 0)));
  if (from === to) return [...clips];

  const copia = [...clips];
  const [movido] = copia.splice(from, 1);
  copia.splice(to, 0, movido);

  let cursor = 0;
  return copia.map(clip => {
    const dur = Math.max(0.1, Number(clip.duration ?? clip.durationInSeconds) || 5);
    const atualizado = { ...clip, start: Number(cursor.toFixed(3)) };
    cursor += dur;
    return atualizado;
  });
}

export function calcularEscalaZoomTimeline({
  zoom = 1,
  duracaoTotalSeg = 60,
  larguraBasePx = 800
} = {}) {
  const zoomLimitado = Math.max(0.5, Math.min(4, Number(zoom) || 1));
  const dur = Math.max(1, Number(duracaoTotalSeg) || 60);
  const larguraTotalPx = Math.round(Math.max(320, Number(larguraBasePx) || 800) * zoomLimitado);
  const pixelsPorSegundo = Number((larguraTotalPx / dur).toFixed(2));
  return {
    zoom: zoomLimitado,
    duracaoTotalSeg: dur,
    larguraTotalPx,
    pixelsPorSegundo
  };
}
