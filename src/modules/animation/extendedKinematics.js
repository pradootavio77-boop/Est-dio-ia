// Super Missão — Etapa 1: Cinemática Estendida, Física Simples, Animais, Veículos e Multidões
// Módulos 4, 5, 6, 13 e 14

export const BIBLIOTECA_MOVIMENTOS_PRO = [
  'parado', 'conversar', 'andar', 'correr', 'saltar', 'dancar',
  'sentar', 'levantar', 'agachar', 'girar', 'acenar', 'apontar',
  'comemorar', 'pegar_objeto', 'escrever', 'digitar', 'abracar', 'esporte',
  'chorar', 'rir', 'brigar', 'assustar', 'comer', 'beber', 'dormir', 'cair',
  'subir', 'empurrar', 'carregar', 'bater_palma', 'telefonar', 'dirigir'
];

export function calcularSimulacaoFisicaSimples({
  y0 = 2,
  vy0 = 0,
  gravidade = 9.81,
  tempoSeg = 0,
  chaoY = 0,
  restituicao = 0.45
} = {}) {
  const g = Math.max(0.1, Number(gravidade) || 9.81);
  const t = Math.max(0, Number(tempoSeg) || 0);
  const e = Math.max(0, Math.min(0.95, Number(restituicao) || 0.45));
  const floor = Number(chaoY) || 0;
  let y = Number(y0) + Number(vy0) * t - 0.5 * g * t * t;
  let vy = Number(vy0) - g * t;
  let quicou = false;

  if (y < floor) {
    // Rebatimento simples mantendo objeto acima do chão (sem atravessamento)
    const penetracao = floor - y;
    y = floor + penetracao * e;
    vy = Math.abs(vy) * e;
    quicou = true;
  }

  return {
    y: Number(Math.max(floor, y).toFixed(4)),
    vy: Number(vy.toFixed(4)),
    noChao: y <= floor + 0.001,
    quicou
  };
}

export function calcularCicloAnimal({
  especie = 'cao',
  frame = 0,
  fps = 30,
  velocidade = 1
} = {}) {
  const t = (frame / Math.max(1, fps)) * Math.max(0.1, Number(velocidade) || 1);
  const esp = String(especie || 'cao').toLowerCase();

  if (esp === 'passaro') {
    const w = t * 12;
    return {
      especie: 'passaro',
      asaEsq: Number((Math.sin(w) * 1.1).toFixed(4)),
      asaDir: Number((-Math.sin(w) * 1.1).toFixed(4)),
      cauda: Number((Math.cos(w * 0.5) * 0.2).toFixed(4)),
      orelhas: 0,
      alturaVoo: Number((Math.abs(Math.sin(w * 0.5)) * 0.35).toFixed(4))
    };
  }

  const freq = esp === 'cavalo' ? 7.5 : esp === 'gato' ? 6.4 : 8.2;
  const w = t * freq;
  return {
    especie: esp,
    pataDiantEsq: Number((Math.sin(w) * 0.65).toFixed(4)),
    pataDiantDir: Number((-Math.sin(w) * 0.65).toFixed(4)),
    pataTrasEsq: Number((-Math.sin(w + 0.5) * 0.6).toFixed(4)),
    pataTrasDir: Number((Math.sin(w + 0.5) * 0.6).toFixed(4)),
    cauda: Number((Math.sin(w * 1.3) * 0.55).toFixed(4)),
    orelhas: Number((Math.cos(w * 0.8) * 0.14).toFixed(4))
  };
}

export function calcularMovimentoVeiculo({
  tipo = 'carro',
  frame = 0,
  fps = 30,
  velocidadeMs = 6,
  raioRodaM = 0.35
} = {}) {
  const t = frame / Math.max(1, fps);
  const v = Math.max(0, Number(velocidadeMs) || 0);
  const r = Math.max(0.05, Number(raioRodaM) || 0.35);
  const distancia = v * t;
  const rotacaoRodaRad = distancia / r;
  const suspensaoY = Math.sin(t * 7.5) * (v > 0 ? 0.015 : 0);

  return {
    tipo,
    distanciaM: Number(distancia.toFixed(4)),
    rotacaoRodaRad: Number(rotacaoRodaRad.toFixed(4)),
    suspensaoY: Number(suspensaoY.toFixed(4))
  };
}

export function gerarDistribuicaoMultidao({
  quantidade = 8,
  larguraM = 12,
  profundidadeM = 6,
  espacamentoMinM = 1.2
} = {}) {
  const n = Math.max(1, Math.min(80, Math.floor(Number(quantidade) || 1)));
  const minDist = Math.max(0.5, Number(espacamentoMinM) || 1.2);
  const cols = Math.max(1, Math.floor(larguraM / minDist));
  const agentes = [];

  for (let i = 0; i < n; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const jitterX = ((i * 37) % 10 - 5) * 0.04;
    const jitterZ = ((i * 53) % 10 - 5) * 0.04;
    const x = -larguraM / 2 + minDist * 0.5 + col * minDist + jitterX;
    const z = -profundidadeM / 2 + minDist * 0.5 + row * minDist + jitterZ;
    agentes.push({
      id: `crowd-${i + 1}`,
      x: Number(x.toFixed(3)),
      z: Number(z.toFixed(3)),
      faseOffset: i * 11,
      velocidade: Number((0.85 + (i % 4) * 0.1).toFixed(2))
    });
  }

  return agentes;
}
