// Ciclo 13 — Estado Multipista do Editor Profissional
// Organiza faixas de vídeo, áudio e legendas de forma imutável e serializável para autosave.

export function criarEstadoMultipista({
  scenes = [],
  sceneDurations = [],
  audios = [],
  legendas = []
} = {}) {
  let cursor = 0;
  const video = scenes.map((cena, index) => {
    const duracao = Math.max(0.5, Number(sceneDurations[index] ?? cena?.durationInSeconds) || 5);
    const clip = {
      id: `v-${index + 1}`,
      tipo: 'video',
      sceneIndex: index,
      titulo: cena?.name || `Cena ${index + 1}`,
      inicio: Number(cursor.toFixed(3)),
      duracao: Number(duracao.toFixed(3)),
      volume: Number(cena?.volume ?? 1),
      mudo: Boolean(cena?.mudo)
    };
    cursor += duracao;
    return clip;
  });

  return {
    duracaoTotalSegundos: Number(cursor.toFixed(3)),
    faixas: {
      video,
      audio: Array.isArray(audios) ? audios.map((a, i) => ({ id: a.id || `a-${i + 1}`, tipo: 'audio', ...a })) : [],
      legendas: Array.isArray(legendas) ? legendas.map((l, i) => ({ id: l.id || `s-${i + 1}`, tipo: 'legenda', ...l })) : []
    }
  };
}

export function alternarMudoFaixa(estado, tipoFaixa, clipId) {
  const lista = estado?.faixas?.[tipoFaixa];
  if (!Array.isArray(lista)) return estado;
  return {
    ...estado,
    faixas: {
      ...estado.faixas,
      [tipoFaixa]: lista.map(item => (item.id === clipId ? { ...item, mudo: !item.mudo } : item))
    }
  };
}

export function serializarSnapshotEditor(estado) {
  return JSON.stringify({
    versao: 1,
    salvoEm: new Date().toISOString(),
    estado
  });
}

export function restaurarSnapshotEditor(jsonString) {
  const parsed = JSON.parse(String(jsonString || '{}'));
  if (!parsed || typeof parsed !== 'object' || !parsed.estado?.faixas) {
    throw new Error('Snapshot do editor inválido.');
  }
  return parsed.estado;
}
