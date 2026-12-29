// Serviço modular de áudio do agente Sonic (trilha musical + efeitos sonoros).
// - Provedor padrão: sintetizador procedural local em Node.js puro (WAV PCM 16-bit),
//   100% original e livre de royalties, com fades suaves e controle de volume.
// - Provedor opcional externo: Freesound (quando FREESOUND_API_KEY estiver no servidor).
// - Transparência: declara claramente que síntese procedural gera camas musicais/SFX
//   instrumentais básicos, NÃO músicas vocais de estúdio.

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_RATE = 22050; // Bom equilíbrio entre clareza, tamanho leve e velocidade no servidor
const BIT_DEPTH = 16;
const NUM_CHANNELS = 1;

const PERFIS_MUSICAIS = {
  Aventura: {
    descricao: 'Cama épica procedural (acordes abertos em Lá menor / Dó / Sol / Fá)',
    bpm: 108,
    acordes: [[220, 261.63, 329.63], [261.63, 329.63, 392], [196, 246.94, 293.66], [174.61, 220, 261.63]],
    onda: 'tri',
    brilho: 0.25
  },
  Fantasia: {
    descricao: 'Cama mágica procedural (progressão etérea com arpejo suave)',
    bpm: 88,
    acordes: [[246.94, 293.66, 369.99], [196, 246.94, 329.63], [220, 277.18, 329.63], [293.66, 369.99, 440]],
    onda: 'sine',
    brilho: 0.35
  },
  'Comédia': {
    descricao: 'Cama leve e saltitante procedural (pizzicato sintético em Dó maior)',
    bpm: 124,
    acordes: [[261.63, 329.63, 392], [174.61, 220, 261.63], [196, 246.94, 293.66], [261.63, 329.63, 392]],
    onda: 'pluck',
    brilho: 0.3
  },
  Drama: {
    descricao: 'Cama emotiva minimalista procedural (acordes lentos em Mi menor)',
    bpm: 72,
    acordes: [[164.81, 196, 246.94], [130.81, 164.81, 196], [146.83, 185, 220], [123.47, 164.81, 196]],
    onda: 'sine',
    brilho: 0.15
  },
  'Ficção científica': {
    descricao: 'Drone futurista ambient procedural (intervalos suspensos)',
    bpm: 92,
    acordes: [[146.83, 220, 293.66], [155.56, 233.08, 311.13], [130.81, 196, 261.63], [146.83, 220, 329.63]],
    onda: 'tri',
    brilho: 0.3
  },
  Terror: {
    descricao: 'Cama tensa e grave procedural (dissonância sutil de suspense)',
    bpm: 64,
    acordes: [[110, 155.56, 164.81], [103.83, 146.83, 155.56], [98, 138.59, 146.83], [110, 116.54, 164.81]],
    onda: 'sine',
    brilho: 0.12
  },
  Infantil: {
    descricao: 'Cama lúdica procedural (melodia doce em Sol maior)',
    bpm: 112,
    acordes: [[196, 246.94, 293.66], [261.63, 329.63, 392], [293.66, 369.99, 440], [196, 246.94, 293.66]],
    onda: 'pluck',
    brilho: 0.32
  },
  'Ação': {
    descricao: 'Pulso rítmico energético procedural (graves em Ré menor)',
    bpm: 132,
    acordes: [[146.83, 220, 293.66], [174.61, 220, 261.63], [130.81, 196, 261.63], [116.54, 174.61, 233.08]],
    onda: 'tri',
    brilho: 0.35
  },
  Documentário: {
    descricao: 'Cama informativa e neutra procedural (ambient suave)',
    bpm: 84,
    acordes: [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [220, 277.18, 329.63]],
    onda: 'sine',
    brilho: 0.18
  },
  Publicidade: {
    descricao: 'Cama positiva procedural (ritmo leve e confiante)',
    bpm: 118,
    acordes: [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]],
    onda: 'pluck',
    brilho: 0.28
  },
  Educativo: {
    descricao: 'Cama calma e focada procedural (textura acústica suave)',
    bpm: 90,
    acordes: [[220, 277.18, 329.63], [196, 246.94, 293.66], [146.83, 185, 220], [174.61, 220, 261.63]],
    onda: 'sine',
    brilho: 0.2
  }
};

