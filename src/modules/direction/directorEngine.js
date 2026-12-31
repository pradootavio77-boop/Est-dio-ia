// Equipe 5 — Roteiro e Direção Cinematográfica
// Planejador automático de enquadramentos, câmeras, ritmo e continuidade entre cenas.

const MAPA_CAMERA_POR_ACAO = {
  correr: 'tracking',
  andar: 'pan_direita',
  apontar: 'zoom_in',
  comemorar: 'zoom_out',
  conversar: 'drama_push',
  reagir: 'zoom_in',
  parado: 'estatico'
};

export function planejarDirecaoCenas(scenes = [], { estilo = 'cinematografico' } = {}) {
  const lista = Array.isArray(scenes) ? scenes : [];
  let ultimaCamera = '';

  return lista.map((cena, idx) => {
    const sugerida = cena.camera || MAPA_CAMERA_POR_ACAO[cena.action] || (estilo === 'educativo' ? 'estatico' : 'zoom_in');
    // Evita repetir exatamente o mesmo movimento de câmera em cenas seguidas
    const cameraFinal = sugerida === ultimaCamera
      ? (sugerida === 'pan_direita' ? 'pan_esquerda' : 'zoom_in')
      : sugerida;
    ultimaCamera = cameraFinal;

    const temFala = Boolean(String(cena.dialogue || '').trim());
    const duracaoSugerida = Math.max(
      4,
      Math.min(20, Number(cena.durationInSeconds) || (temFala ? 8 : 5))
    );

    return {
      ...cena,
      sceneNumber: idx + 1,
      totalScenes: lista.length,
      camera: cameraFinal,
      transicao: cena.transicao || (idx === 0 ? 'corte' : 'fade'),
      durationInSeconds: duracaoSugerida,
      enquadramento: cena.enquadramento || (temFala ? 'plano_medio' : 'plano_geral')
    };
  });
}
