// Equipe 6 — Vozes e Áudio
// Cálculo de ducking automático música/voz, fades seguros, presets de emoção,
// normalização RMS, cadeia de masterização FFmpeg e plano de mixagem por cena.

export const PRESETS_EMOCAO_VOZ = {
  neutro: { id: 'neutro', label: 'Neutro', rate: 1.0, pitchHz: 0, ganho: 1.0 },
  alegre: { id: 'alegre', label: 'Alegre', rate: 1.08, pitchHz: 18, ganho: 1.05 },
  dramatico: { id: 'dramatico', label: 'Dramático', rate: 0.9, pitchHz: -14, ganho: 1.1 },
  serio: { id: 'serio', label: 'Sério / Informativo', rate: 0.96, pitchHz: -6, ganho: 1.0 },
  empolgado: { id: 'empolgado', label: 'Empolgado', rate: 1.15, pitchHz: 24, ganho: 1.08 },
  calmo: { id: 'calmo', label: 'Calmo / Narrativo', rate: 0.88, pitchHz: -8, ganho: 0.95 }
};

export function obterPresetEmocaoVoz(emocao = 'neutro') {
  const chave = String(emocao || 'neutro').toLowerCase().trim();
  return PRESETS_EMOCAO_VOZ[chave] || PRESETS_EMOCAO_VOZ.neutro;
}

export function calcularVolumeMusicaComDucking({
  tempoSegundos = 0,
  janelasVoz = [],
  volumeNormal = 0.35,
  volumeDucking = 0.12,
  rampaSegundos = 0.25
} = {}) {
  const t = Number(tempoSegundos) || 0;
  for (const j of janelasVoz) {
    const inicio = Number(j.inicio) || 0;
    const fim = Number(j.fim) || inicio;
    if (t >= inicio && t <= fim) return volumeDucking;
    if (t >= inicio - rampaSegundos && t < inicio) {
      const k = (t - (inicio - rampaSegundos)) / Math.max(0.01, rampaSegundos);
      return volumeNormal + (volumeDucking - volumeNormal) * k;
    }
    if (t > fim && t <= fim + rampaSegundos) {
      const k = (t - fim) / Math.max(0.01, rampaSegundos);
      return volumeDucking + (volumeNormal - volumeDucking) * k;
    }
  }
  return volumeNormal;
}

export function extrairJanelasVozDasCenas(scenes = [], sceneDurations = []) {
  const janelas = [];
  let cursor = 0;
  for (let i = 0; i < scenes.length; i += 1) {
    const dur = Math.max(1, Number(sceneDurations[i] ?? scenes[i]?.durationInSeconds) || 5);
    const temFala = Boolean(String(scenes[i]?.dialogue || '').trim());
    if (temFala) {
      janelas.push({
        sceneIndex: i,
        inicio: cursor + 0.15,
        fim: Math.max(cursor + 0.3, cursor + dur - 0.15)
      });
    }
    cursor += dur;
  }
  return janelas;
}

export function calcularGanhoNormalizacao({
  rmsAtual = 0,
  rmsAlvo = 0.18,
  maxGanho = 4.0,
  minGanho = 0.2
} = {}) {
  const atual = Number(rmsAtual);
  const alvo = Math.max(0.01, Math.min(0.9, Number(rmsAlvo) || 0.18));
  if (!Number.isFinite(atual) || atual <= 0.0001) {
    return 1.0;
  }
  const ganhoBruto = alvo / atual;
  return Number(Math.max(minGanho, Math.min(maxGanho, ganhoBruto)).toFixed(3));
}

export function montarFiltroMasteringFFmpeg({
  normalizar = true,
  reducaoRuido = false,
  eqVoz = true,
  targetLufs = -16,
  truePeakDb = -1.5
} = {}) {
  const filtros = [];
  if (eqVoz) {
    // Corte de graves subsônicos e leve realce de presença para clareza da fala PT-BR
    filtros.push('highpass=f=80');
    filtros.push('equalizer=f=3200:t=q:w=1.2:g=2.5');
  }
  if (reducaoRuido) {
    filtros.push('afftdn=nf=-25');
  }
  if (normalizar) {
    const lufs = Math.max(-24, Math.min(-9, Number(targetLufs) || -16));
    const tp = Math.max(-6, Math.min(-0.1, Number(truePeakDb) || -1.5));
    filtros.push(`loudnorm=I=${lufs}:TP=${tp}:LRA=11`);
  }
  return filtros.join(',');
}

export function montarPlanoMixagemCenas({
  scenes = [],
  sceneDurations = [],
  volumeMusica = 0.35,
  volumeDucking = 0.12,
  volumeVoz = 1.0
} = {}) {
  const lista = Array.isArray(scenes) ? scenes : [];
  const janelasVoz = extrairJanelasVozDasCenas(lista, sceneDurations);
  let cursor = 0;

  const faixasCena = lista.map((cena, index) => {
    const duracao = Math.max(1, Number(sceneDurations[index] ?? cena?.durationInSeconds) || 5);
    const temVoz = Boolean(String(cena?.dialogue || '').trim());
    const preset = obterPresetEmocaoVoz(cena?.emocao || 'neutro');
    const volVozCena = Math.max(0, Math.min(2, Number(cena?.volumeVoz ?? volumeVoz) || volumeVoz));
    const volMusicaCena = Math.max(
      0,
      Math.min(1, Number(cena?.volumeMusica ?? (temVoz ? volumeDucking : volumeMusica)))
    );

    const item = {
      sceneIndex: index,
      inicio: cursor,
      fim: cursor + duracao,
      duracao,
      temVoz,
      emocao: preset.id,
      rateFala: preset.rate,
      volumeVoz: Number((volVozCena * preset.ganho).toFixed(3)),
      volumeMusica: Number(volMusicaCena.toFixed(3))
    };
    cursor += duracao;
    return item;
  });

  return {
    duracaoTotalSegundos: cursor,
    totalJanelasVoz: janelasVoz.length,
    janelasVoz,
    filtroMastering: montarFiltroMasteringFFmpeg({ normalizar: true, eqVoz: true }),
    cenas: faixasCena
  };
}
