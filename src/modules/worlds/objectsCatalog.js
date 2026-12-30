// Fase 6 — Catálogo Completo de Objetos e Veículos (100% original / procedural)
// Itens: móveis, comidas, ferramentas, celular, TV, dinheiro, livros, brinquedos,
// portas que abrem, carros, motos, ônibus, caminhão, trator, bicicleta, barco e avião.

export const CATALOGO_OBJETOS = [
  // Mobília e casa
  { id: 'moveis', nome: 'Móveis (mesa/cadeira/sofá)', categoria: 'casa', emoji: '🛋️', interativo: false, animavel: false },
  { id: 'porta_abre', nome: 'Porta (que abre)', categoria: 'casa', emoji: '🚪', interativo: true, animavel: true, estados: ['fechada', 'abrindo', 'aberta'] },
  { id: 'tv', nome: 'TV', categoria: 'casa', emoji: '📺', interativo: true, animavel: true, estados: ['desligada', 'ligada'] },
  // Dia a dia
  { id: 'comidas', nome: 'Comidas', categoria: 'cotidiano', emoji: '🍎', interativo: true, animavel: false },
  { id: 'ferramentas', nome: 'Ferramentas', categoria: 'trabalho', emoji: '🛠️', interativo: true, animavel: false },
  { id: 'celular', nome: 'Celular', categoria: 'cotidiano', emoji: '📱', interativo: true, animavel: true, estados: ['guardado', 'tocando', 'em_uso'] },
  { id: 'dinheiro', nome: 'Dinheiro', categoria: 'cotidiano', emoji: '💵', interativo: true, animavel: false },
  { id: 'livros', nome: 'Livros', categoria: 'escola', emoji: '📚', interativo: true, animavel: false },
  { id: 'brinquedos', nome: 'Brinquedos', categoria: 'infantil', emoji: '🧸', interativo: true, animavel: false },
  // Veículos (compatíveis com calcularMovimentoVeiculo)
  { id: 'carro', nome: 'Carro', categoria: 'veiculo', emoji: '🚗', interativo: true, animavel: true, tipoVeiculo: 'carro' },
  { id: 'moto', nome: 'Moto', categoria: 'veiculo', emoji: '🏍️', interativo: true, animavel: true, tipoVeiculo: 'moto' },
  { id: 'onibus', nome: 'Ônibus', categoria: 'veiculo', emoji: '🚌', interativo: true, animavel: true, tipoVeiculo: 'onibus' },
  { id: 'caminhao', nome: 'Caminhão', categoria: 'veiculo', emoji: '🚚', interativo: true, animavel: true, tipoVeiculo: 'caminhao' },
  { id: 'trator', nome: 'Trator', categoria: 'veiculo', emoji: '🚜', interativo: true, animavel: true, tipoVeiculo: 'trator' },
  { id: 'bicicleta', nome: 'Bicicleta', categoria: 'veiculo', emoji: '🚲', interativo: true, animavel: true, tipoVeiculo: 'bicicleta' },
  { id: 'barco', nome: 'Barco', categoria: 'veiculo', emoji: '⛵', interativo: true, animavel: true, tipoVeiculo: 'barco' },
  { id: 'aviao', nome: 'Avião', categoria: 'veiculo', emoji: '✈️', interativo: true, animavel: true, tipoVeiculo: 'aviao' }
];

export function buscarObjetosCatalogo(query = '', categoria = '') {
  const q = String(query || '').toLowerCase().trim();
  const cat = String(categoria || '').toLowerCase().trim();
  return CATALOGO_OBJETOS.filter(item => {
    if (cat && item.categoria !== cat) return false;
    if (q && !`${item.nome} ${item.id} ${item.categoria}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function obterObjetoPorId(id = '') {
  return CATALOGO_OBJETOS.find(o => o.id === String(id || '').toLowerCase()) || null;
}

/**
 * Calcula abertura de porta determinística (0 = fechada, 1 = aberta).
 */
export function calcularEstadoPorta(progresso = 0, modo = 'abrindo') {
  const t = Math.max(0, Math.min(1, Number(progresso) || 0));
  if (modo === 'aberta') return { abertura: 1, anguloDeg: -78 };
  if (modo === 'fechada') return { abertura: 0, anguloDeg: 0 };
  const suave = t * t * (3 - 2 * t);
  return { abertura: Number(suave.toFixed(3)), anguloDeg: Number((-78 * suave).toFixed(2)) };
}
