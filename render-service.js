
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs/promises';
import path from 'node:path';

const ENTRY = './src/remotion.jsx';
const OUTPUT_DIR = './out';

let serveUrlPromise = null;
let filaRenderizacao = Promise.resolve();

async function obterBundle() {
  if (!serveUrlPromise) {
    serveUrlPromise = bundle({
      entryPoint: path.resolve(ENTRY)
    }).catch((erro) => {
      serveUrlPromise = null;
      throw erro;
    });
  }

  return serveUrlPromise;
}

async function renderizarVideo({
  title = 'Meu vídeo criado no Estúdio IA',
  background = '#101a35',
  durationInSeconds = 10,
  characters = [],
  scenes = [],
  sceneDurations = [],
  audioClips = []
}) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const serveUrl = await obterBundle();

  const inputProps = {
    title,
    background,
    characters,
    scenes,
    sceneDurations,
    audioClips
  };

  const composition = await selectComposition({
    serveUrl,
    id: 'EstudioIA',
    inputProps
  });

  const duracaoCalculada = sceneDurations.length
    ? sceneDurations.reduce(
        (total, valor) =>
          total + Math.max(1, Number(valor) || 5),
        0
      )
    : durationInSeconds;

  const duracaoFinal = Math.min(
    1800,
    Math.max(1, Number(duracaoCalculada) || 10)
  );

  const durationInFrames = Math.max(
    1,
    Math.ceil(duracaoFinal * composition.fps)
  );

  const fileName = `video-${Date.now()}.mp4`;
  const outputLocation = path.resolve(OUTPUT_DIR, fileName);

  await renderMedia({
    composition: {
      ...composition,
      durationInFrames
    },
    serveUrl,
    codec: 'h264',
    audioCodec: 'aac',
    outputLocation,
    inputProps,
    concurrency: 1
  });

  return { fileName, outputLocation };
}

export function renderVideo(opcoes) {
  const tarefa = filaRenderizacao.then(() =>
    renderizarVideo(opcoes)
  );

  filaRenderizacao = tarefa.catch(() => {});

  return tarefa;
}
