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
