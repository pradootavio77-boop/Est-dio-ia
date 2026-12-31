// Super Missão — Etapa 1: Motor de Atuação, Emoções e Princípios Clássicos de Animação
// Módulos 2, 3 e 4 (100% determinístico, compatível com Remotion e Three.js)

export const EMOCOES_COMPLETAS = {
  feliz: { browLift: 0.12, mouthCurve: 0.88, eyeOpen: 1.02, headTilt: 0.04, shoulderLift: 0.02 },
  triste: { browLift: -0.2, mouthCurve: -0.78, eyeOpen: 0.82, headTilt: -0.14, shoulderLift: -0.05 },
  medo: { browLift: 0.24, mouthCurve: -0.32, eyeOpen: 1.24, headTilt: -0.06, shoulderLift: 0.12 },
  raiva: { browLift: -0.28, mouthCurve: -0.62, eyeOpen: 0.88, headTilt: 0.08, shoulderLift: 0.09 },
  surpresa: { browLift: 0.3, mouthCurve: 0.15, eyeOpen: 1.28, headTilt: 0.03, shoulderLift: 0.06 },
  nojo: { browLift: -0.16, mouthCurve: -0.45, eyeOpen: 0.78, headTilt: -0.08, shoulderLift: 0.04 },
  vergonha: { browLift: -0.12, mouthCurve: 0.12, eyeOpen: 0.72, headTilt: -0.18, shoulderLift: 0.08 },
  orgulho: { browLift: 0.08, mouthCurve: 0.55, eyeOpen: 0.96, headTilt: 0.12, shoulderLift: 0.05 },
  ansiedade: { browLift: 0.14, mouthCurve: -0.22, eyeOpen: 1.12, headTilt: -0.05, shoulderLift: 0.1 },
  confusao: { browLift: 0.06, mouthCurve: -0.18, eyeOpen: 0.95, headTilt: 0.2, shoulderLift: 0.03 },
  curiosidade: { browLift: 0.18, mouthCurve: 0.24, eyeOpen: 1.08, headTilt: 0.16, shoulderLift: 0.02 },
  duvida: { browLift: -0.05, mouthCurve: -0.12, eyeOpen: 0.9, headTilt: 0.15, shoulderLift: 0.04 },
  desconfianca: { browLift: -0.18, mouthCurve: -0.28, eyeOpen: 0.76, headTilt: -0.1, shoulderLift: 0.02 },
  alivio: { browLift: 0.04, mouthCurve: 0.42, eyeOpen: 0.9, headTilt: -0.04, shoulderLift: -0.06 },
  sono: { browLift: -0.1, mouthCurve: -0.15, eyeOpen: 0.25, headTilt: -0.22, shoulderLift: -0.08 }
};

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function interpolarEmocaoCena(emocaoInicio = 'curiosidade', emocaoFim = 'feliz', progresso = 0) {
  const a = EMOCOES_COMPLETAS[String(emocaoInicio).toLowerCase()] || EMOCOES_COMPLETAS.curiosidade;
  const b = EMOCOES_COMPLETAS[String(emocaoFim).toLowerCase()] || EMOCOES_COMPLETAS.feliz;
  const e = easeInOutCubic(progresso);
  return {
    browLift: Number((a.browLift + (b.browLift - a.browLift) * e).toFixed(4)),
    mouthCurve: Number((a.mouthCurve + (b.mouthCurve - a.mouthCurve) * e).toFixed(4)),
    eyeOpen: Number((a.eyeOpen + (b.eyeOpen - a.eyeOpen) * e).toFixed(4)),
    headTilt: Number((a.headTilt + (b.headTilt - a.headTilt) * e).toFixed(4)),
    shoulderLift: Number((a.shoulderLift + (b.shoulderLift - a.shoulderLift) * e).toFixed(4)),
    progressoSuavizado: Number(e.toFixed(4))
  };
}

export function calcularOlharEContatoVisual({
  origem = { x: 0, y: 0 },
  alvo = { x: 1, y: 0 },
  frame = 0,
  fps = 30
} = {}) {
  const dx = Number(alvo.x || 0) - Number(origem.x || 0);
  const dy = Number(alvo.y || 0) - Number(origem.y || 0);
  const dist = Math.hypot(dx, dy) || 1;
  const t = frame / Math.max(1, fps);
  // Micro-sacadas naturais de baixa amplitude
  const saccadeX = Math.sin(t * 2.7) * 0.03;
  const saccadeY = Math.cos(t * 3.1) * 0.02;
  return {
    gazeX: Number(Math.max(-1, Math.min(1, dx / dist + saccadeX)).toFixed(4)),
    gazeY: Number(Math.max(-1, Math.min(1, dy / dist + saccadeY)).toFixed(4)),
    contatoVisual: true
  };
}