export function listarProvedoresSonic() {
  const freesoundAtivo = Boolean((process.env.FREESOUND_API_KEY || '').trim());
  const sonicHabilitado = process.env.SONIC_ENABLED !== 'false';

  return [
    {
      id: 'procedural_local',
      nome: 'Sintetizador Procedural Local (Estúdio IA)',
      tipo: 'local',
      disponivel: sonicHabilitado,
      custo: 'Gratuito (CPU local)',
      licenca: 'Original / Royalty-Free (gerado dinamicamente pelo Estúdio IA)',
      capacidades: { musica: true, sfx: true, vocal: false },
      observacao:
        'Gera arquivos WAV reais (camas musicais instrumentais simples e efeitos SFX básicos) sem depender de API externa. Não substitui trilhas vocais ou orquestrais de estúdio.'
    },
    {
      id: 'freesound',
      nome: 'Freesound API',
      tipo: 'externo',
      disponivel: freesoundAtivo,
      custo: 'Gratuito conforme limites da conta Freesound',
      licenca: 'Varia por áudio (CC0 / CC-BY — verifique atribuição exigida)',
      capacidades: { musica: false, sfx: true, vocal: false },
      observacao: freesoundAtivo
        ? 'Chave configurada no servidor. Busca e baixa previews reais licenciados.'
        : 'Opcional: defina FREESOUND_API_KEY no servidor para buscar efeitos sonoros externos.'
    }
  ];
}

function ondaTriangular(fase) {
  const f = fase / (2 * Math.PI);
  return 2 * Math.abs(2 * (f - Math.floor(f + 0.5))) - 1;
}

function criarBufferWav(amostrasFloat32, sampleRate = SAMPLE_RATE) {
  const numSamples = amostrasFloat32.length;
  const dataSize = numSamples * NUM_CHANNELS * (BIT_DEPTH / 8);
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(NUM_CHANNELS, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * NUM_CHANNELS * (BIT_DEPTH / 8), 28);
  buffer.writeUInt16LE(NUM_CHANNELS * (BIT_DEPTH / 8), 32);
  buffer.writeUInt16LE(BIT_DEPTH, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, amostrasFloat32[i]));
    buffer.writeInt16LE(Math.round(s * 32767), offset);
    offset += 2;
  }

  return buffer;
}

