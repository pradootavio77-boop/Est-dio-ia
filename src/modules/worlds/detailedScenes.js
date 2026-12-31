// Fase 3 e Fase 6: Cenários detalhados (com dia/noite, profundidade e desfoque suave),
// planos de câmera completos (close, plano médio, zoom suave, travelling, giro, tremor, lenta, dividida, flashback)
// e legendas palavra por palavra.

export const CENARIOS_DETALHADOS = {
  // Casa (cômodos)
  casa: {
    id: 'casa',
    nome: 'Casa — Sala',
    palavrasChave: ['casa', 'sala de estar', 'sofa', 'familia', 'lar', 'mesa', 'abajur'],
    gradienteFundo: 'linear-gradient(180deg, #efe2d2 0%, #d8c3ab 58%, #9b7f62 100%)',
    gradienteChao: 'linear-gradient(180deg, #8c6a4a 0%, #5c432d 100%)',
    corLuzSolar: 'rgba(255, 236, 196, 0.28)',
    sombraChao: 'rgba(24, 16, 10, 0.38)',
    blurFundoPx: 2.8,
    planoPadrao: 'plano_medio',
    elementos: ['janela com cortina', 'sofa aconchegante', 'estante de livros', 'abajur quente']
  },
  casa_quarto: {
    id: 'casa_quarto',
    nome: 'Casa — Quarto',
    palavrasChave: ['quarto', 'cama', 'travesseiro', 'guarda-roupa', 'dormir'],
    gradienteFundo: 'linear-gradient(180deg, #dfd7ea 0%, #b8a9cb 58%, #77668c 100%)',
    gradienteChao: 'linear-gradient(180deg, #7d624d 0%, #4d3b2c 100%)',
    corLuzSolar: 'rgba(233, 213, 255, 0.28)',
    sombraChao: 'rgba(24, 16, 32, 0.36)',
    blurFundoPx: 2.6,
    planoPadrao: 'plano_medio',
    elementos: ['cama', 'janela', 'mesa de cabeceira', 'tapete']
  },
  casa_cozinha: {
    id: 'casa_cozinha',
    nome: 'Casa — Cozinha',
    palavrasChave: ['cozinha', 'fogao', 'geladeira', 'panela', 'comida', 'cafe'],
    gradienteFundo: 'linear-gradient(180deg, #f3f4f6 0%, #d6d3d1 58%, #a8a29e 100%)',
    gradienteChao: 'linear-gradient(180deg, #d4d4d8 0%, #9ca3af 100%)',
    corLuzSolar: 'rgba(255, 247, 214, 0.3)',
    sombraChao: 'rgba(24, 24, 27, 0.3)',
    blurFundoPx: 2.4,
    planoPadrao: 'plano_medio',
    elementos: ['bancada', 'geladeira', 'fogao', 'armarios']
  },
  casa_banheiro: {
    id: 'casa_banheiro',
    nome: 'Casa — Banheiro',
    palavrasChave: ['banheiro', 'pia', 'chuveiro', 'espelho', 'toalha'],
    gradienteFundo: 'linear-gradient(180deg, #e0f2fe 0%, #bae6fd 58%, #7dd3fc 100%)',
    gradienteChao: 'linear-gradient(180deg, #e5e7eb 0%, #cbd5e1 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.34)',
    sombraChao: 'rgba(15, 23, 42, 0.25)',
    blurFundoPx: 2.4,
    planoPadrao: 'plano_medio',
    elementos: ['espelho', 'pia', 'azulejos', 'box']
  },
  // Principais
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
  rua: {
    id: 'rua',
    nome: 'Rua da Cidade',
    palavrasChave: ['rua', 'cidade', 'calcada', 'avenida', 'predio', 'semaforo', 'transito'],
    gradienteFundo: 'linear-gradient(180deg, #93c5fd 0%, #cbd5e1 56%, #64748b 100%)',
    gradienteChao: 'linear-gradient(180deg, #475569 0%, #1e293b 100%)',
    corLuzSolar: 'rgba(255, 248, 220, 0.25)',
    sombraChao: 'rgba(15, 23, 42, 0.4)',
    blurFundoPx: 2.8,
    planoPadrao: 'travelling',
    elementos: ['predios', 'postes de luz', 'calcada', 'faixa de pedestre']
  },
  mercado: {
    id: 'mercado',
    nome: 'Mercado / Supermercado',
    palavrasChave: ['mercado', 'supermercado', 'compras', 'prateleira', 'caixa'],
    gradienteFundo: 'linear-gradient(180deg, #fef9c3 0%, #e5e7eb 58%, #9ca3af 100%)',
    gradienteChao: 'linear-gradient(180deg, #d1d5db 0%, #9ca3af 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.3)',
    sombraChao: 'rgba(24, 24, 27, 0.28)',
    blurFundoPx: 2.4,
    planoPadrao: 'plano_medio',
    elementos: ['corredores', 'prateleiras', 'frutas', 'carrinho']
  },
  hospital: {
    id: 'hospital',
    nome: 'Hospital / Clínica',
    palavrasChave: ['hospital', 'clinica', 'medico', 'enfermeira', 'consulta', 'saude'],
    gradienteFundo: 'linear-gradient(180deg, #ecfeff 0%, #cffafe 56%, #a5f3fc 100%)',
    gradienteChao: 'linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.35)',
    sombraChao: 'rgba(15, 23, 42, 0.25)',
    blurFundoPx: 2.2,
    planoPadrao: 'plano_medio',
    elementos: ['maca', 'monitor', 'janela clara', 'cruz vermelha']
  },
  praia: {
    id: 'praia',
    nome: 'Praia',
    palavrasChave: ['praia', 'mar', 'areia', 'onda', 'sol', 'ferias', 'verao'],
    gradienteFundo: 'linear-gradient(180deg, #38bdf8 0%, #bae6fd 46%, #0284c7 68%, #f5deb3 100%)',
    gradienteChao: 'linear-gradient(180deg, #f3d299 0%, #d4a66a 100%)',
    corLuzSolar: 'rgba(255, 244, 179, 0.38)',
    sombraChao: 'rgba(66, 44, 16, 0.3)',
    blurFundoPx: 2.6,
    planoPadrao: 'zoom_suave',
    elementos: ['mar azul', 'areia clara', 'coqueiro', 'guarda-sol']
  },
  floresta: {
    id: 'floresta',
    nome: 'Floresta',
    palavrasChave: ['floresta', 'mata', 'arvore', 'trilha', 'selva', 'natureza'],
    gradienteFundo: 'linear-gradient(180deg, #86efac 0%, #22c55e 40%, #166534 100%)',
    gradienteChao: 'linear-gradient(180deg, #3f6212 0%, #1a2e05 100%)',
    corLuzSolar: 'rgba(236, 252, 203, 0.26)',
    sombraChao: 'rgba(10, 22, 8, 0.44)',
    blurFundoPx: 3.2,
    planoPadrao: 'travelling',
    elementos: ['arvores altas', 'raios de sol', 'trilha de terra', 'arbustos']
  },
  escritorio: {
    id: 'escritorio',
    nome: 'Escritório',
    palavrasChave: ['escritorio', 'trabalho', 'reuniao', 'computador', 'empresa'],
    gradienteFundo: 'linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 58%, #94a3b8 100%)',
    gradienteChao: 'linear-gradient(180deg, #64748b 0%, #475569 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.28)',
    sombraChao: 'rgba(15, 23, 42, 0.32)',
    blurFundoPx: 2.6,
    planoPadrao: 'plano_medio',
    elementos: ['mesas', 'monitores', 'vidraca', 'cadeiras']
  },
  espaco: {
    id: 'espaco',
    nome: 'Espaço Sideral',
    palavrasChave: ['espaco', 'planeta', 'foguete', 'astronauta', 'galaxia', 'estrela', 'lua'],
    gradienteFundo: 'linear-gradient(180deg, #020617 0%, #0f172a 55%, #1e1b4b 100%)',
    gradienteChao: 'linear-gradient(180deg, #334155 0%, #0f172a 100%)',
    corLuzSolar: 'rgba(147, 197, 253, 0.22)',
    sombraChao: 'rgba(0, 0, 0, 0.5)',
    blurFundoPx: 1.5,
    planoPadrao: 'giro',
    elementos: ['estrelas', 'planeta', 'nebulosa', 'nave']
  },
  // Extras pedidos
  igreja: {
    id: 'igreja',
    nome: 'Igreja',
    palavrasChave: ['igreja', 'capela', 'vitral', 'sino', 'culto', 'missa'],
    gradienteFundo: 'linear-gradient(180deg, #fef3c7 0%, #d6b88d 55%, #7c5c3e 100%)',
    gradienteChao: 'linear-gradient(180deg, #78716c 0%, #44403c 100%)',
    corLuzSolar: 'rgba(254, 240, 138, 0.3)',
    sombraChao: 'rgba(28, 25, 23, 0.4)',
    blurFundoPx: 2.6,
    planoPadrao: 'plano_medio',
    elementos: ['vitrais', 'bancos de madeira', 'altar']
  },
  shopping: {
    id: 'shopping',
    nome: 'Shopping',
    palavrasChave: ['shopping', 'loja', 'vitrine', 'praca de alimentacao'],
    gradienteFundo: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 55%, #64748b 100%)',
    gradienteChao: 'linear-gradient(180deg, #e2e8f0 0%, #94a3b8 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.32)',
    sombraChao: 'rgba(15, 23, 42, 0.28)',
    blurFundoPx: 2.8,
    planoPadrao: 'travelling',
    elementos: ['vitrines', 'escada rolante', 'claraboia']
  },
  lanchonete: {
    id: 'lanchonete',
    nome: 'Lanchonete',
    palavrasChave: ['lanchonete', 'hamburguer', 'restaurante', 'cafe', 'balcao'],
    gradienteFundo: 'linear-gradient(180deg, #fee2e2 0%, #fca5a5 48%, #7f1d1d 100%)',
    gradienteChao: 'linear-gradient(180deg, #d4d4d8 0%, #71717a 100%)',
    corLuzSolar: 'rgba(254, 226, 226, 0.26)',
    sombraChao: 'rgba(24, 16, 16, 0.35)',
    blurFundoPx: 2.4,
    planoPadrao: 'plano_medio',
    elementos: ['balcao', 'banquetas', 'cardapio', 'luz neon']
  },
  posto: {
    id: 'posto',
    nome: 'Posto de Combustível',
    palavrasChave: ['posto', 'gasolina', 'combustivel', 'abastecer'],
    gradienteFundo: 'linear-gradient(180deg, #93c5fd 0%, #fde68a 58%, #64748b 100%)',
    gradienteChao: 'linear-gradient(180deg, #475569 0%, #1e293b 100%)',
    corLuzSolar: 'rgba(255, 247, 194, 0.28)',
    sombraChao: 'rgba(15, 23, 42, 0.38)',
    blurFundoPx: 2.6,
    planoPadrao: 'plano_medio',
    elementos: ['bombas', 'cobertura', 'conveniencia']
  },
  banco: {
    id: 'banco',
    nome: 'Banco',
    palavrasChave: ['banco', 'dinheiro', 'cofre', 'caixa eletronico'],
    gradienteFundo: 'linear-gradient(180deg, #f1f5f9 0%, #cbd5e1 55%, #475569 100%)',
    gradienteChao: 'linear-gradient(180deg, #cbd5e1 0%, #64748b 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.28)',
    sombraChao: 'rgba(15, 23, 42, 0.32)',
    blurFundoPx: 2.5,
    planoPadrao: 'plano_medio',
    elementos: ['balcao de atendimento', 'colunas', 'cofre']
  },
  delegacia: {
    id: 'delegacia',
    nome: 'Delegacia',
    palavrasChave: ['delegacia', 'policia', 'policial', 'investigacao'],
    gradienteFundo: 'linear-gradient(180deg, #dbeafe 0%, #64748b 58%, #1e293b 100%)',
    gradienteChao: 'linear-gradient(180deg, #475569 0%, #1e293b 100%)',
    corLuzSolar: 'rgba(191, 219, 254, 0.24)',
    sombraChao: 'rgba(15, 23, 42, 0.42)',
    blurFundoPx: 2.5,
    planoPadrao: 'plano_medio',
    elementos: ['mesa', 'mural de fotos', 'brasao']
  },
  parque: {
    id: 'parque',
    nome: 'Parque',
    palavrasChave: ['parque', 'praca', 'banco', 'passeio', 'balanco'],
    gradienteFundo: 'linear-gradient(180deg, #7dd3fc 0%, #bae6fd 50%, #4ade80 100%)',
    gradienteChao: 'linear-gradient(180deg, #4ade80 0%, #166534 100%)',
    corLuzSolar: 'rgba(254, 249, 195, 0.3)',
    sombraChao: 'rgba(20, 40, 16, 0.34)',
    blurFundoPx: 2.8,
    planoPadrao: 'zoom_suave',
    elementos: ['arvores', 'banco', 'caminho', 'fonte']
  },
  campo_futebol: {
    id: 'campo_futebol',
    nome: 'Campo de Futebol',
    palavrasChave: ['futebol', 'campo', 'estadio', 'gol', 'bola', 'jogo'],
    gradienteFundo: 'linear-gradient(180deg, #38bdf8 0%, #bae6fd 48%, #22c55e 100%)',
    gradienteChao: 'linear-gradient(180deg, #16a34a 0%, #15803d 100%)',
    corLuzSolar: 'rgba(255, 251, 235, 0.32)',
    sombraChao: 'rgba(10, 40, 18, 0.36)',
    blurFundoPx: 2.5,
    planoPadrao: 'travelling',
    elementos: ['gramado', 'trave', 'linhas brancas', 'arquibancada']
  },
  montanha: {
    id: 'montanha',
    nome: 'Montanha',
    palavrasChave: ['montanha', 'serra', 'pico', 'escalar', 'trilha alta'],
    gradienteFundo: 'linear-gradient(180deg, #60a5fa 0%, #bfdbfe 46%, #64748b 100%)',
    gradienteChao: 'linear-gradient(180deg, #78716c 0%, #44403c 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.3)',
    sombraChao: 'rgba(24, 24, 27, 0.4)',
    blurFundoPx: 3.0,
    planoPadrao: 'zoom_suave',
    elementos: ['picos', 'nuvens', 'pedras', 'pinheiros']
  },
  deserto: {
    id: 'deserto',
    nome: 'Deserto',
    palavrasChave: ['deserto', 'duna', 'cacto', 'calor', 'areia quente'],
    gradienteFundo: 'linear-gradient(180deg, #fbbf24 0%, #fde68a 52%, #d97706 100%)',
    gradienteChao: 'linear-gradient(180deg, #f59e0b 0%, #b45309 100%)',
    corLuzSolar: 'rgba(254, 240, 138, 0.4)',
    sombraChao: 'rgba(69, 26, 3, 0.36)',
    blurFundoPx: 2.6,
    planoPadrao: 'travelling',
    elementos: ['dunas', 'sol forte', 'cactos']
  },
  neve: {
    id: 'neve',
    nome: 'Paisagem de Neve',
    palavrasChave: ['neve', 'gelo', 'inverno', 'frio', 'boneco de neve'],
    gradienteFundo: 'linear-gradient(180deg, #e0f2fe 0%, #f8fafc 55%, #cbd5e1 100%)',
    gradienteChao: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
    corLuzSolar: 'rgba(255, 255, 255, 0.42)',
    sombraChao: 'rgba(30, 58, 138, 0.22)',
    blurFundoPx: 2.6,
    planoPadrao: 'zoom_suave',
    elementos: ['montes nevados', 'pinheiros brancos', 'flocos']
  },
  caverna: {
    id: 'caverna',
    nome: 'Caverna',
    palavrasChave: ['caverna', 'gruta', 'escuridao', 'tesouro', 'pedra'],
    gradienteFundo: 'linear-gradient(180deg, #1c1917 0%, #292524 58%, #44403c 100%)',
    gradienteChao: 'linear-gradient(180deg, #44403c 0%, #1c1917 100%)',
    corLuzSolar: 'rgba(251, 191, 36, 0.16)',
    sombraChao: 'rgba(0, 0, 0, 0.56)',
    blurFundoPx: 2.4,
    planoPadrao: 'zoom_suave',
    elementos: ['estalactites', 'rochas', 'tocha']
  },
  castelo: {
    id: 'castelo',
    nome: 'Castelo',
    palavrasChave: ['castelo', 'rei', 'rainha', 'princesa', 'torre', 'medieval'],
    gradienteFundo: 'linear-gradient(180deg, #a78bfa 0%, #ddd6fe 50%, #6b7280 100%)',
    gradienteChao: 'linear-gradient(180deg, #78716c 0%, #44403c 100%)',
    corLuzSolar: 'rgba(254, 243, 199, 0.28)',
    sombraChao: 'rgba(24, 24, 27, 0.42)',
    blurFundoPx: 2.8,
    planoPadrao: 'zoom_suave',
    elementos: ['torres', 'bandeiras', 'ponte levadica']
  },
  fundo_mar: {
    id: 'fundo_mar',
    nome: 'Fundo do Mar',
    palavrasChave: ['fundo do mar', 'oceano', 'peixe', 'tubarao', 'coral', 'submarino'],
    gradienteFundo: 'linear-gradient(180deg, #0284c7 0%, #0369a1 52%, #0c4a6e 100%)',
    gradienteChao: 'linear-gradient(180deg, #164e63 0%, #082f49 100%)',
    corLuzSolar: 'rgba(125, 211, 252, 0.24)',
    sombraChao: 'rgba(4, 18, 32, 0.48)',
    blurFundoPx: 2.8,
    planoPadrao: 'travelling',
    elementos: ['corais', 'bolhas', 'raios de luz na agua', 'algas']
  }
};

