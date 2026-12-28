// Ficha persistente de identidade visual dos personagens do MOTION STUDIO.
// Dirige o Rig 2D articulado, o Rig 3D (Three.js), o vídeo Remotion 1080p,
// os prompts de consistência de IA e os agentes especializados.

export const CORES_CABELO = {
  Preto: '#17151c',
  Castanho: '#59351f',
  Loiro: '#e5bd55',
  Ruivo: '#b84e27',
  Colorido: '#9b55df',
  Grisalho: '#9ca3af',
  Branco: '#f3f4f6'
};

export const CORES_ROUPA = {
  Casual: '#2f2f35',
  Social: '#18181b',
  Esportivo: '#3f3f46',
  Fantasia: '#52525b',
  Futurista: '#e4e4e7'
};

export const ESTILOS_CABELO = [
  { id: 'curto', label: 'Curto clássico' },
  { id: 'cacheado', label: 'Cacheado / volume' },
  { id: 'longo', label: 'Longo' },
  { id: 'rabo_cavalo', label: 'Rabo de cavalo' },
  { id: 'moicano', label: 'Estilizado / topete' },
  { id: 'franja', label: 'Franja lateral' },
  { id: 'careca', label: 'Sem cabelo' }
];

export const FORMATOS_ROSTO = [
  { id: 'oval', label: 'Oval' },
  { id: 'redondo', label: 'Arredondado' },
  { id: 'quadrado', label: 'Marcado / quadrado' },
  { id: 'coracao', label: 'Afinado' }
];

export const ESTILOS_OLHO = [
  { id: 'padrao', label: 'Expressivo' },
  { id: 'grande', label: 'Grande / estilizado' },
  { id: 'determinado', label: 'Determinado' },
  { id: 'suave', label: 'Suave' }
];

export const ACESSORIOS_DISPONIVEIS = [
  { id: 'oculos', label: 'Óculos' },
  { id: 'chapeu', label: 'Chapéu' },
  { id: 'bone', label: 'Boné' },
  { id: 'capa', label: 'Capa' },
  { id: 'mochila', label: 'Mochila' },
  { id: 'fone', label: 'Headset / Fone' },
  { id: 'cachecol', label: 'Cachecol' },
  { id: 'coroa', label: 'Coroa' },
  { id: 'mascara', label: 'Máscara' }
];

export const ACOES_ANIMACAO = [
  { id: 'parado', label: 'Parado (respiração)' },
  { id: 'andar', label: 'Andar' },
  { id: 'correr', label: 'Correr' },
  { id: 'acenar', label: 'Acenar' },
  { id: 'conversar', label: 'Conversar' },
  { id: 'apontar', label: 'Apontar' },
  { id: 'comemorar', label: 'Comemorar' },
  { id: 'sentar', label: 'Sentar' },
  { id: 'reagir', label: 'Reagir' }
];

export const EXPRESSOES_DISPONIVEIS = [
  'Feliz',
  'Sério',
  'Triste',
  'Surpreso',
  'Bravo',
  'Assustado'
];

export const PERSONAGEM_PADRAO = {
  id: '',
  name: 'Novo personagem',
  gender: 'Masculino',
  style: '2D',
  renderMode: '2d',
  face: '',
  faceShape: 'oval',
  eyeStyle: 'padrao',
  hair: 'Preto',
  hairStyle: 'curto',
  hairColor: '#17151c',
  hairDetail: '',
  skin: '#c68658',
  eyes: '#2b2b30',
  bodyType: 'Médio',
  outfit: 'Casual',
  outfitColor: '#27272a',
  pantsColor: '#18181b',
  shoeColor: '#f4f4f5',
  outfitDetail: '',
  accessories: '',
  accessoriesList: [],
  personality: '',
  expression: 'Feliz',
  accentColor: '#ffffff',
  description: '',
  image: '',
  referenceUsed: false,
  revisionInstructions: '',
  palette: [],
  versions: []
};

