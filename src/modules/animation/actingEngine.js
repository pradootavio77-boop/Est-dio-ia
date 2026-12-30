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
