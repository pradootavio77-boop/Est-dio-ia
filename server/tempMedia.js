import fs from 'node:fs/promises';
import path from 'node:path';

// Remove um arquivo temporário (por exemplo, áudio TTS) e libera a posse
// registrada em memória quando a geração falha no meio do caminho.
export async function removerMidiaTemporaria({
  outputDir,
  temporaryMediaOwners,
  nomeArquivo
} = {}) {
  if (!nomeArquivo || typeof nomeArquivo !== 'string') return false;

  const nomeSeguro = path.basename(nomeArquivo);
  if (temporaryMediaOwners && typeof temporaryMediaOwners.delete === 'function') {
    temporaryMediaOwners.delete(nomeArquivo);
    temporaryMediaOwners.delete(nomeSeguro);
  }

  if (!outputDir) return false;

  try {
    await fs.unlink(path.join(outputDir, nomeSeguro));
    return true;
  } catch {
    // O arquivo pode não ter sido criado antes da falha.
    return false;
  }
}
