// Exportação gratuita direto no navegador (zero cota, zero fila de servidor).
// Usa MediaRecorder + canvas.captureStream() para gerar WebM local.
// Para MP4 1080p quadro a quadro sem queda de FPS, prefira o worker FFmpeg/Remotion local.

const CODECS_WEBM_CANDIDATOS = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm'
];

export function escolherCodecWebM(mediaRecorderCtor = globalThis.MediaRecorder) {
  if (!mediaRecorderCtor || typeof mediaRecorderCtor.isTypeSupported !== 'function') {
    return null;
  }
  for (const codec of CODECS_WEBM_CANDIDATOS) {
    try {
      if (mediaRecorderCtor.isTypeSupported(codec)) return codec;
    } catch {
      // ignora codec rejeitado pelo navegador
    }
  }
  return null;
}

export function detectarSuporteExportNavegador(env = globalThis) {
  const temMediaRecorder = typeof env?.MediaRecorder === 'function';
  const temCaptureStream = typeof env?.HTMLCanvasElement === 'function'
    && typeof env.HTMLCanvasElement.prototype?.captureStream === 'function';
  const temWebCodecs = typeof env?.VideoEncoder === 'function';
  const codecPreferido = temMediaRecorder ? escolherCodecWebM(env.MediaRecorder) : null;

  return {
    suportaWebM: Boolean(temMediaRecorder && temCaptureStream && codecPreferido),
    suportaWebCodecs: temWebCodecs,
    codecPreferido,
    motivoIndisponivel: !temMediaRecorder
      ? 'Este navegador não suporta MediaRecorder.'
      : !temCaptureStream
        ? 'Este navegador não suporta captura direta de canvas.'
        : !codecPreferido
          ? 'Nenhum codec WebM suportado foi encontrado neste navegador.'
          : null
  };
}

export function gerarNomeArquivoExportacao(titulo = 'motion-studio-video', extensao = 'webm') {
  const base = String(titulo || 'motion-studio-video')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'motion-studio-video';
  const ext = String(extensao || 'webm').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'webm';
  return `${base}.${ext}`;
}

export function localizarCanvasExportavel(doc = globalThis.document) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return null;
  const candidatos = Array.from(doc.querySelectorAll('canvas'));
  let melhor = null;
  let maiorArea = 0;

  for (const canvas of candidatos) {
    if (typeof canvas?.captureStream !== 'function') continue;
    const largura = Number(canvas.width) || Number(canvas.clientWidth) || 0;
    const altura = Number(canvas.height) || Number(canvas.clientHeight) || 0;
    const area = largura * altura;
    if (area > maiorArea) {
      maiorArea = area;
      melhor = canvas;
    }
  }
  return melhor;
}

export function exportarCanvasWebM(canvas, opcoes = {}) {
  const {
    fps = 30,
    duracaoSegundos = 5,
    videoBitsPerSecond = 4_000_000,
    titulo = 'motion-studio-video',
    audioTracks = [],
    signal = null,
    onProgress = null,
    MediaRecorderCtor = globalThis.MediaRecorder
  } = opcoes;

  if (!canvas || typeof canvas.captureStream !== 'function') {
    return Promise.reject(new Error('Nenhum canvas de prévia compatível foi encontrado para exportar.'));
  }
  if (typeof MediaRecorderCtor !== 'function') {
    return Promise.reject(new Error('MediaRecorder não está disponível neste navegador.'));
  }

  const mimeType = escolherCodecWebM(MediaRecorderCtor);
  if (!mimeType) {
    return Promise.reject(new Error('Nenhum codec WebM compatível está disponível neste navegador.'));
  }

  const duracaoMs = Math.max(500, Math.round((Number(duracaoSegundos) || 5) * 1000));
  const fpsValido = Math.min(60, Math.max(12, Math.round(Number(fps) || 30)));
  const stream = canvas.captureStream(fpsValido);

  if (Array.isArray(audioTracks) && typeof stream.addTrack === 'function') {
    for (const track of audioTracks) {
      if (track) stream.addTrack(track);
    }
  }

  const recorder = new MediaRecorderCtor(stream, {
    mimeType,
    videoBitsPerSecond: Math.max(500_000, Math.floor(Number(videoBitsPerSecond) || 4_000_000))
  });

  const chunks = [];
  const inicio = Date.now();
  let timerFim = null;
  let timerProgresso = null;
  let encerrado = false;

  const limparRecursos = () => {
    if (timerFim) clearTimeout(timerFim);
    if (timerProgresso) clearInterval(timerProgresso);
    timerFim = null;
    timerProgresso = null;
    if (typeof stream.getTracks === 'function') {
      for (const track of stream.getTracks()) {
        try { track.stop?.(); } catch { /* noop */ }
      }
    }
  };

  return new Promise((resolve, reject) => {
    const finalizarErro = (erro) => {
      if (encerrado) return;
      encerrado = true;
      limparRecursos();
      if (signal && onAbort) signal.removeEventListener('abort', onAbort);
      reject(erro instanceof Error ? erro : new Error(String(erro)));
    };

    const onAbort = () => {
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch { /* noop */ }
      finalizarErro(new Error('Exportação no navegador cancelada.'));
    };

    if (signal) {
      if (signal.aborted) {
        finalizarErro(new Error('Exportação no navegador cancelada.'));
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    recorder.ondataavailable = (evento) => {
      if (evento?.data && evento.data.size > 0) chunks.push(evento.data);
    };

    recorder.onerror = (evento) => {
      finalizarErro(evento?.error || new Error('Falha durante a gravação no navegador.'));
    };

    recorder.onstop = () => {
      if (encerrado) return;
      encerrado = true;
      limparRecursos();
      if (signal) signal.removeEventListener('abort', onAbort);
      if (typeof onProgress === 'function') onProgress(100);
      const blob = new Blob(chunks, { type: mimeType });
      resolve({
        blob,
        mimeType,
        bytes: blob.size,
        duracaoMs: Date.now() - inicio,
        nomeArquivo: gerarNomeArquivoExportacao(titulo, 'webm')
      });
    };

    try {
      recorder.start(250);
    } catch (erro) {
      finalizarErro(erro);
      return;
    }

    if (typeof onProgress === 'function') {
      onProgress(1);
      timerProgresso = setInterval(() => {
        const pct = Math.min(99, Math.max(1, Math.round(((Date.now() - inicio) / duracaoMs) * 100)));
        onProgress(pct);
      }, 200);
    }

    timerFim = setTimeout(() => {
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch (erro) {
        finalizarErro(erro);
      }
    }, duracaoMs);
  });
}

export function baixarBlobNoNavegador(blob, nomeArquivo = 'motion-studio-video.webm') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Gera uma imagem PNG de capa (thumbnail) gratuita a partir do canvas ativo.
 */
export function exportarCapaPNG(canvas, { nomeArquivo = 'motion-studio-capa.png' } = {}) {
  if (!canvas || typeof canvas.toDataURL !== 'function') {
    throw new Error('Prévia de vídeo não encontrada para gerar a capa.');
  }
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = String(nomeArquivo || 'motion-studio-capa.png');
  document.body.appendChild(link);
  link.click();
  link.remove();
  return dataUrl;
}
