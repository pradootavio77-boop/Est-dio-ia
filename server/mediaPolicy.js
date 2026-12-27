// Valida o que o cliente envia para renderização no servidor.
// Sem isto, o Chromium do servidor buscaria qualquer URL informada pelo usuário
// (inclusive endereços internos da rede) e colocaria o resultado no vídeo.

const DADOS_IMAGEM = /^data:image\/(png|jpe?g|webp|gif|svg\+xml)[;,]/i;
const DADOS_AUDIO = /^data:audio\/(mpeg|mp3|wav|x-wav|ogg|mp4|aac|webm)[;,]/i;
const CAMINHO_LOCAL = /^\/videos\/([A-Za-z0-9_-][A-Za-z0-9._-]*)$/;
const EXTENSOES = {
  imagem: /\.(png|jpe?g|webp|gif)$/i,
  audio: /\.(mp3|wav|ogg|m4a)$/i
};
const COR = /^#[0-9a-fA-F]{3,8}$/;

function recusar(tipo) {
  const erro = new Error(
    `Uma ${tipo === 'audio' ? 'faixa de áudio' : 'imagem'} usa um endereço não permitido. ` +
      'Envie o arquivo pelo próprio Estúdio IA.'
  );
  erro.status = 400;
  return erro;
}

// Aceita data: do tipo certo ou um arquivo do próprio servidor. O host recebido
// é descartado e a leitura é sempre feita em 127.0.0.1.
export function midiaSegura(valor, tipo, porta) {
  if (valor === undefined || valor === null || valor === '') return '';
  if (typeof valor !== 'string') throw recusar(tipo);
  if ((tipo === 'audio' ? DADOS_AUDIO : DADOS_IMAGEM).test(valor)) return valor;

  let url;
  try {
    url = new URL(valor, 'http://local.invalid');
  } catch {
    throw recusar(tipo);
  }

  const achado = ['http:', 'https:'].includes(url.protocol)
    ? CAMINHO_LOCAL.exec(url.pathname)
    : null;

  if (!achado || !EXTENSOES[tipo].test(achado[1])) throw recusar(tipo);

  return `http://127.0.0.1:${porta}/videos/${achado[1]}`;
}

const lista = valor => (Array.isArray(valor) ? valor : []);
const objeto = valor => (valor && typeof valor === 'object' ? { ...valor } : {});

export function prepararOpcoesRender(corpo = {}, { porta }) {
  const characters = lista(corpo.characters).map(item => {
    const personagem = objeto(item);
    if ('image' in personagem) {
      personagem.image = midiaSegura(personagem.image, 'imagem', porta);
    }
    // Cores vão para atributos/estilos: só hexadecimal.
    for (const campo of ['skin', 'accentColor']) {
      if (campo in personagem && !COR.test(personagem[campo])) delete personagem[campo];
    }
    return personagem;
  });

  const scenes = lista(corpo.scenes).map(item => {
    const cena = objeto(item);
    if ('imageData' in cena) {
      cena.imageData = midiaSegura(cena.imageData, 'imagem', porta);
    }
    // "background" vira CSS: url(...) faria o servidor buscar endereços externos.
    if ('background' in cena && !COR.test(cena.background)) delete cena.background;
    return cena;
  });

  const audioClips = lista(corpo.audioClips)
    .map(item => {
      const clip = objeto(item);
      clip.src = midiaSegura(clip.src, 'audio', porta);
      return clip;
    })
    .filter(clip => clip.src);

  return {
    title: String(corpo.title || 'Meu vídeo').slice(0, 200),
    background: COR.test(corpo.background) ? corpo.background : '#101a35',
    durationInSeconds: Math.min(1800, Math.max(1, Number(corpo.durationInSeconds) || 10)),
    characters,
    scenes,
    sceneDurations: lista(corpo.sceneDurations),
    audioClips
  };
}
