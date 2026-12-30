// Fase 3: Cenários detalhados (escola, fazenda, casa) com profundidade e desfoque suave,
// planos de câmera (close, plano médio, zoom suave) e legendas palavra por palavra.

export const CENARIOS_DETALHADOS = {
  escola: {
    id: 'escola',
    nome: 'Sala de Aula (Escola)',
    palavrasChave: ['escola', 'sala de aula', 'aula', 'quadro', 'professor', 'professora', 'aluno', 'carteira', 'colegio'],
    gradienteFundo: 'linear-gradient(180deg, #f6e7c8 0%, #e5cfa4 55%, #b99768 100%)',
    gradienteChao: 'linear-gradient(180deg, #c9b08e 0%, #a18868 100%)',
    corLuzSolar: 'rgba(255, 241, 194, 0.34)',
    sombraChao: 'rgba(42, 28, 12, 0.34)',
    blurFundoPx: 2.5,
    planoPadrao: 'plano_medio',
    elementos: ['quadro verde', 'janelas ensolaradas', 'carteiras de madeira', 'estante desfocada']
  },
  fazenda: {
    id: 'fazenda',
    nome: 'Fazenda Ensolarada',
    palavrasChave: ['fazenda', 'sitio', 'campo', 'celeiro', 'vaca', 'cavalo', 'galinha', 'plantacao', 'cerca', 'rural'],
    gradienteFundo: 'linear-gradient(180deg, #7ec8f2 0%, #c9ebfa 50%, #83b85a 100%)',
    gradienteChao: 'linear-gradient(180deg, #76a847 0%, #4b7329 100%)',
    corLuzSolar: 'rgba(255, 247, 198, 0.32)',
    sombraChao: 'rgba(22, 42, 12, 0.36)',
    blurFundoPx: 3,
    planoPadrao: 'zoom_suave',
    elementos: ['ceu com nuvens', 'celeiro vermelho', 'cerca de madeira', 'colinas desfocadas']
  },
  casa: {
    id: 'casa',
    nome: 'Sala de Casa',
    palavrasChave: ['casa', 'sala de estar', 'sofa', 'quarto', 'cozinha', 'familia', 'lar', 'mesa', 'janela'],
    gradienteFundo: 'linear-gradient(180deg, #efe2d2 0%, #d8c3ab 58%, #9b7f62 100%)',
    gradienteChao: 'linear-gradient(180deg, #8c6a4a 0%, #5c432d 100%)',
    corLuzSolar: 'rgba(255, 236, 196, 0.28)',
    sombraChao: 'rgba(24, 16, 10, 0.38)',
    blurFundoPx: 2.8,
    planoPadrao: 'plano_medio',
    elementos: ['janela com cortina', 'sofa aconchegante', 'estante de livros', 'abajur quente']
  }
};

export const PLANOS_CAMERA = {
  close: {
    id: 'close',
    label: 'Close (rosto)',
    escalaInicio: 1.24,
    escalaFim: 1.32,
    offsetY: -10
  },
  plano_medio: {
    id: 'plano_medio',
    label: 'Plano médio',
    escalaInicio: 1.0,
    escalaFim: 1.06,
    offsetY: -2
  },
  zoom_suave: {
    id: 'zoom_suave',
    label: 'Zoom suave',
    escalaInicio: 1.0,
    escalaFim: 1.18,
    offsetY: -4
  }
};

function normalizarTextoBusca(valor = '') {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function resolverCenarioDetalhado(chaveOuTexto = '') {
  const texto = normalizarTextoBusca(chaveOuTexto);
  if (CENARIOS_DETALHADOS[texto]) return CENARIOS_DETALHADOS[texto];

  for (const cenario of Object.values(CENARIOS_DETALHADOS)) {
    if (cenario.palavrasChave.some(p => texto.includes(p))) {
      return cenario;
    }
  }
  return null;
}

export function calcularTransformCamera({ plano = 'plano_medio', progresso = 0 } = {}) {
  const cfg = PLANOS_CAMERA[plano] || PLANOS_CAMERA.plano_medio;
  const t = Math.max(0, Math.min(1, Number(progresso) || 0));
  const suave = t * t * (3 - 2 * t); // smoothstep
  const escala = cfg.escalaInicio + (cfg.escalaFim - cfg.escalaInicio) * suave;
  const translateY = cfg.offsetY * (0.65 + 0.35 * suave);

  return {
    plano: cfg.id,
    escala: Number(escala.toFixed(4)),
    translateY: Number(translateY.toFixed(2)),
    cssTransform: `scale(${escala.toFixed(4)}) translateY(${translateY.toFixed(2)}%)`
  };
}

/**
 * Segmenta uma fala em blocos curtos (estilo vertical 9:16) e destaca
 * exatamente a palavra ativa conforme o progresso (0..1) da cena.
 */
export function segmentarLegendaPalavraPorPalavra(texto = '', progresso = 0, { maxPorBloco = 4 } = {}) {
  const limpo = String(texto || '').trim().replace(/\s+/g, ' ');
  if (!limpo) {
    return { palavras: [], indiceAtivo: -1, textoBloco: '' };
  }
  const todas = limpo.split(' ');
  const t = Math.max(0, Math.min(0.9999, Number(progresso) || 0));
  const indiceGlobal = Math.min(todas.length - 1, Math.floor(t * todas.length));
  const tamanho = Math.max(2, Math.floor(Number(maxPorBloco) || 4));
  const inicioBloco = Math.floor(indiceGlobal / tamanho) * tamanho;
  const palavras = todas.slice(inicioBloco, inicioBloco + tamanho);

  return {
    palavras,
    indiceAtivo: indiceGlobal - inicioBloco,
    textoBloco: palavras.join(' ')
  };
}

export const FORMATO_VERTICAL_PADRAO = {
  aspectRatio: '9:16',
  width: 1080,
  height: 1920
};
