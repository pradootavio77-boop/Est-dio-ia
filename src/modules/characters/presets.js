// Equipe 1 — Personagens e Modelagem
// Presets 2D/3D e especificações de materiais PBR consistentes entre cenas.

export const MATERIAIS_PBR_PRESETS = {
  pele: { roughness: 0.56, metalness: 0.04, envMapIntensity: 0.6 },
  cabelo: { roughness: 0.72, metalness: 0.06, envMapIntensity: 0.4 },
  tecido: { roughness: 0.62, metalness: 0.05, envMapIntensity: 0.35 },
  couro: { roughness: 0.38, metalness: 0.14, envMapIntensity: 0.7 },
  metal: { roughness: 0.22, metalness: 0.85, envMapIntensity: 1.0 }
};

export const PERSONAGENS_PRESETS = [
  {
    id: 'preset-narrador-studio',
    name: 'Narrador Studio',
    gender: 'Neutro',
    bodyType: 'Padrão',
    skin: '#d9a484',
    hairColor: '#1f1b18',
    hairStyle: 'curto',
    faceShape: 'oval',
    eyeStyle: 'padrao',
    eyes: '#2b1e16',
    outfitColor: '#f4f4f5',
    pantsColor: '#18181b',
    shoeColor: '#09090b',
    accentColor: '#71717a',
    accessoriesList: ['microfone'],
    characterRenderMode: 'rig_2d',
    perfil: 'apresentador'
  },
  {
    id: 'preset-exploradora-3d',
    name: 'Exploradora',
    gender: 'Feminino',
    bodyType: 'Esbelto',
    skin: '#c68b67',
    hairColor: '#2b1a12',
    hairStyle: 'rabo_cavalo',
    faceShape: 'coracao',
    eyeStyle: 'grande',
    eyes: '#1e1b18',
    outfitColor: '#e4e4e7',
    pantsColor: '#27272a',
    shoeColor: '#09090b',
    accentColor: '#a1a1aa',
    accessoriesList: ['mochila', 'fone'],
    characterRenderMode: 'rig_3d',
    perfil: 'protagonista'
  },
  {
    id: 'preset-cientista',
    name: 'Cientista',
    gender: 'Masculino',
    bodyType: 'Padrão',
    skin: '#e0b89c',
    hairColor: '#3b332e',
    hairStyle: 'cacheado',
    faceShape: 'quadrado',
    eyeStyle: 'padrao',
    eyes: '#1f2937',
    outfitColor: '#fafafa',
    pantsColor: '#111827',
    shoeColor: '#09090b',
    accentColor: '#52525b',
    accessoriesList: ['oculos', 'cachecol'],
    characterRenderMode: 'rig_2d',
    perfil: 'educativo'
  }
];

export function criarPersonagemDePreset(presetId, overrides = {}) {
  const base = PERSONAGENS_PRESETS.find(p => p.id === presetId) || PERSONAGENS_PRESETS[0];
  return {
    ...base,
    ...overrides,
    id: overrides.id || `${base.id}-${Date.now()}`,
    accessoriesList: Array.isArray(overrides.accessoriesList)
      ? [...overrides.accessoriesList]
      : [...base.accessoriesList],
    consistenciaHash: [
      overrides.skin || base.skin,
      overrides.hairColor || base.hairColor,
      overrides.hairStyle || base.hairStyle,
      overrides.outfitColor || base.outfitColor
    ].join('|')
  };
}

export function obterMaterialPBR(tipo = 'tecido') {
  return MATERIAIS_PBR_PRESETS[tipo] || MATERIAIS_PBR_PRESETS.tecido;
}

