// Equipe 8 — Efeitos Visuais e Pós-Produção
// Gradação cinematográfica CSS/Remotion e gerador determinístico de partículas (chuva, neve, faíscas, poeira).

export const PRESETS_COR = {
  pb_estudio: { nome: 'P&B Estúdio', cssFilter: 'grayscale(1) contrast(1.12) brightness(1.02)' },
  noir_dramatico: { nome: 'Noir Dramático', cssFilter: 'grayscale(1) contrast(1.32) brightness(0.92)' },
  cinema_quente: { nome: 'Cinema Quente', cssFilter: 'contrast(1.08) saturate(1.12) sepia(0.14)' },
  frio_scifi: { nome: 'Sci-Fi Frio', cssFilter: 'contrast(1.14) saturate(0.92) hue-rotate(-10deg)' },
  limpo: { nome: 'Original', cssFilter: 'none' }
};

export function obterFiltroCor(presetId = 'pb_estudio') {
  return PRESETS_COR[presetId] || PRESETS_COR.pb_estudio;
}

function hashDeterministico(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function gerarParticulasDeterministicas({
  tipo = 'poeira',
  quantidade = 18,
  frame = 0,
  fps = 30
} = {}) {
  const t = frame / Math.max(1, fps);
  const total = Math.max(1, Math.min(80, Math.round(quantidade)));
  const lista = [];
  for (let i = 0; i < total; i += 1) {
    const s1 = hashDeterministico(i * 3 + 1);
    const s2 = hashDeterministico(i * 3 + 2);
    const s3 = hashDeterministico(i * 3 + 3);
    const velY = tipo === 'chuva' ? 68 : tipo === 'neve' ? 14 : tipo === 'faiscas' ? -26 : -6;
    const x = ((s1 * 100 + Math.sin(t * (0.6 + s3) + i) * 4) + 100) % 100;
    const y = ((s2 * 100 + t * velY * (0.7 + s3 * 0.6)) % 100 + 100) % 100;
    lista.push({
      id: `${tipo}-${i}`,
      xPct: Number(x.toFixed(2)),
      yPct: Number(y.toFixed(2)),
      size: tipo === 'chuva' ? 1.5 : Number((1.4 + s3 * 2.8).toFixed(2)),
      opacity: Number((0.16 + s3 * 0.45).toFixed(2))
    });
  }
  return lista;
}
