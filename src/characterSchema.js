// Ficha persistente de identidade visual dos personagens do Estúdio IA.
// Reutilizável no Criador, na Biblioteca, no Vídeo e nos futuros 12 agentes.

export const CORES_CABELO = {
  Preto: '#17151c',
  Castanho: '#59351f',
  Loiro: '#e5bd55',
  Ruivo: '#b84e27',
  Colorido: '#9b55df'
};

export const CORES_ROUPA = {
  Casual: '#3985db',
  Social: '#263b70',
  Esportivo: '#22a06b',
  Fantasia: '#9149d8',
  Futurista: '#16a6b5'
};

export const PERSONAGEM_PADRAO = {
  id: '',
  name: 'Meu personagem',
  gender: 'Masculino',
  style: '3D',
  face: '',
  hair: 'Castanho',
  hairDetail: '',
  skin: '#c68658',
  eyes: '#3985db',
  bodyType: 'Médio',
  outfit: 'Casual',
  outfitDetail: '',
  accessories: '',
  personality: '',
  expression: 'Feliz',
  accentColor: '#7357ed',
  description: '',
  image: '',
  referenceUsed: false,
  revisionInstructions: '',
  palette: [],
  versions: []
};

export function montarPaleta(personagem) {
  const hairHex = CORES_CABELO[personagem.hair] || CORES_CABELO.Castanho;
  const outfitHex = CORES_ROUPA[personagem.outfit] || CORES_ROUPA.Casual;
  return [
    personagem.skin || '#c68658',
    personagem.eyes || '#3985db',
    hairHex,
    outfitHex,
    personagem.accentColor || '#7357ed'
  ];
}

export function normalizarPersonagem(entrada = {}) {
  const base = {
    ...PERSONAGEM_PADRAO,
    ...(entrada || {})
  };

  base.id = String(base.id || '');
  base.palette = Array.isArray(base.palette) && base.palette.length
    ? base.palette
    : montarPaleta(base);
  base.versions = Array.isArray(base.versions) ? base.versions : [];

  return base;
}

export function montarPromptConsistencia(personagem, instrucaoModificacao = '') {
  const p = normalizarPersonagem(personagem);
  const paleta = montarPaleta(p).join(', ');

  const linhas = [
    `Nome: ${p.name}`,
    `Tipo: ${p.gender}`,
    `Estilo visual: ${p.style}`,
    `Porte físico: ${p.bodyType || 'Médio'}`,
    p.face ? `Rosto: ${p.face}` : '',
    `Cabelo: ${p.hair}${p.hairDetail ? ` (${p.hairDetail})` : ''}`,
    `Cor da pele: ${p.skin}`,
    `Cor dos olhos: ${p.eyes}`,
    `Roupa: ${p.outfit}${p.outfitDetail ? ` — ${p.outfitDetail}` : ''}`,
    p.accessories ? `Acessórios: ${p.accessories}` : '',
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
    outfit: personagem.outfit,
    expression: personagem.expression,
    description: (personagem.description || '').slice(0, 300),
    image: personagem.image || '',
    revisionInstructions: personagem.revisionInstructions || ''
  };
}
