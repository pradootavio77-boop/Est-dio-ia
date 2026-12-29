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
