// Ciclo 19 — Layout Responsivo e Controles Touch (Android / iPhone / Tablet / Desktop)

export const BREAKPOINTS_UI = {
  mobileMax: 640,
  tabletMax: 1024
};

export function detectarPerfilTela(larguraPx = 1280) {
  const w = Math.max(240, Number(larguraPx) || 1280);
  if (w <= BREAKPOINTS_UI.mobileMax) {
    return {
      perfil: 'mobile',
      colunasEditor: 1,
      minTouchPx: 44,
      timelineCompacta: true,
      mostrarPainelLateral: false
    };
  }
  if (w <= BREAKPOINTS_UI.tabletMax) {
    return {
      perfil: 'tablet',
      colunasEditor: 2,
      minTouchPx: 44,
      timelineCompacta: true,
      mostrarPainelLateral: false
    };
  }
  return {
    perfil: 'desktop',
    colunasEditor: 3,
    minTouchPx: 36,
    timelineCompacta: false,
    mostrarPainelLateral: true
  };
}