export function sintetizarTrilhaBuffer({ genero = 'Aventura', duracaoSegundos = 15, volume = 0.2 }) {
  const perfil = PERFIS_MUSICAIS[genero] || PERFIS_MUSICAIS.Aventura;
  const duracao = Math.min(600, Math.max(2, Number(duracaoSegundos) || 15));
  const totalSamples = Math.floor(duracao * SAMPLE_RATE);
  const amostras = new Float32Array(totalSamples);

  const duracaoAcorde = (60 / perfil.bpm) * 4; // 4 tempos por acorde
  const fadeInSamples = Math.min(totalSamples * 0.2, Math.floor(1.5 * SAMPLE_RATE));
  const fadeOutSamples = Math.min(totalSamples * 0.25, Math.floor(2.0 * SAMPLE_RATE));
  const volSeguro = Math.min(0.6, Math.max(0.05, Number(volume) || 0.2));

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const indiceAcorde = Math.floor(t / duracaoAcorde) % perfil.acordes.length;
    const tempoNoAcorde = t % duracaoAcorde;
    const acorde = perfil.acordes[indiceAcorde];

    // Envelope suave de cada acorde
    const envAcorde =
      Math.min(1, tempoNoAcorde / 0.25) *
      Math.min(1, (duracaoAcorde - tempoNoAcorde) / 0.35);

    let soma = 0;
    for (let k = 0; k < acorde.length; k++) {
      const freq = acorde[k];
      const fase = 2 * Math.PI * freq * t;
      if (perfil.onda === 'tri') {
        soma += ondaTriangular(fase) * 0.45 + Math.sin(fase) * 0.55;
      } else if (perfil.onda === 'pluck') {
        const pulso = tempoNoAcorde % (duracaoAcorde / 4);
        const envPluck = Math.exp(-pulso * 4.5);
        soma += Math.sin(fase * (k === 2 ? 2 : 1)) * envPluck * 0.9;
      } else {
        soma += Math.sin(fase);
      }
    }

    // Sub-harmônico suave + shimmer
    const bass = Math.sin(2 * Math.PI * (acorde[0] / 2) * t) * 0.45;
    const shimmer = Math.sin(2 * Math.PI * (acorde[2] * 2) * t) * perfil.brilho * Math.sin(t * 1.4);

    // Fade-in e fade-out globais
    let envGlobal = 1;
    if (i < fadeInSamples) envGlobal = i / Math.max(1, fadeInSamples);
    if (i > totalSamples - fadeOutSamples) {
      envGlobal = Math.min(envGlobal, (totalSamples - i) / Math.max(1, fadeOutSamples));
    }

    amostras[i] = ((soma / acorde.length) * 0.72 + bass * 0.28 + shimmer * 0.15) * envAcorde * envGlobal * volSeguro;
  }

  return {
    buffer: criarBufferWav(amostras),
    duracaoSegundos: duracao,
    descricao: perfil.descricao,
    sampleRate: SAMPLE_RATE
  };
}

export function sintetizarSfxBuffer(acao = 'parado') {
  const duracaoMap = {
    comemorar: 1.4,
    correr: 1.1,
    andar: 0.9,
    reagir: 0.7,
    apontar: 0.45,
    conversar: 0.4,
    parado: 0.6
  };
  const duracao = duracaoMap[acao] || 0.6;
  const totalSamples = Math.floor(duracao * SAMPLE_RATE);
  const amostras = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const progresso = i / totalSamples;
    let valor = 0;

    if (acao === 'comemorar') {
      // Arpejo ascendente alegre
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      const idx = Math.min(freqs.length - 1, Math.floor(progresso * freqs.length));
      const localT = t % (duracao / freqs.length);
      valor = Math.sin(2 * Math.PI * freqs[idx] * t) * Math.exp(-localT * 6) * 0.45;
    } else if (acao === 'correr' || acao === 'andar') {
      // Passos leves rítmicos (ruído filtrado com envelope curto)
      const periodo = acao === 'correr' ? 0.22 : 0.42;
      const localT = t % periodo;
      const ruido = Math.sin(i * 12.9898) * 43758.5453;
      const n = (ruido - Math.floor(ruido)) * 2 - 1;
      const env = Math.exp(-localT * 38);
      valor = (n * 0.4 + Math.sin(2 * Math.PI * 110 * localT) * 0.6) * env * 0.35;
    } else if (acao === 'reagir') {
      // Stinger / pop rápido
      const freq = 320 + 480 * Math.exp(-t * 8);
      valor = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 7) * 0.42;
    } else if (acao === 'apontar') {
      // Ping sutil
      valor = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 10) * 0.28;
    } else {
      // Tom ambiente suave de transição
      valor = Math.sin(2 * Math.PI * 260 * t) * Math.sin(Math.PI * progresso) * 0.16;
    }

    amostras[i] = valor;
  }

  return {
    buffer: criarBufferWav(amostras),
    duracaoSegundos: duracao,
    sampleRate: SAMPLE_RATE
  };
}

/**
 * Inspeciona um arquivo WAV real para validar cabeçalho RIFF/WAVE, duração e amplitude RMS.
 */
