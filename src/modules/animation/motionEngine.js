// Equipe 2 — Animação e Movimentos
// Cálculos biomecânicos determinísticos para caminhada, corrida, gestos e piscada.

export const EXPRESSOES_FACIAIS = {
  Feliz: { browLift: 0.08, mouthCurve: 0.85, eyeOpen: 1.0 },
  Sério: { browLift: -0.1, mouthCurve: -0.05, eyeOpen: 0.92 },
  Surpreso: { browLift: 0.25, mouthCurve: 0.1, eyeOpen: 1.18 },
  Triste: { browLift: -0.18, mouthCurve: -0.75, eyeOpen: 0.85 },
  Assustado: { browLift: 0.22, mouthCurve: -0.25, eyeOpen: 1.22 }
};

export function calcularPiscada(frame = 0, fps = 30, offset = 0) {
  const ciclo = Math.max(1, Math.round(fps * 3.8));
  const local = Math.abs(Math.floor(frame + offset)) % ciclo;
  if (local >= ciclo - 4) {
    const t = (local - (ciclo - 4)) / 4;
    return Math.sin(t * Math.PI); // 0 -> 1 -> 0
  }
  return 0;
}

export function calcularPoseCorporal({
  action = 'parado',
  frame = 0,
  fps = 30,
  index = 0
} = {}) {
  const t = frame / Math.max(1, fps);
  const fase = t + index * 0.45;
  const piscada = calcularPiscada(frame, fps, index * 17);

  if (action === 'correr') {
    const w = fase * 11.5;
    return {
      hipBob: Math.abs(Math.sin(w)) * 0.11,
      torsoLean: 0.24,
      armLeft: Math.sin(w) * 1.05,
      armRight: -Math.sin(w) * 1.05,
      legLeft: -Math.sin(w) * 1.1,
      legRight: Math.sin(w) * 1.1,
      kneeLeft: Math.max(0, Math.sin(w + 0.9)) * 0.95,
      kneeRight: Math.max(0, -Math.sin(w + 0.9)) * 0.95,
      piscada
    };
  }

  if (action === 'andar') {
    const w = fase * 6.2;
    return {
      hipBob: Math.abs(Math.sin(w)) * 0.05,
      torsoLean: 0.06,
      armLeft: Math.sin(w) * 0.55,
      armRight: -Math.sin(w) * 0.55,
      legLeft: -Math.sin(w) * 0.58,
      legRight: Math.sin(w) * 0.58,
      kneeLeft: Math.max(0, Math.sin(w + 0.8)) * 0.5,
      kneeRight: Math.max(0, -Math.sin(w + 0.8)) * 0.5,
      piscada
    };
  }

  if (action === 'apontar') {
    return {
      hipBob: Math.sin(fase * 2.1) * 0.015,
      torsoLean: 0.05,
      armLeft: -0.15,
      armRight: -1.25 + Math.sin(fase * 3) * 0.08,
      legLeft: 0.05,
      legRight: -0.05,
      kneeLeft: 0,
      kneeRight: 0,
      piscada
    };
  }

  if (action === 'comemorar') {
    const w = fase * 7.5;
    return {
      hipBob: Math.abs(Math.sin(w)) * 0.09,
      torsoLean: -0.05,
      armLeft: -2.4 + Math.sin(w) * 0.25,
      armRight: -2.4 - Math.sin(w) * 0.25,
      legLeft: -0.12,
      legRight: 0.12,
      kneeLeft: Math.abs(Math.sin(w)) * 0.2,
      kneeRight: Math.abs(Math.sin(w)) * 0.2,
      piscada
    };
  }

  // parado / conversar
  return {
    hipBob: Math.sin(fase * 2.0) * 0.012,
    torsoLean: 0,
    armLeft: Math.sin(fase * 1.8) * 0.08,
    armRight: action === 'conversar' ? -0.45 + Math.sin(fase * 4.2) * 0.28 : -Math.sin(fase * 1.8) * 0.08,
    legLeft: 0.02,
    legRight: -0.02,
    kneeLeft: 0,
    kneeRight: 0,
    piscada
  };
}

export function obterParametrosExpressao(expressao = 'Feliz') {
  return EXPRESSOES_FACIAIS[expressao] || EXPRESSOES_FACIAIS.Feliz;
}
