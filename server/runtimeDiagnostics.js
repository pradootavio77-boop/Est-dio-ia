import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

function comandoDisponivel(cmd, args = ['--version']) {
  try {
    const res = spawnSync(cmd, args, {
      stdio: 'ignore',
      timeout: 3000
    });
    return res.status === 0;
  } catch {
    return false;
  }
}

function executavelExiste(caminho) {
  if (!caminho) return false;
  try {
    fs.accessSync(caminho, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function detectarAmbienteRender(env = process.env, opcoes = {}) {
  const checarComando = opcoes.comandoDisponivel || comandoDisponivel;
  const checarArquivo = opcoes.executavelExiste || executavelExiste;

  const caminhoConfigurado = String(env.REMOTION_BROWSER_EXECUTABLE || '').trim();
  const chromiumConfigurado = Boolean(caminhoConfigurado);

  let chromiumDisponivel = false;
  if (chromiumConfigurado) {
    chromiumDisponivel = checarArquivo(caminhoConfigurado);
  } else {
    chromiumDisponivel =
      checarArquivo('/usr/bin/chromium') ||
      checarArquivo('/usr/bin/chromium-browser') ||
      checarArquivo('/usr/bin/google-chrome') ||
      checarComando('chromium', ['--version']) ||
      checarComando('chromium-browser', ['--version']) ||
      checarComando('google-chrome', ['--version']);
  }

  const ffmpegDisponivel = checarComando('ffmpeg', ['-version']);

  return {
    node: process.version,
    ffmpegDisponivel,
    chromiumDisponivel,
    chromiumConfigurado
  };
}
