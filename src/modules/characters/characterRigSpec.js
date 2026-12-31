// Ciclo 10 — Personagens Profissionais 2D e 3D
// Biblioteca de expressões faciais, poses, mapa de ossos para rigging e validação de modelos externos (GLB/glTF).

export const EXPRESSOES_FACIAIS_PRO = {
  neutra: { id: 'neutra', label: 'Neutra', sobrancelha: 0, bocaCurva: 0, aberturaOlhos: 1.0 },
  feliz: { id: 'feliz', label: 'Feliz', sobrancelha: 0.25, bocaCurva: 0.85, aberturaOlhos: 0.92 },
  triste: { id: 'triste', label: 'Triste', sobrancelha: -0.5, bocaCurva: -0.7, aberturaOlhos: 0.72 },
  surpreso: { id: 'surpreso', label: 'Surpreso', sobrancelha: 0.75, bocaCurva: -0.1, aberturaOlhos: 1.25 },
  bravo: { id: 'bravo', label: 'Bravo', sobrancelha: -0.8, bocaCurva: -0.45, aberturaOlhos: 0.82 },
  focado: { id: 'focado', label: 'Focado', sobrancelha: -0.25, bocaCurva: 0.1, aberturaOlhos: 0.88 }
};

export const BIBLIOTECA_POSES = [
  { id: 'idle', label: 'Parado (respiração)', acao: 'parado', energia: 0.2 },
  { id: 'walk', label: 'Caminhada', acao: 'andando', energia: 0.5 },
  { id: 'run', label: 'Corrida', acao: 'correndo', energia: 0.9 },
  { id: 'jump', label: 'Salto', acao: 'pulando', energia: 0.85 },
  { id: 'wave', label: 'Acenar', acao: 'acenando', energia: 0.45 },
  { id: 'talk_gesture', label: 'Conversando (gestos)', acao: 'falando', energia: 0.4 },
  { id: 'dance', label: 'Dança', acao: 'dancando', energia: 0.95 }
];

export const MAPA_OSSOS_HUMANOIDE = [
  'root', 'hips', 'spine', 'chest', 'neck', 'head',
  'leftShoulder', 'leftArm', 'leftForeArm', 'leftHand',
  'rightShoulder', 'rightArm', 'rightForeArm', 'rightHand',
  'leftUpLeg', 'leftLeg', 'leftFoot',
  'rightUpLeg', 'rightLeg', 'rightFoot'
];

export function criarFichaRiggingPersonagem(personagem = {}) {
  const motor = personagem.renderMode === 'rig_3d' ? 'rig_3d' : 'rig_2d';
  const expressao = EXPRESSOES_FACIAIS_PRO[personagem.expressao] || EXPRESSOES_FACIAIS_PRO.neutra;
  return {
    id: String(personagem.id || 'sem-id'),
    nome: String(personagem.nome || 'Personagem'),
    motor,
    esqueleto: motor === 'rig_3d' ? [...MAPA_OSSOS_HUMANOIDE] : ['root', 'head', 'torso', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'],
    expressaoInicial: expressao.id,
    posesDisponiveis: BIBLIOTECA_POSES.map(p => p.id),
    lipSyncSuportado: true,
    piscadasNaturais: true,
    consistenciaId: `char-${String(personagem.id || 'base').toLowerCase().replace(/[^a-z0-9_-]/g, '')}`
  };
}

export function validarModeloPersonagemExterno({ nomeArquivo = '', tamanhoBytes = 0, url = '' } = {}) {
  const ext = String(nomeArquivo || url || '').toLowerCase().split('?')[0].split('.').pop();
  const formatosAceitos = ['glb', 'gltf'];
  const erros = [];

  if (!formatosAceitos.includes(ext)) {
    erros.push('Formato não suportado. Use arquivos .glb ou .gltf.');
  }
  const bytes = Number(tamanhoBytes) || 0;
  const maxBytes = 50 * 1024 * 1024; // 50 MB
  if (bytes > maxBytes) {
    erros.push('Modelo excede o limite de 50 MB para web/staging.');
  }
  if (bytes < 0) {
    erros.push('Tamanho de arquivo inválido.');
  }

  return {
    valido: erros.length === 0,
    formato: formatosAceitos.includes(ext) ? ext : null,
    tamanhoBytes: Math.max(0, bytes),
    erros
  };
}