function hexValido(valor, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(valor || '').trim())
    ? String(valor).trim()
    : fallback;
}

export function resolverCorCabelo(personagem) {
  return hexValido(
    personagem?.hairColor,
    CORES_CABELO[personagem?.hair] || CORES_CABELO.Preto
  );
}

export function resolverCorRoupa(personagem) {
  return hexValido(
    personagem?.outfitColor,
    CORES_ROUPA[personagem?.outfit] || CORES_ROUPA.Casual
  );
}

export function montarPaleta(personagem) {
  const hairHex = resolverCorCabelo(personagem);
  const outfitHex = resolverCorRoupa(personagem);
  return [
    hexValido(personagem?.skin, '#c68658'),
    hexValido(personagem?.eyes, '#2b2b30'),
    hairHex,
    outfitHex,
    hexValido(personagem?.accentColor, '#ffffff')
  ];
}

export function normalizarPersonagem(entrada = {}) {
  const base = {
    ...PERSONAGEM_PADRAO,
    ...(entrada || {})
  };

  base.id = String(base.id || '');
  base.hairColor = resolverCorCabelo(base);
  base.outfitColor = resolverCorRoupa(base);
  base.pantsColor = hexValido(base.pantsColor, '#18181b');
  base.shoeColor = hexValido(base.shoeColor, '#f4f4f5');
  base.skin = hexValido(base.skin, '#c68658');
  base.eyes = hexValido(base.eyes, '#2b2b30');
  base.accentColor = hexValido(base.accentColor, '#ffffff');
  base.hairStyle = ESTILOS_CABELO.some(h => h.id === base.hairStyle) ? base.hairStyle : 'curto';
  base.faceShape = FORMATOS_ROSTO.some(f => f.id === base.faceShape) ? base.faceShape : 'oval';
  base.eyeStyle = ESTILOS_OLHO.some(e => e.id === base.eyeStyle) ? base.eyeStyle : 'padrao';
  base.renderMode = ['2d', '3d', 'imagem'].includes(base.renderMode)
    ? base.renderMode
    : base.image
      ? 'imagem'
      : base.style === '3D'
        ? '3d'
        : '2d';

  const idsValidos = new Set(ACESSORIOS_DISPONIVEIS.map(a => a.id));
  base.accessoriesList = Array.isArray(base.accessoriesList)
    ? base.accessoriesList.filter(id => idsValidos.has(id))
    : [];

  base.palette = Array.isArray(base.palette) && base.palette.length
    ? base.palette
    : montarPaleta(base);
  base.versions = Array.isArray(base.versions) ? base.versions : [];

  return base;
}

export function montarPromptConsistencia(personagem, instrucaoModificacao = '') {
  const p = normalizarPersonagem(personagem);
  const paleta = montarPaleta(p).join(', ');
  const acessoriosTexto = [
    ...p.accessoriesList.map(id => ACESSORIOS_DISPONIVEIS.find(a => a.id === id)?.label || id),
    p.accessories
  ].filter(Boolean).join(', ');

  const linhas = [
    `Nome: ${p.name}`,
    `Tipo: ${p.gender}`,
    `Estilo visual: ${p.style}`,
    `Porte físico: ${p.bodyType || 'Médio'}`,
    `Formato do rosto: ${FORMATOS_ROSTO.find(f => f.id === p.faceShape)?.label || 'Oval'}`,
    p.face ? `Traços faciais: ${p.face}` : '',
    `Cabelo: ${p.hair} — corte ${ESTILOS_CABELO.find(h => h.id === p.hairStyle)?.label || 'Curto'} (${p.hairColor})${p.hairDetail ? ` (${p.hairDetail})` : ''}`,
    `Cor da pele: ${p.skin}`,
    `Cor dos olhos: ${p.eyes}`,
    `Roupa: ${p.outfit} (${p.outfitColor}), calça (${p.pantsColor}), calçado (${p.shoeColor})${p.outfitDetail ? ` — ${p.outfitDetail}` : ''}`,
    acessoriosTexto ? `Acessórios: ${acessoriosTexto}` : '',
    p.personality ? `Personalidade visual: ${p.personality}` : '',
    `Expressão padrão: ${p.expression}`,
    `Paleta principal (hex): ${paleta}`,
    p.description ? `\nDescrição detalhada:\n${p.description}` : '',
    instrucaoModificacao?.trim()
      ? `\nModificação solicitada (mantendo identidade, rosto, cabelo e proporções):\n${instrucaoModificacao.trim()}`
      : '',
    '',
    'REGRAS DE CONSISTÊNCIA:',
    '- Crie um personagem original e reconhecível (evite aparência genérica).',
    '- Preserve rigorosamente rosto, cabelo, cor da pele, cor dos olhos, corpo, figurino e paleta.',
    '- Corpo inteiro, centralizado, da cabeça aos pés, sem cortes, mãos e pés visíveis.',
    `- Mantenha o estilo ${p.style} com acabamento profissional.`
  ];

  return linhas.filter(Boolean).join('\n');
}

