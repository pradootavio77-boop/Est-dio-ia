// Parte F — Perfis de Exportação (720p/1080p, FPS configurável e validação ffprobe)

export const PERFIS_EXPORTACAO = {
  economico_720p: { id: 'economico_720p', label: 'Econômico 720p (16:9)', width: 1280, height: 720, codec: 'h264', audioCodec: 'aac', bitrateKbps: 3500 },
  fullhd_1080p: { id: 'fullhd_1080p', label: 'Full HD 1080p (16:9)', width: 1920, height: 1080, codec: 'h264', audioCodec: 'aac', bitrateKbps: 8000 },
  vertical_1080p: { id: 'vertical_1080p', label: 'Vertical 1080p (9:16)', width: 1080, height: 1920, codec: 'h264', audioCodec: 'aac', bitrateKbps: 8000 },
  quadrado_1080p: { id: 'quadrado_1080p', label: 'Quadrado 1080p (1:1)', width: 1080, height: 1080, codec: 'h264', audioCodec: 'aac', bitrateKbps: 6500 }
};

export const FPS_SUPORTADOS = [24, 30, 60];

export function resolverPerfilExportacao({
  perfilId = 'fullhd_1080p',
  fps = 30,
  duracaoSeg = 60
} = {}) {
  const base = PERFIS_EXPORTACAO[perfilId] || PERFIS_EXPORTACAO.fullhd_1080p;
  const fpsValido = FPS_SUPORTADOS.includes(Number(fps)) ? Number(fps) : 30;
  const dur = Math.max(1, Number(duracaoSeg) || 60);
  const tamanhoEstimadoBytes = Math.round(((base.bitrateKbps * 1000) / 8) * dur);

  return {
    ...base,
    fps: fpsValido,
    duracaoSeg: dur,
    framesTotais: Math.round(dur * fpsValido),
    tamanhoEstimadoMb: Number((tamanhoEstimadoBytes / (1024 * 1024)).toFixed(2)),
    extensao: 'mp4'
  };
}

export function validarSaidaFfprobe(probe = {}, perfil = PERFIS_EXPORTACAO.fullhd_1080p) {
  const motivos = [];
  if (Number(probe.width) !== perfil.width || Number(probe.height) !== perfil.height) {
    motivos.push(`Resolução divergente: esperado ${perfil.width}x${perfil.height}.`);
  }
  if (!probe.temAudio) {
    motivos.push('Trilha de áudio ausente.');
  }
  if (Number(probe.duracaoSeg || 0) <= 0) {
    motivos.push('Duração inválida.');
  }
  return { valido: motivos.length === 0, motivos };
}

// Etapa 9 — Validação unificada de exportação (MP4 servidor vs WebM navegador gratuito)
export const FORMATOS_EXPORTACAO = ['mp4', 'webm'];

export function validarConfiguracaoExportacao({
  perfilId = 'fullhd_1080p',
  formato = 'webm',
  fps = 30,
  duracaoSeg = 60
} = {}) {
  const fmt = FORMATOS_EXPORTACAO.includes(String(formato || '').toLowerCase())
    ? String(formato).toLowerCase()
    : 'webm';
  const resolvido = resolverPerfilExportacao({ perfilId, fps, duracaoSeg });
  const avisos = [];
  if (fmt === 'mp4') {
    avisos.push('MP4 requer o backend Node/FFmpeg publicado e configurado em VITE_VOICE_API_URL.');
  } else {
    avisos.push('WebM roda gratuitamente no navegador (MediaRecorder), sem consumir cota do servidor.');
  }
  return {
    ...resolvido,
    extensao: fmt,
    formato: fmt,
    execucaoLocalGratuita: fmt === 'webm',
    avisos
  };
}
