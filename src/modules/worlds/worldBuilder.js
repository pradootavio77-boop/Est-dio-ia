// Equipe 3 — Cenários e Mundos
// Construtor determinístico de cenários, atmosfera, clima e iluminação a partir de descrições em PT-BR.

const CLIMAS = [
  { id: 'chuva', regex: /chuva|tempestade|chovendo|molhad/i, particulas: 'chuva', fogDensidade: 0.055, keyIntensity: 1.6 },
  { id: 'neve', regex: /neve|inverno|gelo|nevando/i, particulas: 'neve', fogDensidade: 0.048, keyIntensity: 2.1 },
  { id: 'noite', regex: /noite|lua|escuro|madrugada|estrelas/i, particulas: 'poeira', fogDensidade: 0.04, keyIntensity: 1.45 },
  { id: 'futurista', regex: /futur|portal|espaco|espaço|foguete|nave|cyber/i, particulas: 'faiscas', fogDensidade: 0.032, keyIntensity: 2.25 }
];

const BIOMAS = [
  { id: 'cidade', regex: /cidade|rua|predio|prédio|urbano|estúdio|estudio/i, props: ['predio', 'lampada'], bg: '#101218' },
  { id: 'floresta', regex: /floresta|mata|arvore|árvore|parque|bosque/i, props: ['montanhas', 'arvore'], bg: '#0c1412' },
  { id: 'espaco', regex: /espaco|espaço|foguete|lua|planeta|portal/i, props: ['portal', 'foguete', 'lua'], bg: '#090a12' },
  { id: 'escritorio', regex: /escritorio|escritório|mesa|computador|aula|sala/i, props: ['mesa', 'computador', 'livro'], bg: '#121318' }
];

export function construirCenarioPorDescricao(descricao = '') {
  const texto = String(descricao || '');
  const bioma = BIOMAS.find(b => b.regex.test(texto)) || { id: 'estudio', props: ['predio', 'lua'], bg: '#0c0c10' };
  const clima = CLIMAS.find(c => c.regex.test(texto)) || { id: 'limpo', particulas: 'poeira', fogDensidade: 0.025, keyIntensity: 1.95 };

  return {
    bioma: bioma.id,
    clima: clima.id,
    background: bioma.bg,
    props: [...bioma.props],
    efeitoParticulas: clima.particulas,
    iluminacao: {
      hemisphere: 0.75,
      key: clima.keyIntensity,
      rim: 1.65,
      fogDensidade: clima.fogDensidade
    }
  };
}