export function calcularSquashStretch(velocidadeVertical = 0, intensidade = 0.25) {
  const v = Math.max(-12, Math.min(12, Number(velocidadeVertical) || 0));
  const k = Math.max(0, Math.min(0.45, Number(intensidade) || 0.25));
  const stretch = Math.min(0.35, Math.abs(v) * 0.03 * (k / 0.25));
  const scaleY = Number((1 + stretch).toFixed(4));
  const invSqrt = Number((1 / Math.sqrt(scaleY)).toFixed(4));
  return {
    scaleX: invSqrt,
    scaleY,
    scaleZ: invSqrt,
    volumePreservado: Number((invSqrt * scaleY * invSqrt).toFixed(3))
  };
}

export function aplicarPrincipiosAnimacao({
  frame = 0,
  fps = 30,
  duracaoFrames = 60,
  antecipacaoFrames = 8,
  followThroughFrames = 10
} = {}) {
  const f = Math.max(0, Number(frame) || 0);
  const total = Math.max(1, Number(duracaoFrames) || 60);
  const ant = Math.max(0, Math.min(total * 0.3, Number(antecipacaoFrames) || 0));
  const ft = Math.max(0, Math.min(total * 0.3, Number(followThroughFrames) || 0));

  if (f < ant && ant > 0) {
    const p = f / ant;
    return { fase: 'antecipacao', fator: Number((-0.18 * Math.sin(p * Math.PI)).toFixed(4)), secundario: Number((-0.1 * p).toFixed(4)) };
  }
  if (f > total - ft && ft > 0) {
    const p = (f - (total - ft)) / ft;
    return { fase: 'follow_through', fator: Number((1 + 0.08 * Math.sin(p * Math.PI) * (1 - p)).toFixed(4)), secundario: Number((0.14 * Math.sin(p * Math.PI * 1.5) * (1 - p)).toFixed(4)) };
  }
  const coreSpan = Math.max(1, total - ant - ft);
  const coreT = (f - ant) / coreSpan;
  const e = easeInOutCubic(coreT);
  return {
    fase: 'acao',
    fator: Number(e.toFixed(4)),
    secundario: Number((Math.sin((f / Math.max(1, fps)) * 5) * 0.06).toFixed(4))
  };
}

export function selecionarGestoPorIntencao(fala = '') {
  const t = String(fala || '').toLowerCase();
  if (/oi|ol[aá]|bom dia|tchau|ate logo/.test(t)) return 'acenar';
  if (/olha|ali|aquele|veja|aqui/.test(t)) return 'apontar';
  if (/viva|conseguiu|parab[eé]ns|ganhou|oba/.test(t)) return 'comemorar';
  if (/n[aã]o|nunca|imposs[ií]vel|errado/.test(t)) return 'negar';
  if (/porque|ent[aã]o|funciona|passo|explic/.test(t)) return 'explicar';
  return 'conversar';
}

export const ACOES_ATUACAO_COMPLETAS = [
  'andar', 'correr', 'sentar', 'pular', 'dancar', 'chorar', 'rir', 'brigar',
  'assustar', 'pegar_objeto', 'conversar', 'comer', 'beber', 'dormir', 'cair',
  'subir', 'empurrar', 'carregar', 'abracar', 'bater_palma', 'telefonar', 'dirigir', 'olhar_mutuo'
];

