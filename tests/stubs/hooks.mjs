const MAPA = {
  '@remotion/bundler': './bundler.mjs',
  '@remotion/renderer': './renderer.mjs'
};

export async function resolve(especificador, contexto, proximo) {
  if (MAPA[especificador]) {
    return { url: new URL(MAPA[especificador], import.meta.url).href, shortCircuit: true };
  }
  return proximo(especificador, contexto);
}