export const PLANOS_CAMERA = {
  close: { id: 'close', label: 'Close (rosto)', escalaInicio: 1.24, escalaFim: 1.32, offsetY: -10, panX: 0 },
  plano_medio: { id: 'plano_medio', label: 'Plano médio', escalaInicio: 1.0, escalaFim: 1.06, offsetY: -2, panX: 0 },
  zoom_suave: { id: 'zoom_suave', label: 'Zoom suave', escalaInicio: 1.0, escalaFim: 1.18, offsetY: -4, panX: 0 },
  travelling: { id: 'travelling', label: 'Travelling lateral', escalaInicio: 1.1, escalaFim: 1.14, offsetY: -2, panX: 10 },
  giro: { id: 'giro', label: 'Giro suave', escalaInicio: 1.08, escalaFim: 1.14, offsetY: -2, panX: 0, rotateDeg: 4 },
  camera_seguindo: { id: 'camera_seguindo', label: 'Câmera seguindo personagem', escalaInicio: 1.12, escalaFim: 1.12, offsetY: -4, panX: 6 },
  camera_lenta: { id: 'camera_lenta', label: 'Câmera lenta (suave)', escalaInicio: 1.02, escalaFim: 1.08, offsetY: -2, panX: 0 },
  tremor_camera: { id: 'tremor_camera', label: 'Tremor de câmera', escalaInicio: 1.06, escalaFim: 1.1, offsetY: -2, panX: 0, shake: true },
  tela_dividida: { id: 'tela_dividida', label: 'Tela dividida', escalaInicio: 1.0, escalaFim: 1.02, offsetY: 0, panX: 0, splitScreen: true },
  flashback: { id: 'flashback', label: 'Flashback (sépia)', escalaInicio: 1.04, escalaFim: 1.12, offsetY: -3, panX: 0, cssFilter: 'sepia(0.65) contrast(1.05)' }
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

export function aplicarPeriodoDiaNoite(cenario, periodo = 'dia') {
  if (!cenario) return null;
  if (String(periodo || 'dia').toLowerCase() !== 'noite') {
    return { ...cenario, periodo: 'dia', filtroPeriodo: 'none' };
  }
  return {
    ...cenario,
    periodo: 'noite',
    corLuzSolar: 'rgba(147, 197, 253, 0.16)',
    sombraChao: 'rgba(2, 6, 23, 0.58)',
    filtroPeriodo: 'brightness(0.62) saturate(0.85) hue-rotate(-14deg)'
  };
}

export function calcularTransformCamera({ plano = 'plano_medio', progresso = 0 } = {}) {
  const cfg = PLANOS_CAMERA[plano] || PLANOS_CAMERA.plano_medio;
  const t = Math.max(0, Math.min(1, Number(progresso) || 0));
  const suave = t * t * (3 - 2 * t); // smoothstep
  const escala = cfg.escalaInicio + (cfg.escalaFim - cfg.escalaInicio) * suave;
  const translateY = cfg.offsetY * (0.65 + 0.35 * suave);
  const translateX = (cfg.panX || 0) * (suave - 0.5);
  const shakeX = cfg.shake ? Math.sin(t * 48) * 1.4 : 0;
  const shakeY = cfg.shake ? Math.cos(t * 60) * 1.1 : 0;
  const rotateDeg = cfg.rotateDeg ? cfg.rotateDeg * (suave - 0.5) * 2 : 0;

  return {
    plano: cfg.id,
    escala: Number(escala.toFixed(4)),
    translateY: Number(translateY.toFixed(2)),
    translateX: Number((translateX + shakeX).toFixed(2)),
    rotateDeg: Number(rotateDeg.toFixed(2)),
    cssFilter: cfg.cssFilter || 'none',
    cssTransform: `scale(${escala.toFixed(4)}) translate(${(translateX + shakeX).toFixed(2)}%, ${(translateY + shakeY).toFixed(2)}%)${rotateDeg ? ` rotate(${rotateDeg.toFixed(2)}deg)` : ''}`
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

export function buscarCenariosDetalhados(query = '') {
  const q = normalizarTextoBusca(query).trim();
  const todos = Object.values(CENARIOS_DETALHADOS);
  if (!q) return todos;
  return todos.filter(c =>
    normalizarTextoBusca(`${c.id} ${c.nome} ${(c.palavrasChave || []).join(' ')} ${(c.elementos || []).join(' ')}`).includes(q)
  );
}

export const CLIMAS_CENARIO = ['limpo', 'chuva', 'neve', 'neblina', 'tempestade'];
export const HORARIOS_CENARIO = ['dia', 'entardecer', 'noite', 'madrugada'];

export function aplicarAtmosferaCenario(cenario, { periodo = 'dia', clima = 'limpo' } = {}) {
  if (!cenario) return null;
  const h = HORARIOS_CENARIO.includes(String(periodo || 'dia').toLowerCase())
    ? String(periodo || 'dia').toLowerCase()
    : 'dia';
  const c = CLIMAS_CENARIO.includes(String(clima || 'limpo').toLowerCase())
    ? String(clima || 'limpo').toLowerCase()
    : 'limpo';

  const base = h === 'noite'
    ? aplicarPeriodoDiaNoite(cenario, 'noite')
    : h === 'entardecer'
      ? { ...cenario, periodo: 'entardecer', corLuzSolar: 'rgba(251, 146, 60, 0.34)', sombraChao: 'rgba(42, 18, 8, 0.44)', filtroPeriodo: 'sepia(0.28) saturate(1.18) brightness(0.92)' }
      : h === 'madrugada'
        ? { ...cenario, periodo: 'madrugada', corLuzSolar: 'rgba(99, 102, 241, 0.18)', sombraChao: 'rgba(2, 6, 23, 0.62)', filtroPeriodo: 'brightness(0.52) contrast(1.08) hue-rotate(-20deg)' }
        : aplicarPeriodoDiaNoite(cenario, 'dia');

  const filtroClima = c === 'chuva'
    ? 'brightness(0.86) saturate(0.8)'
    : c === 'neve'
      ? 'brightness(1.06) saturate(0.75)'
      : c === 'neblina'
        ? 'contrast(0.88) brightness(1.02)'
        : c === 'tempestade'
          ? 'brightness(0.68) contrast(1.18) saturate(0.72)'
          : 'none';

  const combinado = [base.filtroPeriodo, filtroClima].filter(f => f && f !== 'none').join(' ') || 'none';
  return { ...base, clima: c, filtroAtmosfera: combinado };
}
