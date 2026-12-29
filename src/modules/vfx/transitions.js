// Ciclo 15 — Catálogo de Transições Cinematográficas e FFmpeg xfade

export const TRANSICOES_DISPONIVEIS = [
  { id: 'corte_seco', label: 'Corte Seco', xfade: null, duracaoPadrao: 0 },
  { id: 'fade_preto', label: 'Fade para Preto', xfade: 'fadeblack', duracaoPadrao: 0.6 },
  { id: 'dissolve', label: 'Dissolve Suave', xfade: 'fade', duracaoPadrao: 0.5 },
  { id: 'wipe_esq', label: 'Wipe Esquerda', xfade: 'wipeleft', duracaoPadrao: 0.5 },
  { id: 'slide_dir', label: 'Slide Direita', xfade: 'slideright', duracaoPadrao: 0.5 }
];

export function montarFiltroTransicaoFFmpeg({
  tipo = 'dissolve',
  offsetSeg = 4.5,
  duracaoSeg = 0.5
} = {}) {
  const def = TRANSICOES_DISPONIVEIS.find(t => t.id === tipo) || TRANSICOES_DISPONIVEIS[2];
  if (!def.xfade) return '';
  const offset = Math.max(0, Number(offsetSeg) || 0);
  const dur = Math.max(0.1, Math.min(3, Number(duracaoSeg ?? def.duracaoPadrao) || 0.5));
  return `xfade=transition=${def.xfade}:duration=${dur.toFixed(2)}:offset=${offset.toFixed(2)}`;
}
