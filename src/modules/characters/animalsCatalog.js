// Fase 4 — Catálogo de Animais (100% original / procedural; compatível com modelos CC0 GLB futuros)
// Inclui todos os animais solicitados e ações (andar, correr, comer, dormir).

export const ACOES_ANIMAL = ['andar', 'correr', 'comer', 'dormir'];

export const CATALOGO_ANIMAIS = [
  { id: 'cachorro', nome: 'Cachorro', especieCiclo: 'cao', categoria: 'domestico', emoji: '🐶', corPadrao: '#a16207', acoes: ACOES_ANIMAL, som: 'som_cachorro', modeloGlb: '/models/animals/cachorro.glb' },
  { id: 'gato', nome: 'Gato', especieCiclo: 'gato', categoria: 'domestico', emoji: '🐱', corPadrao: '#71717a', acoes: ACOES_ANIMAL, som: 'som_gato', modeloGlb: '/models/animals/gato.glb' },
  { id: 'vaca', nome: 'Vaca', especieCiclo: 'vaca', categoria: 'fazenda', emoji: '🐮', corPadrao: '#f4f4f5', acoes: ACOES_ANIMAL, som: 'som_vaca', modeloGlb: '/models/animals/vaca.glb' },
  { id: 'cavalo', nome: 'Cavalo', especieCiclo: 'cavalo', categoria: 'fazenda', emoji: '🐴', corPadrao: '#78350f', acoes: ACOES_ANIMAL, som: 'som_cavalo', modeloGlb: '/models/animals/cavalo.glb' },
  { id: 'porco', nome: 'Porco', especieCiclo: 'porco', categoria: 'fazenda', emoji: '🐷', corPadrao: '#f9a8d4', acoes: ACOES_ANIMAL, som: 'som_porco', modeloGlb: '/models/animals/porco.glb' },
  { id: 'galinha', nome: 'Galinha', especieCiclo: 'passaro', categoria: 'fazenda', emoji: '🐔', corPadrao: '#fef3c7', acoes: ACOES_ANIMAL, som: 'som_galinha', modeloGlb: '/models/animals/galinha.glb' },
  { id: 'passaro', nome: 'Pássaro', especieCiclo: 'passaro', categoria: 'silvestre', emoji: '🐦', corPadrao: '#38bdf8', acoes: ACOES_ANIMAL, som: 'som_passaro', modeloGlb: '/models/animals/passaro.glb' },
  { id: 'peixe', nome: 'Peixe', especieCiclo: 'peixe', categoria: 'aquatico', emoji: '🐟', corPadrao: '#0ea5e9', acoes: ACOES_ANIMAL, som: 'som_agua', modeloGlb: '/models/animals/peixe.glb' },
  { id: 'cobra', nome: 'Cobra', especieCiclo: 'cobra', categoria: 'silvestre', emoji: '🐍', corPadrao: '#22c55e', acoes: ACOES_ANIMAL, som: 'som_floresta', modeloGlb: '/models/animals/cobra.glb' },
  { id: 'leao', nome: 'Leão', especieCiclo: 'leao', categoria: 'silvestre', emoji: '🦁', corPadrao: '#d97706', acoes: ACOES_ANIMAL, som: 'som_leao', modeloGlb: '/models/animals/leao.glb' },
  { id: 'macaco', nome: 'Macaco', especieCiclo: 'macaco', categoria: 'silvestre', emoji: '🐵', corPadrao: '#92400e', acoes: ACOES_ANIMAL, som: 'som_macaco', modeloGlb: '/models/animals/macaco.glb' }
];

export function buscarAnimais(query = '', categoria = '') {
  const q = String(query || '').toLowerCase().trim();
  const cat = String(categoria || '').toLowerCase().trim();
  return CATALOGO_ANIMAIS.filter(a => {
    if (cat && a.categoria !== cat) return false;
    if (q && !`${a.nome} ${a.id} ${a.categoria}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function obterAnimalPorId(id = '') {
  return CATALOGO_ANIMAIS.find(a => a.id === String(id || '').toLowerCase()) || null;
}

export function calcularPoseAcaoAnimal(acao = 'andar', frame = 0, fps = 30) {
  const t = frame / Math.max(1, fps);
  const a = String(acao || 'andar').toLowerCase();
  if (a === 'dormir') {
    return { acao: 'dormir', velocidade: 0, escalaY: 0.86, offsetY: 14, inclinacaoDeg: -4, respiracao: Number((Math.sin(t * 2.1) * 0.03).toFixed(4)) };
  }
  if (a === 'comer') {
    return { acao: 'comer', velocidade: 0.1, escalaY: 0.96, offsetY: 4, inclinacaoDeg: Number((12 + Math.sin(t * 6) * 5).toFixed(2)), respiracao: 0 };
  }
  if (a === 'correr') {
    return { acao: 'correr', velocidade: 2.2, escalaY: 1.0, offsetY: Number((-Math.abs(Math.sin(t * 10)) * 10).toFixed(2)), inclinacaoDeg: Number((Math.sin(t * 10) * 4).toFixed(2)), respiracao: 0 };
  }
  return { acao: 'andar', velocidade: 1.0, escalaY: 1.0, offsetY: Number((-Math.abs(Math.sin(t * 5)) * 4).toFixed(2)), inclinacaoDeg: Number((Math.sin(t * 5) * 1.8).toFixed(2)), respiracao: 0 };
}

export const CRIATURAS_FANTASTICAS_ANIMAIS = [
  { id: 'fenix', nome: 'Fênix', especieCiclo: 'passaro', categoria: 'fantastico', emoji: '🔥', corPadrao: '#f97316', acoes: ACOES_ANIMAL, modeloGlb: '/models/creatures/fenix.glb' },
  { id: 'pegaso', nome: 'Pégaso', especieCiclo: 'cavalo', categoria: 'fantastico', emoji: '🦄', corPadrao: '#e0f2fe', acoes: ACOES_ANIMAL, modeloGlb: '/models/creatures/pegaso.glb' },
  { id: 'grifo', nome: 'Grifo', especieCiclo: 'leao', categoria: 'fantastico', emoji: '🦅', corPadrao: '#eab308', acoes: ACOES_ANIMAL, modeloGlb: '/models/creatures/grifo.glb' },
  { id: 'dragao_comp', nome: 'Dragão Companheiro', especieCiclo: 'cao', categoria: 'fantastico', emoji: '🐉', corPadrao: '#16a34a', acoes: ACOES_ANIMAL, modeloGlb: '/models/creatures/dragao_comp.glb' }
];
