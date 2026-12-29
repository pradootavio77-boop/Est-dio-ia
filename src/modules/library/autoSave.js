// Equipe 11 — Biblioteca e Experiência do Cliente
// Salvamento automático isolado por usuário com versionamento de rascunhos.

const PREFIXO = 'motion_studio_draft_v1';

export function chaveRascunhoUsuario(userId, projectId = 'default') {
  const u = String(userId || 'local').replace(/[^a-zA-Z0-9_-]/g, '_');
  const p = String(projectId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${PREFIXO}:${u}:${p}`;
}

export function criarRascunhoVersionado(dados, { versaoAnterior = 0, userId = 'local', projectId = 'default' } = {}) {
  return {
    schemaVersion: 1,
    userId: String(userId || 'local'),
    projectId: String(projectId || 'default'),
    revision: Number(versaoAnterior) + 1,
    savedAt: new Date().toISOString(),
    data: structuredClone(dados || {})
  };
}

export function salvarRascunhoLocal(storage, userId, projectId, dados) {
  if (!storage || typeof storage.setItem !== 'function' || typeof storage.getItem !== 'function') {
    return null;
  }
  const chave = chaveRascunhoUsuario(userId, projectId);
  let anterior = 0;
  try {
    const raw = storage.getItem(chave);
    if (raw) anterior = Number(JSON.parse(raw)?.revision) || 0;
  } catch {
    anterior = 0;
  }
  const rascunho = criarRascunhoVersionado(dados, { versaoAnterior: anterior, userId, projectId });
  storage.setItem(chave, JSON.stringify(rascunho));
  return rascunho;
}

export function carregarRascunhoLocal(storage, userId, projectId) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(chaveRascunhoUsuario(userId, projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (String(parsed?.userId) !== String(userId || 'local')) return null;
    return parsed;
  } catch {
    return null;
  }
}
