// Equipe 9 — Renderização e Desempenho
// Planejador de renderização por segmentos (permite vídeos longos e recuperação granular sem estourar RAM).

export function planejarSegmentosRender({
  scenes = [],
  sceneDurations = [],
  maxSegundosPorSegmento = 30
} = {}) {
  const segmentos = [];
  let cursor = 0;

  for (let i = 0; i < scenes.length; i += 1) {
    const cena = scenes[i] || {};
    const dur = Math.max(1, Number(sceneDurations[i] ?? cena.durationInSeconds) || 5);
    const eh3D = cena.motor === 'rig_3d' || cena.characterRenderMode === 'rig_3d';
    const partes = Math.max(1, Math.ceil(dur / Math.max(5, maxSegundosPorSegmento)));
    const durParte = dur / partes;

    for (let p = 0; p < partes; p += 1) {
      segmentos.push({
        index: segmentos.length,
        sceneIndex: i,
        sceneNumber: i + 1,
        totalScenes: scenes.length,
        parte: p + 1,
        totalPartes: partes,
        startSec: Number(cursor.toFixed(3)),
        durationSec: Number(durParte.toFixed(3)),
        motor: eh3D ? 'rig_3d' : (cena.motor || 'rig_2d'),
        gl: eh3D ? 'swangle' : null,
        concurrency: eh3D ? 1 : 2
      });
      cursor += durParte;
    }
  }

  return {
    totalSegundos: Number(cursor.toFixed(3)),
    totalSegmentos: segmentos.length,
    tem3D: segmentos.some(s => s.motor === 'rig_3d'),
    segmentos
  };
}

/**
 * Cria um checkpoint imutável para retomada de renderização segmentada (ex.: vídeos 10+ min).
 */
export function criarCheckpointSegmentos(plano = { segmentos: [] }, concluidosMap = {}) {
  const lista = Array.isArray(plano?.segmentos) ? plano.segmentos : [];
  const itens = lista.map(seg => {
    const info = concluidosMap?.[seg.index];
    if (info && info.outputPath) {
      return {
        index: seg.index,
        status: 'concluido',
        outputPath: String(info.outputPath),
        durationSec: seg.durationSec,
        erro: null
      };
    }
    return {
      index: seg.index,
      status: 'pendente',
      outputPath: null,
      durationSec: seg.durationSec,
      erro: null
    };
  });

  const concluidos = itens.filter(i => i.status === 'concluido').length;
  return {
    totalSegmentos: itens.length,
    concluidos,
    progressoPct: itens.length ? Math.round((concluidos / itens.length) * 100) : 0,
    completo: itens.length > 0 && concluidos === itens.length,
    itens
  };
}

export function marcarSegmentoConcluido(checkpoint, index, outputPath) {
  const itens = (checkpoint?.itens || []).map(item =>
    item.index === index
      ? { ...item, status: 'concluido', outputPath: String(outputPath), erro: null }
      : item
  );
  const concluidos = itens.filter(i => i.status === 'concluido').length;
  return {
    totalSegmentos: itens.length,
    concluidos,
    progressoPct: itens.length ? Math.round((concluidos / itens.length) * 100) : 0,
    completo: itens.length > 0 && concluidos === itens.length,
    itens
  };
}

export function obterSegmentosPendentes(checkpoint) {
  return (checkpoint?.itens || []).filter(item => item.status !== 'concluido');
}

/**
 * Gera conteúdo seguro para o concat demuxer do FFmpeg (`ffmpeg -f concat -safe 0`).
 */
export function gerarListaConcatFFmpeg(checkpoint) {
  if (!checkpoint?.completo) {
    throw new Error('Não é possível concatenar: existem segmentos pendentes.');
  }
  const escapar = caminho => String(caminho).replace(/'/g, "'\\''");
  return checkpoint.itens
    .slice()
    .sort((a, b) => a.index - b.index)
    .map(item => `file '${escapar(item.outputPath)}'`)
    .join('\n') + '\n';
}
