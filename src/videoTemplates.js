// Catálogo de formatos, tipos de vídeo e planejador inteligente do MOTION STUDIO.
// Permite escolher estilos e formatos reais (16:9, 9:16, 1:1) preservando
// compatibilidade total com o Rig 2D, o Rig 3D (Three.js), Sonic WAV e legendas.

export const FORMATOS_VIDEO = {
  '16:9': {
    id: '16:9',
    label: 'Horizontal (16:9)',
    uso: 'YouTube, Cinema, Educativo, Institucional',
    width: 1920,
    height: 1080,
    width4k: 3840,
    height4k: 2160
  },
  '9:16': {
    id: '9:16',
    label: 'Vertical (9:16)',
    uso: 'Shorts, Reels, TikTok',
    width: 1080,
    height: 1920,
    width4k: 2160,
    height4k: 3840
  },
  '1:1': {
    id: '1:1',
    label: 'Quadrado (1:1)',
    uso: 'Feed social e anúncios',
    width: 1080,
    height: 1080,
    width4k: 2160,
    height4k: 2160
  }
};

export const TIPOS_VIDEO = {
  animacao_2d: {
    id: 'animacao_2d',
    label: 'Animação 2D Articulada',
    motor: 'rig_2d',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Personagens 2D hierárquicos com cotovelos, joelhos, piscada, expressões e lip-sync seletivo.'
  },
  animacao_3d: {
    id: 'animacao_3d',
    label: 'Animação 3D Real (Three.js)',
    motor: 'rig_3d',
    formatoPadrao: '16:9',
    status: 'em_validacao_local',
    requerIAExterna: false,
    descricao: 'Personagens e cenário 3D reais renderizados via Three.js/WebGL (SwiftShader) dentro do MP4.'
  },
  cinematografico: {
    id: 'cinematografico',
    label: 'Narrativo Cinematográfico',
    motor: 'cinematografico',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Enquadramento widescreen amplo, tipografia editorial, holofote, partículas e câmera dramática.'
  },
  educativo: {
    id: 'educativo',
    label: 'Vídeo Educativo',
    motor: 'educativo',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Estrutura didática com número do capítulo, cartão de tópico, pontos-chave e legenda clara.'
  },
  vertical_social: {
    id: 'vertical_social',
    label: 'Vertical (Shorts / Reels / TikTok)',
    motor: 'social_vertical',
    formatoPadrao: '9:16',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Formato 1080x1920 com gancho no topo, legenda central de alto impacto e ritmo dinâmico.'
  },
  historia_personagens: {
    id: 'historia_personagens',
    label: 'História com Personagens e Diálogos',
    motor: 'rig_2d',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Diálogos alternados com lip-sync exclusivo para quem fala e cenários animados por cena.'
  },
  desenho_animado: {
    id: 'desenho_animado',
    label: 'Desenho Animado',
    motor: 'rig_2d',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Personagens estilizados 2D (ou 3D via rig_3d) com expressões marcantes e movimento.'
  },
  publicitario: {
    id: 'publicitario',
    label: 'Vídeo Publicitário',
    motor: 'social_vertical',
    formatoPadrao: '9:16',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Foco em gancho rápido, proposta de valor e chamada para ação (CTA) legível em celular.'
  },
  youtube: {
    id: 'youtube',
    label: 'Vídeo para YouTube',
    motor: 'educativo',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Formato horizontal 1080p estruturado em blocos/capítulos com trilha e legendas.'
  },
  institucional: {
    id: 'institucional',
    label: 'Vídeo Institucional',
    motor: 'cinematografico',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Estética P&B corporativa minimalista com títulos fortes e narração limpa.'
  },
  documentario: {
    id: 'documentario',
    label: 'Documentário / Narrativo',
    motor: 'cinematografico',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Ritmo contemplativo com câmera suave, legendas limpas e imagens de apoio opcionais.'
  },
  apresentacao: {
    id: 'apresentacao',
    label: 'Apresentação com Textos e Imagens',
    motor: 'educativo',
    formatoPadrao: '16:9',
    status: 'pronto_local',
    requerIAExterna: false,
    descricao: 'Slides animados com título, destaques, imagens enviadas pelo usuário e narração.'
  },
  realista: {
    id: 'realista',
    label: 'Vídeo Realista (Híbrido IA)',
    motor: 'cinematografico',
    formatoPadrao: '16:9',
    status: 'requer_midia_externa',
    requerIAExterna: true,
    descricao: 'Requer imagens/vídeos reais enviados pelo usuário ou API externa paga de geração de vídeo/imagem.'
  }
};

export function resolverFormatoVideo(formato = '16:9', resolucao = '1080p') {
  const f = FORMATOS_VIDEO[formato] || FORMATOS_VIDEO['16:9'];
  const usar4k = String(resolucao || '').toLowerCase() === '4k';
  return {
    id: f.id,
    label: f.label,
    uso: f.uso,
    width: usar4k ? f.width4k : f.width,
    height: usar4k ? f.height4k : f.height,
    resolucao: usar4k ? '4k' : '1080p'
  };
}

export function resolverTipoVideo(tipo = 'animacao_2d') {
  return TIPOS_VIDEO[tipo] || TIPOS_VIDEO.animacao_2d;
}

/**
 * Planejador inteligente local (sem custo de IA): analisa roteiro, estilo visual
 * e formato pedido para escolher motor de render, câmera e estrutura adequados.
 */
export function planejarProducaoPorRoteiro({
  roteiro = '',
  estiloVisual = '',
  formato = '',
  tipoVideo = ''
} = {}) {
  const texto = [roteiro, estiloVisual, tipoVideo].join(' ').toLowerCase();

  let tipoEscolhido = tipoVideo && TIPOS_VIDEO[tipoVideo] ? tipoVideo : '';
  if (!tipoEscolhido) {
    if (/3d|three|webgl|tridimensional/.test(texto)) tipoEscolhido = 'animacao_3d';
    else if (/shorts|reels|tiktok|vertical/.test(texto)) tipoEscolhido = 'vertical_social';
    else if (/aula|educativ|tutorial|dica|aprenda|passo a passo|curso/.test(texto)) tipoEscolhido = 'educativo';
    else if (/document[aá]rio|narrativ|cinema|hist[oó]ria real/.test(texto)) tipoEscolhido = 'cinematografico';
    else if (/institucional|empresa|marca|sobre n[oó]s/.test(texto)) tipoEscolhido = 'institucional';
    else if (/an[uú]ncio|publicit|venda|promo|oferta|cta/.test(texto)) tipoEscolhido = 'publicitario';
    else if (/apresenta[cç][aã]o|slide|relat[oó]rio/.test(texto)) tipoEscolhido = 'apresentacao';
    else if (/realista|fotorreal/.test(texto)) tipoEscolhido = 'realista';
    else tipoEscolhido = 'animacao_2d';
  }

  const def = resolverTipoVideo(tipoEscolhido);
  const fmt = resolverFormatoVideo(formato || def.formatoPadrao);

  return {
    tipoVideo: def.id,
    motor: def.motor,
    formato: fmt.id,
    width: fmt.width,
    height: fmt.height,
    status: def.status,
    requerIAExterna: def.requerIAExterna,
    incluirLegendas: true,
    cameraPadrao: def.motor === 'cinematografico'
      ? 'drama_push'
      : def.motor === 'social_vertical'
        ? 'zoom_in'
        : def.motor === 'educativo'
          ? 'estatico'
          : 'tracking'
  };
}