export function criarSnapshotVersao(personagem, motivo = 'Atualização manual') {
  return {
    versaoId: `v-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    motivo,
    style: personagem.style,
    renderMode: personagem.renderMode || '2d',
    outfit: personagem.outfit,
    outfitColor: personagem.outfitColor,
    hairStyle: personagem.hairStyle,
    hairColor: personagem.hairColor,
    accessoriesList: Array.isArray(personagem.accessoriesList) ? [...personagem.accessoriesList] : [],
    expression: personagem.expression,
    description: (personagem.description || '').slice(0, 300),
    image: personagem.image || '',
    revisionInstructions: personagem.revisionInstructions || ''
  };
}

/**
 * Identifica quem fala em uma cena para que APENAS o personagem certo faça
 * sincronização labial e gesto de fala (evita todos os personagens falando juntos).
 */
export function identificarOrador(cena, personagens = []) {
  if (!cena || !Array.isArray(personagens) || !personagens.length) {
    return null;
  }

  if (cena.speakerId) {
    const porId = personagens.find(p => String(p.id) === String(cena.speakerId));
    if (porId) return String(porId.id);
  }

  const dialogo = String(cena.dialogue || '').trim();
  if (!dialogo) return null;

  const match = dialogo.match(/^([^:\n]{1,40}):\s+/);
  if (match) {
    const nomeFala = match[1].trim().toLowerCase();
    const encontrado = personagens.find(p => {
      const nomeP = String(p.name || '').trim().toLowerCase();
      return nomeP && (nomeP === nomeFala || nomeP.includes(nomeFala) || nomeFala.includes(nomeP));
    });
    if (encontrado) return String(encontrado.id);
  }

  // Fallback: se há fala sem prefixo, apenas o primeiro personagem fala
  return String(personagens[0].id);
}

/**
 * Calcula visema de sincronização labial determinístico a partir do texto e frame.
 * Funciona com precisão idêntica na prévia e na renderização MP4 quadro a quadro.
 */
export function calcularVisemaFala(texto = '', frame = 0, fps = 30, falando = false) {
  if (!falando) return 'fechada';
  const limpo = String(texto || '').replace(/^[^:\n]{1,40}:\s*/, '').toLowerCase();
  if (!limpo) {
    return Math.sin(frame * 0.65) > 0.15 ? 'aberta' : 'media';
  }

  // Avança ~11 caracteres por segundo para acompanhar ritmo natural de fala em PT-BR
  const indice = Math.floor((frame / Math.max(1, fps)) * 11) % limpo.length;
  const ch = limpo[indice] || ' ';

  if (/[ ,.;:!?]/.test(ch)) return 'fechada';
  if (/[aáãâ]/.test(ch)) return 'aberta';
  if (/[oóõôuú]/.test(ch)) return 'redonda';
  if (/[eéêií]/.test(ch)) return 'sorriso';
  if (/[mbp]/.test(ch)) return 'fechada';
  return 'media';
}
