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

export const PRESETS_LUT_FFMPEG = {
  pb_estudio: 'hue=s=0,eq=contrast=1.12:brightness=0.02',
  noir_dramatico: 'hue=s=0,eq=contrast=1.32:brightness=-0.08',
  cinema_quente: 'eq=contrast=1.08:saturation=1.12,colorbalance=rs=0.08:bs=-0.06',
  frio_scifi: 'eq=contrast=1.14:saturation=0.92,colorbalance=rs=-0.06:bs=0.10',
  limpo: ''
};

export function montarFiltroChromaKeyFFmpeg({
  corHex = '#00ff00',
  similaridade = 0.28,
  blend = 0.08
} = {}) {
  const limpo = String(corHex || '#00ff00').replace('#', '').trim();
  const hexSeguro = /^[0-9a-fA-F]{6}$/.test(limpo) ? limpo.toLowerCase() : '00ff00';
  const sim = Math.max(0.01, Math.min(1, Number(similaridade) || 0.28));
  const bld = Math.max(0, Math.min(1, Number(blend) || 0.08));
  return `colorkey=0x${hexSeguro}:${sim.toFixed(2)}:${bld.toFixed(2)}`;
}

export function montarCadeiaVfxFFmpeg({
  presetId = 'limpo',
  chromaKey = null,
  desfoque = 0,
  estabilizar = false,
  vinheta = false
} = {}) {
  const filtros = [];
  if (chromaKey && typeof chromaKey === 'object') {
    filtros.push(montarFiltroChromaKeyFFmpeg(chromaKey));
  }
  const lut = PRESETS_LUT_FFMPEG[presetId] || '';
  if (lut) filtros.push(lut);
  const sigma = Math.max(0, Math.min(20, Number(desfoque) || 0));
  if (sigma > 0) filtros.push(`gblur=sigma=${sigma.toFixed(1)}`);
  if (estabilizar) filtros.push('deshake');
  if (vinheta) filtros.push('vignette=PI/4');
  return filtros.join(',');
}

// Fase 5 — Catálogo completo de efeitos feitos por código (100% original / determinístico)
export const EFEITOS_CODIGO = [
  { id: 'nenhum', label: 'Sem efeito', categoria: 'base', simbolo: '' },
  { id: 'fogo', label: 'Fogo', categoria: 'elemento', simbolo: '🔥' },
  { id: 'fumaca', label: 'Fumaça', categoria: 'elemento', simbolo: '💨' },
  { id: 'fumaca_colorida', label: 'Fumaça colorida', categoria: 'elemento', simbolo: '🟣' },
  { id: 'chuva', label: 'Chuva', categoria: 'clima', simbolo: '🌧️' },
  { id: 'neve', label: 'Neve', categoria: 'clima', simbolo: '❄️' },
  { id: 'vento', label: 'Vento', categoria: 'clima', simbolo: '🌬️' },
  { id: 'raios', label: 'Raios', categoria: 'clima', simbolo: '⚡' },
  { id: 'agua', label: 'Água / Respingos', categoria: 'elemento', simbolo: '💧' },
  { id: 'faiscas', label: 'Faíscas', categoria: 'elemento', simbolo: '✨' },
  { id: 'explosao', label: 'Explosão', categoria: 'acao', simbolo: '💥' },
  { id: 'poeira', label: 'Poeira', categoria: 'ambiente', simbolo: '🌫️' },
  { id: 'folhas', label: 'Folhas caindo', categoria: 'natureza', simbolo: '🍃' },
  { id: 'estrelas', label: 'Estrelas', categoria: 'fantasia', simbolo: '⭐' },
  { id: 'confete', label: 'Confete', categoria: 'festa', simbolo: '🎉' },
  { id: 'balao_fala', label: 'Balão de fala', categoria: 'historia', simbolo: '💬' },
  { id: 'brilho', label: 'Brilho', categoria: 'fantasia', simbolo: '🌟' },
  { id: 'magia', label: 'Magia', categoria: 'fantasia', simbolo: '🪄' },
  { id: 'terremoto', label: 'Terremoto', categoria: 'clima', simbolo: '🌋' },
  { id: 'inundacao', label: 'Inundação', categoria: 'clima', simbolo: '🌊' },
  { id: 'tornado', label: 'Tornado', categoria: 'clima', simbolo: '🌪️' },
  { id: 'arco_iris', label: 'Arco-íris', categoria: 'natureza', simbolo: '🌈' },
  { id: 'coracoes', label: 'Corações', categoria: 'emocao', simbolo: '❤️' },
  { id: 'lagrimas', label: 'Lágrimas', categoria: 'emocao', simbolo: '😢' },
  { id: 'suor', label: 'Suor', categoria: 'emocao', simbolo: '💦' },
  { id: 'linhas_velocidade', label: 'Linhas de velocidade', categoria: 'acao', simbolo: '⏩' },
  { id: 'onomatopeias', label: 'Onomatopeias (POW/BUM!)', categoria: 'historia', simbolo: '💬' }
];
