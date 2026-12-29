// Departamento 22 — Legendas e Acessibilidade
// Geração determinística de legendas SRT com identificação de falante e validação de leitura (CPS).

export function formatarTempoSRT(segundos = 0) {
  const totalMs = Math.max(0, Math.round((Number(segundos) || 0) * 1000));
  const horas = Math.floor(totalMs / 3600000);
  const minutos = Math.floor((totalMs % 3600000) / 60000);
  const segs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return [
    String(horas).padStart(2, '0'),
    String(minutos).padStart(2, '0'),
    String(segs).padStart(2, '0')
  ].join(':') + ',' + String(ms).padStart(3, '0');
}

export function gerarBlocosLegenda({
  scenes = [],
  sceneDurations = [],
  characters = [],
  incluirFalante = true
} = {}) {
  const mapaNomes = new Map(
    (Array.isArray(characters) ? characters : []).map(c => [String(c.id), String(c.name || '').trim()])
  );
  const blocos = [];
  let cursor = 0;

  for (let i = 0; i < scenes.length; i += 1) {
    const cena = scenes[i] || {};
    const dur = Math.max(1, Number(sceneDurations[i] ?? cena.durationInSeconds) || 5);
    const bruto = String(cena.legendaCustom || cena.dialogue || '').trim();

    if (bruto) {
      const nomeFalante = incluirFalante && cena.speakerId ? mapaNomes.get(String(cena.speakerId)) : '';
      const texto = nomeFalante ? `${nomeFalante.toUpperCase()}: ${bruto}` : bruto;
      const inicio = cursor;
      const fim = cursor + dur;
      blocos.push({
        index: blocos.length + 1,
        sceneIndex: i,
        inicio: Number(inicio.toFixed(3)),
        fim: Number(fim.toFixed(3)),
        texto,
        cps: Number((texto.length / dur).toFixed(2))
      });
    }
    cursor += dur;
  }

  return blocos;
}

export function gerarLegendasSRT(opcoes = {}) {
  const blocos = gerarBlocosLegenda(opcoes);
  return blocos
    .map(b => `${b.index}\n${formatarTempoSRT(b.inicio)} --> ${formatarTempoSRT(b.fim)}\n${b.texto}`)
    .join('\n\n');
}

export function validarVelocidadeLeitura(blocos = [], maxCps = 20) {
  const alertas = [];
  for (const b of blocos) {
    const cps = Number(b.cps) || 0;
    if (cps > maxCps) {
      alertas.push({
        index: b.index,
        sceneIndex: b.sceneIndex,
        cps,
        limite: maxCps
      });
    }
  }
  return {
    acessivel: alertas.length === 0,
    maxCps,
    alertas
  };
}
