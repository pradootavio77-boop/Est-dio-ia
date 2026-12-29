// Valida o que o cliente envia para renderização no servidor.
// Sem isto, o Chromium do servidor buscaria qualquer URL informada pelo usuário
// (inclusive endereços internos da rede) e colocaria o resultado no vídeo.
//
// Esta política foi recuperada da branch do Claude
// (correcoes/fila-seguranca-biblioteca, commit 64394d3) e adaptada ao modelo
// de mídia autenticada da audit-pr4: referências locais a /videos só são
// resolvidas para data: URI quando o arquivo pertence ao usuário autenticado.

import fs from 'node:fs/promises';
import path from 'node:path';

const DADOS_IMAGEM = /^data:image\/(png|jpe?g|webp|gif|svg\+xml)[;,]/i;
const DADOS_AUDIO = /^data:audio\/(mpeg|mp3|wav|x-wav|ogg|mp4|aac|webm)[;,]/i;
const CAMINHO_LOCAL = /^\/videos\/([A-Za-z0-9_-][A-Za-z0-9._-]*)$/;
const EXTENSOES = {
  imagem: /\.(png|jpe?g|webp|gif)$/i,
  audio: /\.(mp3|wav|ogg|m4a)$/i
};
const MIME_POR_EXTENSAO = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
};
const COR = /^#[0-9a-fA-F]{3,8}$/;
const URL_LOCAL_GERADA = /^http:\/\/127\.0\.0\.1:\d+\/videos\/([A-Za-z0-9_-][A-Za-z0-9._-]*)$/;
const LIMITE_MIDIA_LOCAL_BYTES = 15 * 1024 * 1024;

function recusar(tipo) {
  const erro = new Error(
    `Uma ${tipo === 'audio' ? 'faixa de áudio' : 'imagem'} usa um endereço não permitido. ` +
      'Envie o arquivo pelo próprio Estúdio IA.'
  );
  erro.status = 400;
  return erro;
}

// Aceita data: do tipo certo ou um arquivo do próprio servidor. O host recebido
// é descartado e a leitura é sempre feita de 127.0.0.1.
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
    for (const campo of ['skin', 'eyes', 'hairColor', 'outfitColor', 'pantsColor', 'shoeColor', 'accentColor']) {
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

  const FORMATOS_PERMITIDOS = new Set(['16:9', '9:16', '1:1']);
  const MOTORES_PERMITIDOS = new Set(['rig_2d', 'rig_3d', 'educativo', 'cinematografico', 'social_vertical']);
  const TIPOS_PERMITIDOS = new Set([
    'animacao_2d', 'animacao_3d', 'cinematografico', 'educativo', 'vertical_social',
    'historia_personagens', 'desenho_animado', 'publicitario', 'youtube',
    'institucional', 'documentario', 'apresentacao', 'realista'
  ]);
  const formatoRaw = String(corpo.aspectRatio || corpo.formato || '').trim();
  const motorRaw = String(corpo.motor || '').trim();
  const tipoRaw = String(corpo.videoType || '').trim();
  const CORES_PERMITIDAS = new Set(['limpo', 'pb_estudio', 'noir_dramatico', 'cinema_quente', 'frio_scifi']);
  const colorGradeRaw = String(corpo.colorGrade || '').trim();
  const resolucaoRaw = String(corpo.resolution || '').trim().toLowerCase();

  const opcoes = {
    title: String(corpo.title || 'Meu vídeo').slice(0, 200),
    background: COR.test(corpo.background) ? corpo.background : '#101a35',
    durationInSeconds: Math.min(1800, Math.max(1, Number(corpo.durationInSeconds) || 10)),
    characters,
    scenes,
    sceneDurations: lista(corpo.sceneDurations),
    audioClips
  };

  if (corpo.estiloVisual) opcoes.estiloVisual = String(corpo.estiloVisual).slice(0, 100);
  if (FORMATOS_PERMITIDOS.has(formatoRaw)) opcoes.aspectRatio = formatoRaw;
  if (MOTORES_PERMITIDOS.has(motorRaw)) opcoes.motor = motorRaw;
  if (TIPOS_PERMITIDOS.has(tipoRaw)) opcoes.videoType = tipoRaw;
  if (resolucaoRaw === '1080p' || resolucaoRaw === '4k') opcoes.resolution = resolucaoRaw;
  if (CORES_PERMITIDAS.has(colorGradeRaw)) opcoes.colorGrade = colorGradeRaw;
  if (Number.isFinite(Number(corpo.sceneNumber)) && Number(corpo.sceneNumber) >= 1) {
    opcoes.sceneNumber = Math.floor(Number(corpo.sceneNumber));
  }
  if (Number.isFinite(Number(corpo.totalScenes)) && Number(corpo.totalScenes) >= 1) {
    opcoes.totalScenes = Math.floor(Number(corpo.totalScenes));
  }

  if (typeof corpo.showSubtitles === 'boolean') {
    opcoes.showSubtitles = corpo.showSubtitles;
  }
  if (Array.isArray(corpo.subtitles)) {
    opcoes.subtitles = corpo.subtitles.slice(0, 500).map(b => ({
      inicio: Number(b?.inicio) || 0,
      fim: Number(b?.fim) || 0,
      texto: String(b?.texto || '').slice(0, 300)
    }));
  }

  return opcoes;
}

