// Equipe 6 — Vozes e Áudio
// Cálculo de ducking automático música/voz, fades seguros e janela de sincronização labial.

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