// Fase 4 — Catálogo expandido de personagens originais (idades, profissões e fantasia)
export const PRESETS_FAIXA_ETARIA = [
  { id: 'preset-bebe', name: 'Bebê', faixaEtaria: 'bebe', gender: 'Neutro', bodyType: 'Pequeno', skin: '#f1c9a8', hairColor: '#5c3c24', hairStyle: 'curto', outfitColor: '#fef08a', pantsColor: '#e5e7eb', characterRenderMode: 'rig_2d', modeloGlb: '/models/characters/bebe.glb' },
  { id: 'preset-crianca', name: 'Criança', faixaEtaria: 'crianca', gender: 'Neutro', bodyType: 'Pequeno', skin: '#d9a484', hairColor: '#2b1a12', hairStyle: 'cacheado', outfitColor: '#38bdf8', pantsColor: '#1e3a8a', characterRenderMode: 'rig_2d', modeloGlb: '/models/characters/crianca.glb' },
  { id: 'preset-adolescente', name: 'Adolescente', faixaEtaria: 'adolescente', gender: 'Neutro', bodyType: 'Esbelto', skin: '#b97b56', hairColor: '#1c1917', hairStyle: 'medio', outfitColor: '#a855f7', pantsColor: '#18181b', characterRenderMode: 'rig_2d', modeloGlb: '/models/characters/adolescente.glb' },
  { id: 'preset-homem', name: 'Homem Adulto', faixaEtaria: 'adulto', gender: 'Masculino', bodyType: 'Padrão', skin: '#c68b67', hairColor: '#1f1b18', hairStyle: 'curto', outfitColor: '#2563eb', pantsColor: '#1f2937', characterRenderMode: 'rig_3d', modeloGlb: '/models/characters/homem.glb' },
  { id: 'preset-mulher', name: 'Mulher Adulta', faixaEtaria: 'adulto', gender: 'Feminino', bodyType: 'Esbelto', skin: '#8d5524', hairColor: '#18181b', hairStyle: 'longo', outfitColor: '#ec4899', pantsColor: '#1f2937', characterRenderMode: 'rig_3d', modeloGlb: '/models/characters/mulher.glb' },
  { id: 'preset-idoso', name: 'Idoso', faixaEtaria: 'idoso', gender: 'Masculino', bodyType: 'Padrão', skin: '#e6bfa0', hairColor: '#d4d4d8', hairStyle: 'curto', outfitColor: '#6b7280', pantsColor: '#374151', characterRenderMode: 'rig_3d', modeloGlb: '/models/characters/idoso.glb' }
];

export const PRESETS_PROFISSOES = [
  { id: 'prof-medico', name: 'Médico(a)', categoria: 'profissao', outfitColor: '#f8fafc', pantsColor: '#0284c7', accessoriesList: ['estetoscopio'], modeloGlb: '/models/characters/medico.glb' },
  { id: 'prof-professor', name: 'Professor(a)', categoria: 'profissao', outfitColor: '#fef3c7', pantsColor: '#334155', accessoriesList: ['oculos', 'livro'], modeloGlb: '/models/characters/professor.glb' },
  { id: 'prof-policial', name: 'Policial', categoria: 'profissao', outfitColor: '#1e3a8a', pantsColor: '#0f172a', accessoriesList: ['quepe', 'distintivo'], modeloGlb: '/models/characters/policial.glb' },
  { id: 'prof-bombeiro', name: 'Bombeiro(a)', categoria: 'profissao', outfitColor: '#dc2626', pantsColor: '#1c1917', accessoriesList: ['capacete'], modeloGlb: '/models/characters/bombeiro.glb' },
  { id: 'prof-fazendeiro', name: 'Fazendeiro(a)', categoria: 'profissao', outfitColor: '#ca8a04', pantsColor: '#1e40af', accessoriesList: ['chapeu_palha'], modeloGlb: '/models/characters/fazendeiro.glb' },
  { id: 'prof-cozinheiro', name: 'Cozinheiro(a)', categoria: 'profissao', outfitColor: '#ffffff', pantsColor: '#18181b', accessoriesList: ['chapeu_chef'], modeloGlb: '/models/characters/cozinheiro.glb' }
];

export const PRESETS_FANTASIA = [
  { id: 'fant-rei', name: 'Rei / Rainha', categoria: 'fantasia', outfitColor: '#7e22ce', pantsColor: '#facc15', accessoriesList: ['coroa', 'capa'], modeloGlb: '/models/characters/rei.glb' },
  { id: 'fant-heroi', name: 'Herói', categoria: 'fantasia', outfitColor: '#ef4444', pantsColor: '#2563eb', accessoriesList: ['capa', 'mascara'], modeloGlb: '/models/characters/heroi.glb' },
  { id: 'fant-pirata', name: 'Pirata', categoria: 'fantasia', outfitColor: '#27272a', pantsColor: '#7c2d12', accessoriesList: ['tapa_olho', 'chapeu_pirata'], modeloGlb: '/models/characters/pirata.glb' },
  { id: 'fant-robo', name: 'Robô', categoria: 'fantasia', outfitColor: '#94a3b8', pantsColor: '#475569', accessoriesList: ['antena', 'visor'], modeloGlb: '/models/characters/robo.glb' },
  { id: 'fant-monstro', name: 'Monstro Amigável', categoria: 'fantasia', outfitColor: '#16a34a', pantsColor: '#14532d', accessoriesList: ['chifres'], modeloGlb: '/models/characters/monstro.glb' }
];

