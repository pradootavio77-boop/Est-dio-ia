import fs from 'node:fs/promises';

export async function selectComposition() {
  return { fps: 30 };
}

export function makeCancelSignal() {
  const ouvintes = [];
  let cancelado = false;
  return {
    cancelSignal: fn => {
      ouvintes.push(fn);
      if (cancelado) fn();
    },
    cancel: () => {
      cancelado = true;
      ouvintes.forEach(fn => fn());
    }
  };
}

export async function renderMedia(opcoes) {
  if (globalThis.__renderFalso) return globalThis.__renderFalso(opcoes);
  await fs.writeFile(opcoes.outputLocation, 'mp4-falso');
}
