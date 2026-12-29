// Departamento 30 — Auditor Real de Qualidade MP4 (FFprobe + FFmpeg)
// Inspeciona duração, resolução, FPS, codecs, presença de áudio e quadros pretos.

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';

const execFileAsync = promisify(execFile);

export async function auditarArquivoMp4(filePath, { verificarQuadrosPretos = true } = {}) {
  if (!filePath || !existsSync(filePath)) {
    throw new Error(`Arquivo MP4 não encontrado: ${filePath}`);
  }

  const { stdout: probeOut } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    filePath
  ]);

  const info = JSON.parse(probeOut || '{}');
  const streams = Array.isArray(info.streams) ? info.streams : [];
  const video = streams.find(s => s.codec_type === 'video') || null;
  const audio = streams.find(s => s.codec_type === 'audio') || null;

  const parseFps = str => {
    const [num, den] = String(str || '0/1').split('/').map(Number);
    return den > 0 ? Number((num / den).toFixed(2)) : 0;
  };

  let blackFramesCount = null;
  if (verificarQuadrosPretos) {
    const { stderr } = await execFileAsync('ffmpeg', [
      '-i', filePath,
      '-vf', 'blackdetect=d=0.04:pix_th=0.05',
      '-an',
      '-f', 'null',
      '-'
    ], { maxBuffer: 8 * 1024 * 1024 });
    const hits = String(stderr || '').match(/black_start:/g);
    blackFramesCount = hits ? hits.length : 0;
  }

  const duracaoSeg = Number(Number(info.format?.duration || 0).toFixed(3));
  const tamanhoBytes = Number(info.format?.size || 0);

  return {
    ok: Boolean(video) && duracaoSeg > 0 && (blackFramesCount === null || blackFramesCount === 0),
    duracaoSeg,
    tamanhoBytes,
    video: video ? {
      codec: video.codec_name,
      width: video.width,
      height: video.height,
      fps: parseFps(video.r_frame_rate),
      pixFmt: video.pix_fmt
    } : null,
    audio: audio ? {
      codec: audio.codec_name,
      sampleRate: Number(audio.sample_rate) || 0,
      channels: audio.channels || 0
    } : null,
    quadrosPretosDetectados: blackFramesCount
  };
}
