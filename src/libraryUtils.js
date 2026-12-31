// Utilidades puras da biblioteca de vídeos (testáveis sem navegador).

export function nomeArquivoDownload(titulo, extensao = 'mp4') {
  const base = String(titulo || 'video')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 80)
    .trim() || 'video';

  const ext = String(extensao || 'mp4').replace(/^\.+/, '').replace(/[^a-zA-Z0-9]/g, '') || 'mp4';
  return `${base}.${ext}`;
}

// Um vídeo renderizado no servidor é baixado para a biblioteca local e também
// aparece em videos_finais. Evita mostrar o mesmo render duas vezes na tela.
export function filtrarNuvemDuplicada(videosNuvem = [], videosLocais = []) {
  const idsLocais = new Set();

  for (const video of videosLocais || []) {
    const id = video?.renderJobId || video?.render_job_id;
    if (id) idsLocais.add(String(id));
  }

  return (videosNuvem || []).filter(video => {
    const id = video?.renderJobId || video?.render_job_id;
    return Boolean(id) && !idsLocais.has(String(id));
  });
}