export async function inspecionarArquivoWav(filePath) {
  const buf = await fs.readFile(filePath);
  if (buf.length < 44) throw new Error('Arquivo WAV inválido ou truncado.');
  const riff = buf.toString('ascii', 0, 4);
  const wave = buf.toString('ascii', 8, 12);
  if (riff !== 'RIFF' || wave !== 'WAVE') {
    throw new Error('Cabeçalho WAV inválido.');
  }

  const channels = buf.readUInt16LE(22);
  const sampleRate = buf.readUInt32LE(24);
  const bitsPerSample = buf.readUInt16LE(34);
  const dataSize = buf.readUInt32LE(40);
  const bytesPerSample = bitsPerSample / 8;
  const totalSamples = Math.floor(dataSize / Math.max(1, channels * bytesPerSample));
  const duracaoSegundos = Number((totalSamples / Math.max(1, sampleRate)).toFixed(2));

  let somaQuad = 0;
  let cont = 0;
  for (let offset = 44; offset + 1 < buf.length && cont < 50000; offset += 2) {
    const s = buf.readInt16LE(offset) / 32768;
    somaQuad += s * s;
    cont++;
  }
  const rms = Number(Math.sqrt(somaQuad / Math.max(1, cont)).toFixed(5));

  return {
    valido: true,
    tamanhoBytes: buf.length,
    channels,
    sampleRate,
    bitsPerSample,
    duracaoSegundos,
    rms
  };
}

