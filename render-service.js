import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs/promises';
import path from 'node:path';

const ENTRY = './src/remotion.jsx';
const OUTPUT_DIR = './out';

export async function renderVideo({
  title = 'Meu vídeo criado no Estúdio IA',
  background = '#101a35',
  durationInSeconds = 10,
  characters = [],
  scenes = [],
  audio = null
}) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const serveUrl = await bundle({
    entryPoint: path.resolve(ENTRY)
  });

  const inputProps = {
    title,
    background,
    characters,
    scenes,
    audio
  };

  const composition = await selectComposition({
    serveUrl,
    id: 'EstudioIA',
    inputProps
  });

  const durationInFrames = Math.max(
    1,
    Math.round(durationInSeconds * composition.fps)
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
    outputLocation
  });

  return { fileName, outputLocation };
}