export const TONS_DE_PELE_DISPONIVEIS = ['#f9e4d4', '#f1c9a8', '#e0b89c', '#d9a484', '#c68b67', '#a66d4f', '#8d5524', '#5c3822'];
export const TIPOS_DE_CORPO_DISPONIVEIS = ['Pequeno', 'Esbelto', 'Padrão', 'Atletico', 'Forte'];

export const PRESETS_CRIATURAS = [
  { id: 'criat-dragao', name: 'Dragão Amigável', categoria: 'criatura', especie: 'dragao', skin: '#dc2626', outfitColor: '#991b1b', pantsColor: '#7f1d1d', accessoriesList: ['asas', 'chifres'], modeloGlb: '/models/creatures/dragao.glb' },
  { id: 'criat-fada', name: 'Fada da Floresta', categoria: 'criatura', especie: 'fada', skin: '#f9e4d4', outfitColor: '#34d399', pantsColor: '#059669', accessoriesList: ['asas_fada', 'varinha'], modeloGlb: '/models/creatures/fada.glb' },
  { id: 'criat-elfo', name: 'Elfo Guardião', categoria: 'criatura', especie: 'elfo', skin: '#f1c9a8', outfitColor: '#15803d', pantsColor: '#14532d', accessoriesList: ['arco', 'capa'], modeloGlb: '/models/creatures/elfo.glb' },
  { id: 'criat-alien', name: 'Alienígena Curioso', categoria: 'criatura', especie: 'alien', skin: '#38bdf8', outfitColor: '#0f172a', pantsColor: '#1e293b', accessoriesList: ['antenas', 'visor'], modeloGlb: '/models/creatures/alien.glb' },
  { id: 'criat-sereia', name: 'Sereia / Tritão', categoria: 'criatura', especie: 'sereia', skin: '#d9a484', outfitColor: '#06b6d4', pantsColor: '#0e7490', accessoriesList: ['cauda_peixe'], modeloGlb: '/models/creatures/sereia.glb' },
  { id: 'criat-unicornio', name: 'Unicórnio Mágico', categoria: 'criatura', especie: 'unicornio', skin: '#f8fafc', outfitColor: '#e879f9', pantsColor: '#c084fc', accessoriesList: ['chifre_magico'], modeloGlb: '/models/creatures/unicornio.glb' }
];

export function listarCatalogoPersonagensUnificado() {
  return [
    ...PERSONAGENS_PRESETS.map(item => ({ ...item, categoria: item.categoria || 'studio' })),
    ...PRESETS_FAIXA_ETARIA.map(item => ({ ...item, categoria: item.categoria || 'idade' })),
    ...PRESETS_PROFISSOES,
    ...PRESETS_FANTASIA,
    ...PRESETS_CRIATURAS
  ];
}

export function buscarPersonagensCatalogo({ query = '', categoria = '' } = {}) {
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const q = norm(query);
  const cat = norm(categoria);
  return listarCatalogoPersonagensUnificado().filter(item => {
    if (cat && norm(item.categoria) !== cat) return false;
    if (q && !norm(`${item.name} ${item.categoria} ${item.faixaEtaria || ''} ${item.especie || ''}`).includes(q)) return false;
    return true;
  });
}

export function calcularHashIdentidadeVisual(personagem = {}) {
  return [
    personagem.skin || '',
    personagem.hairColor || '',
    personagem.hairStyle || '',
    personagem.outfitColor || '',
    personagem.pantsColor || '',
    personagem.eyes || '',
    personagem.bodyType || ''
  ].join('|');
}

export function verificarConsistenciaIdentidade(base = {}, cenaPersonagem = {}) {
  const divergencias = [];
  const campos = [
    ['skin', 'tom de pele'],
    ['hairColor', 'cor do cabelo'],
    ['hairStyle', 'estilo do cabelo'],
    ['outfitColor', 'cor da roupa'],
    ['eyes', 'cor dos olhos'],
    ['bodyType', 'tipo de corpo']
  ];
  for (const [campo, label] of campos) {
    if (base[campo] && cenaPersonagem[campo] && String(base[campo]).toLowerCase() !== String(cenaPersonagem[campo]).toLowerCase()) {
      divergencias.push({ campo, label, esperado: base[campo], encontrado: cenaPersonagem[campo] });
    }
  }
  return {
    consistente: divergencias.length === 0,
    hashBase: calcularHashIdentidadeVisual(base),
    hashCena: calcularHashIdentidadeVisual(cenaPersonagem),
    divergencias
  };
}
