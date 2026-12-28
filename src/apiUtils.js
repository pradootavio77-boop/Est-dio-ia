// Utilitários puros de comunicação entre o frontend e o backend do Estúdio IA.
// Evitam que uma resposta HTML (ex.: fallback da SPA em hospedagem estática ou
// página de erro de proxy) seja tratada como JSON ou como áudio/vídeo válido.

export const MENSAGEM_RESPOSTA_HTML =
  'O servidor respondeu com uma página HTML em vez de dados da API. ' +
  'Verifique se VITE_VOICE_API_URL aponta para o backend do Estúdio IA (não para o site estático).';

export function pareceHtml(texto, contentType = '') {
  const tipo = String(contentType || '').toLowerCase();
  if (tipo.includes('text/html') || tipo.includes('application/xhtml+xml')) return true;
  return /^\s*<(?:!doctype|html|head|body)\b/i.test(String(texto || ''));
}

export function mensagemDeErro(dados, status = 0) {
  if (dados && typeof dados === 'object') {
    const candidatas = [
      dados.mensagem,
      dados.erro,
      typeof dados.error === 'string' ? dados.error : dados.error?.message,
      dados.message
    ];
    const mensagem = candidatas.find(valor => typeof valor === 'string' && valor.trim());
    if (mensagem) return mensagem.trim();
  }

  const codigo = Number(status) || 0;
  if (codigo === 400) return 'Os dados enviados não são válidos. Revise e tente novamente.';
  if (codigo === 401) return 'Sua sessão expirou. Entre novamente no Estúdio IA.';
  if (codigo === 403) return 'Você não tem permissão para realizar esta ação.';
  if (codigo === 404) return 'Recurso não encontrado no servidor.';
  if (codigo === 413) return 'O conteúdo enviado é grande demais para o servidor.';
  if (codigo === 429) return 'Muitas solicitações em pouco tempo. Aguarde e tente novamente.';
  if (codigo >= 500) return 'O servidor encontrou um erro interno. Tente novamente.';
  return `O servidor não concluiu a solicitação (HTTP ${codigo || 'desconhecido'}).`;
}

export async function lerRespostaJson(resposta) {
  const texto = await resposta.text();
  const contentType = resposta.headers?.get?.('content-type') || '';

  if (!texto) return {};

  try {
    return JSON.parse(texto);
  } catch {
    if (pareceHtml(texto, contentType)) {
      throw new Error(MENSAGEM_RESPOSTA_HTML);
    }
    throw new Error('O servidor respondeu em um formato inesperado.');
  }
}

export function validarTipoMidia(resposta, tipoEsperado, mensagem = '') {
  const contentType = String(resposta.headers?.get?.('content-type') || '')
    .toLowerCase()
    .split(';')[0]
    .trim();
  const esperado = String(tipoEsperado || '').toLowerCase();

  const aceito =
    contentType.startsWith(`${esperado}/`) ||
    contentType === 'application/octet-stream';

  if (aceito) return;

  if (contentType.includes('text/html')) {
    throw new Error(MENSAGEM_RESPOSTA_HTML);
  }

  throw new Error(
    mensagem ||
    `O servidor não retornou um arquivo ${esperado || 'de mídia'} válido.`
  );
}
