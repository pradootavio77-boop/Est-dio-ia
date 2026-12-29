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
