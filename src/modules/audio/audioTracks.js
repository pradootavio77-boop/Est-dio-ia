// Ciclo 14 — Mixagem por Faixas e Janela de Lip-Sync
// Controle de volume/mute/solo por faixa e abertura de boca baseada em janelas de fala.

export function calcularGanhosFaixas(faixas = []) {
  const lista = Array.isArray(faixas) ? faixas : [];
  const temSolo = lista.some(f => Boolean(f.solo));
  return lista.map(f => {
    const ativo = temSolo ? Boolean(f.solo) : !Boolean(f.mudo);
    const vol = Math.max(0, Math.min(2, Number(f.volume ?? 1)));
    return {
      id: f.id,
      nome: f.nome || f.id,
      ativo,
      ganhoFinal: ativo ? Number(vol.toFixed(3)) : 0
    };
  });
}

/**
 * Gera keyframes simplificados de abertura de boca (0..1) a partir de janelas de voz reais.
 * Nota: quando houver alinhamento fonêmico externo, substitua esta curva por visemas reais.
 */
export function gerarCurvaLipSyncPorJanelas({ janelasVoz = [], fps = 30, duracaoTotalSeg = 10 } = {}) {
  const totalFrames = Math.max(1, Math.round(Math.max(1, Number(duracaoTotalSeg) || 10) * Math.max(1, Number(fps) || 30)));
  const curva = [];
  for (let frame = 0; frame < totalFrames; frame += 1) {
    const t = frame / Math.max(1, Number(fps) || 30);
    const falando = janelasVoz.some(j => t >= (Number(j.inicio) || 0) && t <= (Number(j.fim) || 0));
    const abertura = falando ? Number((0.25 + 0.65 * Math.abs(Math.sin(t * 14))).toFixed(3)) : 0;
    curva.push({ frame, tempo: Number(t.toFixed(3)), abertura });
  }
  return curva;
}