// Converte URLs locais geradas por prepararOpcoesRender em data: URIs, depois
// de confirmar que o arquivo pertence ao usuário. O Chromium nunca recebe uma
// URL do servidor, então não há necessidade de rota pública de mídia.
export async function resolverMidiasParaRender(opcoes, {
  userId,
  outputDir,
  temporaryMediaOwners = new Map(),
  maxBytes = LIMITE_MIDIA_LOCAL_BYTES,
  lerArquivo = fs.readFile,
  inspecionarArquivo = fs.stat
} = {}) {
  if (!opcoes || typeof opcoes !== 'object') return opcoes;
  const diretorio = path.resolve(outputDir || './out');

  async function resolver(valor, tipo) {
    if (typeof valor !== 'string' || !valor) return valor;
    const achado = URL_LOCAL_GERADA.exec(valor);
    if (!achado) return valor;
    const arquivo = achado[1];

    if (!EXTENSOES[tipo].test(arquivo)) throw recusar(tipo);
    if (tipo === 'audio') {
      if (!userId || temporaryMediaOwners.get(arquivo) !== userId) throw recusar(tipo);
    } else {
      // uploads de imagem chegam como data: URI; não há arquivo local de imagem
      // associado a um usuário no modelo atual.
      throw recusar(tipo);
    }

    const caminho = path.resolve(diretorio, arquivo);
    if (path.dirname(caminho) !== diretorio) throw recusar(tipo);

    let info;
    try {
      info = await inspecionarArquivo(caminho);
    } catch {
      throw recusar(tipo);
    }
    if (!info.isFile() || info.size > maxBytes) throw recusar(tipo);

    const conteudo = await lerArquivo(caminho);
    const mime = MIME_POR_EXTENSAO[path.extname(arquivo).toLowerCase()] || 'application/octet-stream';
    return `data:${mime};base64,${Buffer.from(conteudo).toString('base64')}`;
  }

  const characters = await Promise.all((opcoes.characters || []).map(async item => ({
    ...item,
    image: await resolver(item.image, 'imagem')
  })));

  const scenes = await Promise.all((opcoes.scenes || []).map(async item => ({
    ...item,
    imageData: await resolver(item.imageData, 'imagem')
  })));

  const audioClips = await Promise.all((opcoes.audioClips || []).map(async item => ({
    ...item,
    src: await resolver(item.src, 'audio')
  })));

  return {
    ...opcoes,
    characters,
    scenes,
    audioClips: audioClips.filter(item => item.src)
  };
}
