// Fase 8 — Catálogo de Vozes PT-BR, Efeitos Sonoros e Músicas por Emoção (Sem Direitos Autorais)
// Origem: definições procedurais / Web Audio API / Web Speech API nativas do projeto (R$ 0).

export const VOZES_PTBR_PADRAO = [
  { id: 'pt-br-narrador', label: 'Narrador (PT-BR masculino grave)', lang: 'pt-BR', pitch: 0.9, rate: 0.98, genero: 'M' },
  { id: 'pt-br-narradora', label: 'Narradora (PT-BR feminina clara)', lang: 'pt-BR', pitch: 1.08, rate: 1.0, genero: 'F' },
  { id: 'pt-br-crianca', label: 'Criança (PT-BR aguda e alegre)', lang: 'pt-BR', pitch: 1.38, rate: 1.06, genero: 'N' },
  { id: 'pt-br-idoso', label: 'Idoso (PT-BR calma e pausada)', lang: 'pt-BR', pitch: 0.82, rate: 0.86, genero: 'M' },
  { id: 'pt-br-heroico', label: 'Heroico / Épico (PT-BR firme)', lang: 'pt-BR', pitch: 0.88, rate: 1.02, genero: 'M' }
];

export const EFEITOS_SONOROS_PROCEDURAIS = [
  { id: 'passos', label: 'Passos', categoria: 'acao', freqBase: 140, duracaoSeg: 0.14, origem: 'procedural_web_audio' },
  { id: 'porta', label: 'Porta abrindo/fechando', categoria: 'casa', freqBase: 220, duracaoSeg: 0.45, origem: 'procedural_web_audio' },
  { id: 'chuva', label: 'Chuva contínua', categoria: 'clima', freqBase: 900, duracaoSeg: 2.0, origem: 'procedural_web_audio' },
  { id: 'fogo', label: 'Fogo crepitando', categoria: 'elemento', freqBase: 320, duracaoSeg: 1.5, origem: 'procedural_web_audio' },
  { id: 'animais', label: 'Animais (genérico)', categoria: 'animal', freqBase: 480, duracaoSeg: 0.6, origem: 'procedural_web_audio' },
  { id: 'carros', label: 'Carros / Motor', categoria: 'veiculo', freqBase: 95, duracaoSeg: 1.2, origem: 'procedural_web_audio' },
  { id: 'trovao', label: 'Trovão / Raio', categoria: 'clima', freqBase: 55, duracaoSeg: 1.8, origem: 'procedural_web_audio' },
  { id: 'aplausos', label: 'Bater palma / Aplausos', categoria: 'acao', freqBase: 1100, duracaoSeg: 0.8, origem: 'procedural_web_audio' }
];

export const MUSICAS_POR_EMOCAO = [
  { id: 'alegre', label: 'Alegre / Brincadeira', bpm: 122, escala: 'C maior', volumePadrao: 0.22, origem: 'procedural_royalty_free' },
  { id: 'calmo', label: 'Calmo / Família', bpm: 78, escala: 'F maior', volumePadrao: 0.18, origem: 'procedural_royalty_free' },
  { id: 'suspense', label: 'Suspense / Terror leve', bpm: 92, escala: 'D menor', volumePadrao: 0.25, origem: 'procedural_royalty_free' },
  { id: 'epico', label: 'Aventura / Épico', bpm: 116, escala: 'A menor', volumePadrao: 0.28, origem: 'procedural_royalty_free' },
  { id: 'triste', label: 'Triste / Lição de moral', bpm: 68, escala: 'E menor', volumePadrao: 0.16, origem: 'procedural_royalty_free' },
  { id: 'comedia', label: 'Comédia / Leve', bpm: 128, escala: 'G maior', volumePadrao: 0.24, origem: 'procedural_royalty_free' }
];

export function normalizarVolumesAudio({ voz = 1, sfx = 0.7, musica = 0.22 } = {}) {
  const clamp = v => Number(Math.max(0, Math.min(1, Number(v) || 0)).toFixed(2));
  return {
    voz: clamp(voz),
    sfx: clamp(sfx),
    musica: clamp(musica)
  };
}

// Etapa 7 — Dublagem multilíngue, controle por cena e curva labial determinística
export const IDIOMAS_DUBLAGEM = [
  { code: 'pt-BR', label: 'Português (Brasil)' },
  { code: 'en-US', label: 'Inglês (EUA)' },
  { code: 'es-ES', label: 'Espanhol' },
  { code: 'fr-FR', label: 'Francês' },
  { code: 'it-IT', label: 'Italiano' },
  { code: 'de-DE', label: 'Alemão' }
];

export function ajustarConfigAudioCena({
  voiceId = 'pt-br-narrador',
  idioma = 'pt-BR',
  velocidade = 1.0,
  volumeVoz = 1.0,
  volumeMusica = 0.22,
  sfxId = ''
} = {}) {
  const clamp = (v, min, max) => Number(Math.max(min, Math.min(max, Number(v) || 0)).toFixed(2));
  const langOk = IDIOMAS_DUBLAGEM.some(i => i.code === idioma) ? idioma : 'pt-BR';
  return {
    voiceId: String(voiceId || 'pt-br-narrador'),
    idioma: langOk,
    velocidade: clamp(velocidade || 1, 0.5, 2.0),
    volumeVoz: clamp(volumeVoz, 0, 1),
    volumeMusica: clamp(volumeMusica, 0, 1),
    sfxId: String(sfxId || '')
  };
}

/**
 * Gera curva labial determinística (0..1) baseada no texto para sincronização
 * quando não há arquivo de áudio/waveform externo disponível.
 */
export function gerarCurvaLabialSimples(texto = '', { fps = 30, duracaoSeg = 4 } = {}) {
  const limpo = String(texto || '').trim();
  const totalFrames = Math.max(1, Math.round(Math.max(1, Number(fps) || 30) * Math.max(0.5, Number(duracaoSeg) || 4)));
  if (!limpo) return Array(totalFrames).fill(0);
  const chars = limpo.toLowerCase();
  const curva = [];
  for (let f = 0; f < totalFrames; f++) {
    const idx = Math.floor((f / totalFrames) * chars.length);
    const ch = chars[idx] || ' ';
    if (/[\s.,!?;:]/.test(ch)) {
      curva.push(0);
    } else if (/[aáàãâeéêiíoóôõuú]/.test(ch)) {
      curva.push(Number((0.72 + Math.sin(f * 0.65) * 0.22).toFixed(3)));
    } else {
      curva.push(Number((0.28 + Math.abs(Math.sin(f * 0.4)) * 0.2).toFixed(3)));
    }
  }
  return curva;
}
