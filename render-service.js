
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs/promises';
import path from 'node:path';

const ENTRY = './src/remotion.jsx';
const OUTPUT_DIR = './out';

export async function renderVideo({
  title = 'Meu vídeo criado no Estúdio IA',
  background = '#101a35',
  durationInSeconds = 10
}) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const serveUrl = await bundle({
    entryPoint: path.resolve(ENTRY)
  });

  const composition = await selectComposition({
    serveUrl,
    id: 'EstudioIA',
    inputProps: { title, background }
  });

  const durationInFrames = Math.max(
    1,
    Math.round(durationInSeconds * composition.fps)
  );

  const outputLocation = path.resolve(
    OUTPUT_DIR,
    `video-${Date.now()}.mp4`
  );

  await renderMedia({
    composition: {
      ...composition,
      durationInFrames
    },
    serveUrl,
    codec: 'h264',
    outputLocation
  });

  return outputLocation;
}