// Etapa 4 — Keyframes reutilizáveis e transição suave entre ações (2D/3D)
export const ANIMACOES_KEYFRAMES_REUTILIZAVEIS = {
  andar: [
    { t: 0, bodyY: 0, armLeft: -22, armRight: 22, legLeft: 24, legRight: -24, tilt: 2 },
    { t: 0.5, bodyY: -5, armLeft: 22, armRight: -22, legLeft: -24, legRight: 24, tilt: -2 },
    { t: 1, bodyY: 0, armLeft: -22, armRight: 22, legLeft: 24, legRight: -24, tilt: 2 }
  ],
  correr: [
    { t: 0, bodyY: -2, armLeft: -48, armRight: 48, legLeft: 44, legRight: -40, tilt: 10 },
    { t: 0.5, bodyY: -12, armLeft: 48, armRight: -48, legLeft: -40, legRight: 44, tilt: 12 },
    { t: 1, bodyY: -2, armLeft: -48, armRight: 48, legLeft: 44, legRight: -40, tilt: 10 }
  ],
  pular: [
    { t: 0, bodyY: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tilt: 0 },
    { t: 0.2, bodyY: 8, armLeft: -20, armRight: -20, legLeft: -12, legRight: 12, tilt: 4 },
    { t: 0.55, bodyY: -36, armLeft: -110, armRight: -110, legLeft: 18, legRight: -14, tilt: -3 },
    { t: 1, bodyY: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tilt: 0 }
  ],
  dancar: [
    { t: 0, bodyY: 0, armLeft: -60, armRight: 20, legLeft: -10, legRight: 10, tilt: -8 },
    { t: 0.5, bodyY: -8, armLeft: 20, armRight: -60, legLeft: 10, legRight: -10, tilt: 8 },
    { t: 1, bodyY: 0, armLeft: -60, armRight: 20, legLeft: -10, legRight: 10, tilt: -8 }
  ],
  sentar: [
    { t: 0, bodyY: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tilt: 0 },
    { t: 1, bodyY: 24, armLeft: 14, armRight: 14, legLeft: 78, legRight: 78, tilt: -4 }
  ],
  levantar: [
    { t: 0, bodyY: 24, armLeft: 14, armRight: 14, legLeft: 78, legRight: 78, tilt: -4 },
    { t: 1, bodyY: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tilt: 0 }
  ],
  abracar: [
    { t: 0, bodyY: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tilt: 0 },
    { t: 0.5, bodyY: 2, armLeft: 65, armRight: -65, legLeft: 4, legRight: -4, tilt: 6 },
    { t: 1, bodyY: 0, armLeft: 55, armRight: -55, legLeft: 0, legRight: 0, tilt: 4 }
  ],
  rir: [
    { t: 0, bodyY: 0, armLeft: -10, armRight: 10, legLeft: 0, legRight: 0, tilt: -2 },
    { t: 0.5, bodyY: -6, armLeft: -25, armRight: 25, legLeft: 0, legRight: 0, tilt: -8 },
    { t: 1, bodyY: 0, armLeft: -10, armRight: 10, legLeft: 0, legRight: 0, tilt: -2 }
  ],
  chorar: [
    { t: 0, bodyY: 2, armLeft: 40, armRight: -40, legLeft: 0, legRight: 0, tilt: 10 },
    { t: 0.5, bodyY: 6, armLeft: 48, armRight: -48, legLeft: 0, legRight: 0, tilt: 14 },
    { t: 1, bodyY: 2, armLeft: 40, armRight: -40, legLeft: 0, legRight: 0, tilt: 10 }
  ],
  assustar: [
    { t: 0, bodyY: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tilt: 0 },
    { t: 0.35, bodyY: -14, armLeft: -85, armRight: 85, legLeft: -10, legRight: 10, tilt: -10 },
    { t: 1, bodyY: -4, armLeft: -45, armRight: 45, legLeft: -4, legRight: 4, tilt: -4 }
  ],
  conversar: [
    { t: 0, bodyY: 0, armLeft: 12, armRight: -16, legLeft: 0, legRight: 0, tilt: 2 },
    { t: 0.5, bodyY: -2, armLeft: -18, armRight: 24, legLeft: 0, legRight: 0, tilt: -3 },
    { t: 1, bodyY: 0, armLeft: 12, armRight: -16, legLeft: 0, legRight: 0, tilt: 2 }
  ],
  pegar_objeto: [
    { t: 0, bodyY: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tilt: 0 },
    { t: 0.5, bodyY: 10, armLeft: 10, armRight: 64, legLeft: 10, legRight: -10, tilt: 14 },
    { t: 1, bodyY: 0, armLeft: 12, armRight: 38, legLeft: 0, legRight: 0, tilt: 2 }
  ]
};

export function interpolarTransicaoAcao(poseA = {}, poseB = {}, progresso = 0) {
  const e = easeInOutCubic(progresso);
  const campos = new Set([...Object.keys(poseA || {}), ...Object.keys(poseB || {})]);
  const resultado = {};
  for (const k of campos) {
    if (k === 't') continue;
    const va = Number(poseA?.[k] ?? 0);
    const vb = Number(poseB?.[k] ?? 0);
    resultado[k] = Number((va + (vb - va) * e).toFixed(3));
  }
  return resultado;
}

export function avaliarKeyframeReutilizavel(acao = 'conversar', progresso = 0) {
  const lista = ANIMACOES_KEYFRAMES_REUTILIZAVEIS[String(acao || '').toLowerCase()]
    || ANIMACOES_KEYFRAMES_REUTILIZAVEIS.conversar;
  const t = Math.max(0, Math.min(1, Number(progresso) || 0));
  if (lista.length === 1 || t <= lista[0].t) return interpolarTransicaoAcao(lista[0], lista[0], 0);
  if (t >= lista[lista.length - 1].t) return interpolarTransicaoAcao(lista[lista.length - 1], lista[lista.length - 1], 0);

  for (let i = 0; i < lista.length - 1; i++) {
    const a = lista[i];
    const b = lista[i + 1];
    if (t >= a.t && t <= b.t) {
      const localT = (t - a.t) / Math.max(0.0001, b.t - a.t);
      return interpolarTransicaoAcao(a, b, localT);
    }
  }
  return interpolarTransicaoAcao(lista[0], lista[0], 0);
}
