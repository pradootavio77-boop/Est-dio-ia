// Ciclo 12 — Cinematografia Virtual
// Movimentos de câmera, lentes virtuais, profundidade de campo e enquadramento seguro para 16:9, 9:16 e 1:1.

export const MOVIMENTOS_CAMERA = {
  estatica: { id: 'estatica', label: 'Estática', zoomInicial: 1.0, zoomFinal: 1.0, panX: 0 },
  zoom_in: { id: 'zoom_in', label: 'Zoom In (Aproximação)', zoomInicial: 1.0, zoomFinal: 1.16, panX: 0 },
  zoom_out: { id: 'zoom_out', label: 'Zoom Out (Afastamento)', zoomInicial: 1.16, zoomFinal: 1.0, panX: 0 },
  panoramica_dir: { id: 'panoramica_dir', label: 'Panorâmica Direita', zoomInicial: 1.08, zoomFinal: 1.08, panX: 40 },
  panoramica_esq: { id: 'panoramica_esq', label: 'Panorâmica Esquerda', zoomInicial: 1.08, zoomFinal: 1.08, panX: -40 },
  travelling: { id: 'travelling', label: 'Travelling Lateral', zoomInicial: 1.12, zoomFinal: 1.18, panX: 60 },
  dolly_in: { id: 'dolly_in', label: 'Dolly In Dramático', zoomInicial: 1.0, zoomFinal: 1.24, panX: 0 },
  tracking: { id: 'tracking', label: 'Tracking (Acompanhar)', zoomInicial: 1.1, zoomFinal: 1.1, panX: 30 }
};

export const PRESETS_LENTE = {
  grande_angular: { id: 'grande_angular', mm: 24, abertura: 'f/5.6', blurFundoPx: 1, uso: 'Plano geral e cenários amplos' },
  normal: { id: 'normal', mm: 35, abertura: 'f/2.8', blurFundoPx: 3, uso: 'Narrativa natural e planos médios' },
  retrato: { id: 'retrato', mm: 50, abertura: 'f/1.8', blurFundoPx: 6, uso: 'Close-up e diálogos emocionais' },
  teleobjetiva: { id: 'teleobjetiva', mm: 85, abertura: 'f/1.4', blurFundoPx: 9, uso: 'Destaque dramático e compressão de fundo' }
};

export function calcularEnquadramentoPorFormato(aspectRatio = '16:9', plano = 'medio') {
  const mapaResolucao = {
    '16:9': { width: 1920, height: 1080, margemSeguraPct: 8, escalaPersonagem: plano === 'close_up' ? 1.35 : plano === 'geral' ? 0.78 : 1.0 },
    '9:16': { width: 1080, height: 1920, margemSeguraPct: 14, escalaPersonagem: plano === 'close_up' ? 1.45 : plano === 'geral' ? 0.9 : 1.15 },
    '1:1': { width: 1080, height: 1080, margemSeguraPct: 10, escalaPersonagem: plano === 'close_up' ? 1.3 : plano === 'geral' ? 0.85 : 1.05 }
  };
  const cfg = mapaResolucao[aspectRatio] || mapaResolucao['16:9'];
  return {
    aspectRatio: mapaResolucao[aspectRatio] ? aspectRatio : '16:9',
    plano,
    ...cfg
  };
}

export function planejarCameraCena({ movimento = 'estatica', lente = 'normal', aspectRatio = '16:9', plano = 'medio' } = {}) {
  const mov = MOVIMENTOS_CAMERA[movimento] || MOVIMENTOS_CAMERA.estatica;
  const lens = PRESETS_LENTE[lente] || PRESETS_LENTE.normal;
  const enquadramento = calcularEnquadramentoPorFormato(aspectRatio, plano);
  return {
    movimento: mov,
    lente: lens,
    enquadramento
  };
}