async function buscarSfxFreesound(consulta) {
  const apiKey = (process.env.FREESOUND_API_KEY || '').trim();
  if (!apiKey) return null;

  const url = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(consulta)}&fields=id,name,license,duration,previews&page_size=1&filter=duration:[0.2 TO 8]`;
  const resp = await fetch(url, {
    headers: { Authorization: `Token ${apiKey}` },
    signal: AbortSignal.timeout(10000)
  });

  if (!resp.ok) return null;
  const dados = await resp.json();
  const item = dados?.results?.[0];
  const previewUrl = item?.previews?.['preview-hq-mp3'] || item?.previews?.['preview-lq-mp3'];
  if (!previewUrl) return null;

  return {
    nome: item.name,
    licenca: item.license,
    duracaoSegundos: Number(item.duration) || 1,
    previewUrl,
    origem: 'freesound'
  };
}

/**
 * Gera os arquivos reais de trilha musical e efeitos sonoros em OUTPUT_DIR
 * e devolve clips sincronizados prontos para mixagem no Remotion (audioClips).
 */
export async function gerarPacoteSonic({
  outputDir,
  genero = 'Aventura',
  scenes = [],
  sceneDurations = [],
  incluirMusica = true,
  incluirSfx = true,
  volumeMusica = 0.18,
  volumeSfx = 0.25,
  fps = 30,
  provedor = 'procedural_local'
}) {
  if (process.env.SONIC_ENABLED === 'false' || (!incluirMusica && !incluirSfx)) {
    return {
      ativo: false,
      provedorUtilizado: null,
      custoUsd: 0,
      licenca: 'Sem áudio adicional (fallback)',
      trilha: null,
      sfx: [],
      audioClips: [],
      observacao: 'Áudio musical/SFX desativado (fallback limpo sem música).'
    };
  }

  await fs.mkdir(outputDir, { recursive: true });

  const duracoes = scenes.map((c, i) => Math.max(1, Number(sceneDurations[i] ?? c?.durationInSeconds) || 5));
  const duracaoTotal = duracoes.reduce((acc, d) => acc + d, 0) || 10;
  const stamp = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const audioClips = [];

  let trilha = null;
  if (incluirMusica) {
    const trilhaData = sintetizarTrilhaBuffer({
      genero,
      duracaoSegundos: duracaoTotal,
      volume: 0.7 // volume base normalizado; mixagem real controlada pelo clip.volume + fades
    });
    const fileName = `sonic-musica-${stamp}.wav`;
    const filePath = path.join(outputDir, fileName);
    await fs.writeFile(filePath, trilhaData.buffer);

    const duracaoFrames = Math.max(1, Math.ceil(trilhaData.duracaoSegundos * fps));
    const clip = {
      tipo: 'musica',
      src: `/videos/${fileName}`,
      fileName,
      fromFrame: 0,
      durationInFrames: duracaoFrames,
      volume: Math.min(0.45, Math.max(0.04, Number(volumeMusica) || 0.18)),
      fadeInFrames: Math.min(Math.floor(fps * 1.5), Math.floor(duracaoFrames / 4)),
      fadeOutFrames: Math.min(Math.floor(fps * 2), Math.floor(duracaoFrames / 4))
    };
    audioClips.push(clip);

    trilha = {
      fileName,
      audioUrl: `/videos/${fileName}`,
      tamanhoBytes: trilhaData.buffer.length,
      duracaoSegundos: trilhaData.duracaoSegundos,
      descricao: trilhaData.descricao,
      volume: clip.volume,
      licenca: 'Original / Royalty-Free (síntese procedural Estúdio IA)',
      provedor: 'procedural_local'
    };
  }

  const sfxLista = [];
  if (incluirSfx && scenes.length) {
    let cursorSegundos = 0;

    for (let i = 0; i < scenes.length; i++) {
      const cena = scenes[i];
      const acao = cena?.action || 'parado';
      const usarEfeito = ['correr', 'comemorar', 'reagir', 'andar', 'apontar'].includes(acao);

      if (usarEfeito) {
        let infoExterna = null;
        if (provedor === 'freesound') {
          infoExterna = await buscarSfxFreesound(
            acao === 'correr' ? 'footsteps run' : acao === 'comemorar' ? 'applause chime' : acao === 'andar' ? 'footsteps walk' : 'pop whoosh'
          ).catch(() => null);
        }

        if (infoExterna?.previewUrl) {
          const fileName = `sonic-sfx-c${i + 1}-${stamp}.mp3`;
          const respAudio = await fetch(infoExterna.previewUrl, {
            signal: AbortSignal.timeout(15000)
          }).catch(() => null);
          if (respAudio?.ok) {
            const buf = Buffer.from(await respAudio.arrayBuffer());
            await fs.writeFile(path.join(outputDir, fileName), buf);
            const durFrames = Math.max(1, Math.ceil(Math.min(infoExterna.duracaoSegundos, duracoes[i]) * fps));
            audioClips.push({
              tipo: 'sfx',
              src: `/videos/${fileName}`,
              fileName,
              fromFrame: Math.floor(cursorSegundos * fps),
              durationInFrames: durFrames,
              volume: Math.min(0.6, Math.max(0.05, Number(volumeSfx) || 0.25)),
              fadeInFrames: Math.min(6, durFrames),
              fadeOutFrames: Math.min(12, durFrames)
            });
            sfxLista.push({
              cena: i + 1,
              acao,
              fileName,
              audioUrl: `/videos/${fileName}`,
              inicioSegundos: Number(cursorSegundos.toFixed(2)),
              duracaoSegundos: Number(infoExterna.duracaoSegundos.toFixed(2)),
              licenca: infoExterna.licenca,
              provedor: 'freesound',
              nomeOriginal: infoExterna.nome
            });
            cursorSegundos += duracoes[i];
            continue;
          }
        }

        // Fallback garantido: sintetizador local WAV
        const sfxData = sintetizarSfxBuffer(acao);
        const fileName = `sonic-sfx-c${i + 1}-${stamp}.wav`;
        await fs.writeFile(path.join(outputDir, fileName), sfxData.buffer);

        const durFrames = Math.max(1, Math.ceil(sfxData.duracaoSegundos * fps));
        audioClips.push({
          tipo: 'sfx',
          src: `/videos/${fileName}`,
          fileName,
          fromFrame: Math.floor(cursorSegundos * fps),
          durationInFrames: durFrames,
          volume: Math.min(0.6, Math.max(0.05, Number(volumeSfx) || 0.25)),
          fadeInFrames: Math.min(4, durFrames),
          fadeOutFrames: Math.min(8, durFrames)
        });

        sfxLista.push({
          cena: i + 1,
          acao,
          fileName,
          audioUrl: `/videos/${fileName}`,
          tamanhoBytes: sfxData.buffer.length,
          inicioSegundos: Number(cursorSegundos.toFixed(2)),
          duracaoSegundos: sfxData.duracaoSegundos,
          licenca: 'Original / Royalty-Free (síntese procedural Estúdio IA)',
          provedor: 'procedural_local'
        });
      }

      cursorSegundos += duracoes[i];
    }
  }

  return {
    ativo: Boolean(trilha || sfxLista.length),
    provedorUtilizado: sfxLista.some(s => s.provedor === 'freesound') ? 'hibrido(procedural_local+freesound)' : 'procedural_local',
    custoUsd: 0,
    licenca: 'Original / Royalty-Free (verifique licenças individuais caso use Freesound)',
    trilha,
    sfx: sfxLista,
    audioClips,
    observacao:
      'Arquivos reais WAV gerados localmente (cama musical instrumental procedural + SFX básicos). Não substitui música vocal/orquestral de estúdio.'
  };
}

/**
 * Converte buffer WAV PCM 16-bit mono (22050 Hz) para WAV PCM 16-bit estéreo 44100 Hz
 * com interpolação linear e abertura estéreo sutil, sem dependências externas.
 */
export function converterWavMonoParaEstereo44k(wavBuffer) {
  if (!Buffer.isBuffer(wavBuffer) || wavBuffer.length < 44) {
    throw new Error('Buffer WAV inválido para conversão 44,1 kHz estéreo.');
  }
  const origRate = wavBuffer.readUInt32LE(24) || SAMPLE_RATE;
  const origChannels = wavBuffer.readUInt16LE(22) || 1;
  const origDataSize = wavBuffer.readUInt32LE(40);
  const bytesPerSample = 2;
  const origFrames = Math.floor(Math.min(origDataSize, wavBuffer.length - 44) / (origChannels * bytesPerSample));

  const targetRate = 44100;
  const targetChannels = 2;
  const targetFrames = Math.max(1, Math.round((origFrames / origRate) * targetRate));
  const dataSize = targetFrames * targetChannels * bytesPerSample;
  const out = Buffer.alloc(44 + dataSize);

  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(targetChannels, 22);
  out.writeUInt32LE(targetRate, 24);
  out.writeUInt32LE(targetRate * targetChannels * bytesPerSample, 28);
  out.writeUInt16LE(targetChannels * bytesPerSample, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(dataSize, 40);

  const lerAmostra = frameIdx => {
    const clamped = Math.max(0, Math.min(origFrames - 1, frameIdx));
    return wavBuffer.readInt16LE(44 + clamped * origChannels * bytesPerSample);
  };

  for (let i = 0; i < targetFrames; i += 1) {
    const pos = (i * (origFrames - 1)) / Math.max(1, targetFrames - 1);
    const idx0 = Math.floor(pos);
    const frac = pos - idx0;
    const s0 = lerAmostra(idx0);
    const s1 = lerAmostra(idx0 + 1);
    const left = Math.round(s0 + (s1 - s0) * frac);
    // Micro-atraso de 12 amostras (~0,27 ms) no canal direito para sensação estéreo suave
    const sR = i >= 12 ? out.readInt16LE(44 + (i - 12) * 4) : left;
    const right = Math.max(-32768, Math.min(32767, Math.round(left * 0.72 + sR * 0.28)));
    out.writeInt16LE(Math.max(-32768, Math.min(32767, left)), 44 + i * 4);
    out.writeInt16LE(right, 44 + i * 4 + 2);
  }

  return out;
}
