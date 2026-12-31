// Serviço resiliente de narração (TTS) com custo $0 de API.
// Ordem de tentativa (sem simular áudio falso):
// 1. EdgeTTS (gratuito via rede, quando acessível)
// 2. Piper TTS local (offline, gratuito e ilimitado, se PIPER_BIN e PIPER_MODEL existirem)
// 3. Áudio gravado/enviado pelo próprio cliente (audioUsuarioPath)
// 4. Retorno honesto { ok: false, tentativas, aviso } para manter música/SFX + legendas.

import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

async function arquivoExiste(caminho) {
  if (!caminho) return false;
  try {
    const st = await fs.stat(caminho);
    return st.isFile() && st.size > 0;
  } catch {
    return false;
  }
}

async function tentarEdgeTts({ texto, outputPath, voice = 'pt-BR-AntonioNeural', lang = 'pt-BR', timeoutMs = 15000 }) {
  const { EdgeTTS } = await import('node-edge-tts');
  const tts = new EdgeTTS({
    voice,
    lang,
    outputFormat: 'audio-24khz-48kbitrate-mono-mp3'
  });
  await Promise.race([
    tts.ttsPromise(texto, outputPath),
    new Promise((_, rej) => setTimeout(() => rej(new Error('EdgeTTS timeout')), timeoutMs))
  ]);
  const st = await fs.stat(outputPath);
  if (!st.size) throw new Error('EdgeTTS gerou arquivo vazio.');
  return { outputPath, formato: 'mp3', tamanhoBytes: st.size };
}

async function tentarPiperLocal({ texto, outputPath, piperBin, piperModel }) {
  if (!piperBin || !piperModel) {
    throw new Error('Piper local não configurado (PIPER_BIN/PIPER_MODEL).');
  }
  const existeBin = await arquivoExiste(piperBin);
  const existeModel = await arquivoExiste(piperModel);
  if (!existeBin || !existeModel) {
    throw new Error('Executável ou modelo do Piper não encontrado no servidor.');
  }
  await execFileAsync(piperBin, ['--model', piperModel, '--output_file', outputPath], {
    input: texto,
    timeout: 30000
  });
  const st = await fs.stat(outputPath);
  if (!st.size) throw new Error('Piper gerou arquivo vazio.');
  return { outputPath, formato: 'wav', tamanhoBytes: st.size };
}

export async function gerarNarracaoComFallback({
  texto = '',
  outputDir = '',
  fileBase = `voz-${Date.now()}`,
  voice = 'pt-BR-AntonioNeural',
  lang = 'pt-BR',
  audioUsuarioPath = '',
  piperBin = process.env.PIPER_BIN || '',
  piperModel = process.env.PIPER_MODEL || '',
  edgeExecutor = tentarEdgeTts,
  piperExecutor = tentarPiperLocal
} = {}) {
  const textoLimpo = String(texto || '').trim();
  if (!textoLimpo && !audioUsuarioPath) {
    return {
      ok: false,
      provedor: null,
      fallbackUsado: false,
      tentativas: [],
      aviso: 'Nenhum texto ou áudio fornecido para narração.'
    };
  }

  if (outputDir) {
    await fs.mkdir(outputDir, { recursive: true });
  }

  const tentativas = [];

  // 1. EdgeTTS
  if (textoLimpo) {
    const mp3Path = outputDir ? path.join(outputDir, `${fileBase}.mp3`) : `${fileBase}.mp3`;
    try {
      const r = await edgeExecutor({ texto: textoLimpo, outputPath: mp3Path, voice, lang });
      return {
        ok: true,
        provedor: 'edge_tts',
        fallbackUsado: false,
        outputPath: r.outputPath || mp3Path,
        formato: r.formato || 'mp3',
        tamanhoBytes: r.tamanhoBytes || 0,
        tentativas
      };
    } catch (erro) {
      tentativas.push({ provedor: 'edge_tts', erro: String(erro?.message || erro) });
    }
  }

  // 2. Piper TTS local (offline e ilimitado)
  if (textoLimpo) {
    const wavPath = outputDir ? path.join(outputDir, `${fileBase}-piper.wav`) : `${fileBase}-piper.wav`;
    try {
      const r = await piperExecutor({ texto: textoLimpo, outputPath: wavPath, piperBin, piperModel });
      return {
        ok: true,
        provedor: 'piper_local',
        fallbackUsado: true,
        outputPath: r.outputPath || wavPath,
        formato: r.formato || 'wav',
        tamanhoBytes: r.tamanhoBytes || 0,
        tentativas
      };
    } catch (erro) {
      tentativas.push({ provedor: 'piper_local', erro: String(erro?.message || erro) });
    }
  }

  // 3. Áudio real enviado/gravado pelo cliente
  if (audioUsuarioPath && await arquivoExiste(audioUsuarioPath)) {
    const st = await fs.stat(audioUsuarioPath);
    return {
      ok: true,
      provedor: 'usuario_upload',
      fallbackUsado: tentativas.length > 0,
      outputPath: audioUsuarioPath,
      formato: path.extname(audioUsuarioPath).replace('.', '').toLowerCase() || 'wav',
      tamanhoBytes: st.size,
      tentativas
    };
  }

  // 4. Fallback honesto (sem simular voz falsa)
  return {
    ok: false,
    provedor: null,
    fallbackUsado: true,
    outputPath: null,
    formato: null,
    tamanhoBytes: 0,
    tentativas,
    aviso: 'Narração por voz indisponível no momento; o vídeo seguirá com música/SFX Sonic e legendas.'
  };
}

export const VOZES_PT_BR_RECOMENDADAS = [
  { id: 'pt-BR-AntonioNeural', nome: 'Antonio (PT-BR)', genero: 'masculina', provedor: 'edge_tts' },
  { id: 'pt-BR-FranciscaNeural', nome: 'Francisca (PT-BR)', genero: 'feminina', provedor: 'edge_tts' },
  { id: 'pt-BR-ThalitaNeural', nome: 'Thalita (PT-BR)', genero: 'feminina', provedor: 'edge_tts' }
];

export async function diagnosticarProvedoresTts({
  piperBin = process.env.PIPER_BIN || '',
  piperModel = process.env.PIPER_MODEL || ''
} = {}) {
  const piperBinOk = await arquivoExiste(piperBin);
  const piperModelOk = await arquivoExiste(piperModel);
  const piperPronto = piperBinOk && piperModelOk;

  return {
    piperLocal: {
      disponivel: piperPronto,
      binConfigurado: Boolean(piperBin),
      modeloConfigurado: Boolean(piperModel),
      binEncontrado: piperBinOk,
      modeloEncontrado: piperModelOk,
      motivo: piperPronto
        ? 'Piper local pronto para narração offline gratuita.'
        : 'Defina PIPER_BIN e PIPER_MODEL apontando para arquivos válidos para TTS offline.'
    },
    edgeTts: {
      instalado: true,
      requerRede: true,
      aviso: 'Gratuito via rede externa; sujeito a bloqueios 502/rate limit em ambientes restritos.'
    },
    uploadUsuario: {
      disponivel: true,
      aviso: 'Sempre disponível como fallback real com áudio gravado ou enviado.'
    },
    vozesPtBr: VOZES_PT_BR_RECOMENDADAS
  };
}
