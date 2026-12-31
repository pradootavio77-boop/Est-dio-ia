// Gerador e validador real de legendas sincronizadas (SRT, WebVTT e JSON)
// para o agente Legenda e auditoria de acessibilidade do Guardião.

export function formatarTempoSRT(segundos) {
  const totalMs = Math.max(0, Math.round((Number(segundos) || 0) * 1000));
  const horas = Math.floor(totalMs / 3600000);
  const minutos = Math.floor((totalMs % 3600000) / 60000);
  const segs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;

  return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:${String(segs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function formatarTempoVTT(segundos) {
  return formatarTempoSRT(segundos).replace(',', '.');
}

function quebrarLinhasAcessiveis(texto, maxCharsPorLinha = 42) {
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpo) return '';

  const palavras = limpo.split(' ');
  const linhas = [];
  let atual = '';

  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (tentativa.length > maxCharsPorLinha && atual) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }

  if (atual) linhas.push(atual);
  return linhas.join('\n');
}

function dividirEmBlocosDeLegenda(texto, maxCharsBloco = 84) {
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpo) return [];
  if (limpo.length <= maxCharsBloco) return [limpo];

  const palavras = limpo.split(' ');
  const blocos = [];
  let atual = '';

  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (tentativa.length > maxCharsBloco && atual) {
      blocos.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }

  if (atual) blocos.push(atual);
  return blocos;
}

export function gerarLegendasDasCenas(cenas = [], sceneDurations = []) {
  const blocos = [];
  const alertas = [];
  let cursor = 0;

  cenas.forEach((cena, indice) => {
    const duracaoCena = Math.max(1, Number(sceneDurations[indice] ?? cena?.durationInSeconds) || 5);
    const textoBase = String(
      cena?.legendaCustom ||
      [cena?.dialogue, cena?.description].filter(Boolean).join(' — ')
    ).trim();

    if (!textoBase) {
      cursor += duracaoCena;
      return;
    }

    const partes = dividirEmBlocosDeLegenda(textoBase, 84);
    const totalChars = partes.reduce((acc, p) => acc + p.length, 0) || 1;
    let cursorCena = cursor;

    partes.forEach((parte, pIdx) => {
      const fracao = parte.length / totalChars;
      const duracaoBloco = Math.max(0.8, duracaoCena * fracao);
      const inicio = cursorCena;
      const fim = pIdx === partes.length - 1
        ? cursor + duracaoCena
        : Math.min(cursor + duracaoCena, cursorCena + duracaoBloco);

      const duracaoEfetiva = Math.max(0.1, fim - inicio);
      const cps = Number((parte.length / duracaoEfetiva).toFixed(1));
      const textoFormatado = quebrarLinhasAcessiveis(parte, 42);

      if (cps > 21) {
        alertas.push({
          cena: indice + 1,
          tipo: 'velocidade_alta',
          mensagem: `Cena ${indice + 1}: legenda com ${cps} caracteres/s (recomendado até 21 chars/s). Considere aumentar a duração ou encurtar o texto.`
        });
      }

      blocos.push({
        indice: blocos.length + 1,
        cenaIndex: indice,
        inicio: Number(inicio.toFixed(3)),
        fim: Number(fim.toFixed(3)),
        texto: textoFormatado,
        textoLinear: parte,
        caracteresPorSegundo: cps
      });

      cursorCena = fim;
    });

    cursor += duracaoCena;
  });

  const srt = blocos
    .map(
      b =>
        `${b.indice}\n${formatarTempoSRT(b.inicio)} --> ${formatarTempoSRT(b.fim)}\n${b.texto}`
    )
    .join('\n\n');

  const vtt = [
    'WEBVTT',
    '',
    ...blocos.map(
      b =>
        `${b.indice}\n${formatarTempoVTT(b.inicio)} --> ${formatarTempoVTT(b.fim)}\n${b.texto}`
    )
  ].join('\n');

  return {
    blocos,
    srt,
    vtt,
    duracaoTotalSegundos: Number(cursor.toFixed(2)),
    alertasAcessibilidade: alertas
  };
}
