// Ciclo 18 — Registro Estruturado de Auditoria SaaS (sem vazar segredos)

const CAMPOS_SENSIVEIS = ['apikey', 'api_key', 'token', 'secret', 'password', 'senha', 'authorization', 'encryptedkey'];

function sanitizarObjeto(obj = {}) {
  const limpo = {};
  for (const [k, v] of Object.entries(obj || {})) {
    const keyLower = k.toLowerCase();
    if (CAMPOS_SENSIVEIS.some(s => keyLower.includes(s))) {
      limpo[k] = '[REDACTED]';
    } else {
      limpo[k] = v;
    }
  }
  return limpo;
}

export function criarRegistroAuditoria({ userId = null, acao = '', recurso = '', detalhes = {} } = {}) {
  if (!acao) throw new Error('Ação de auditoria é obrigatória.');
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId: userId ? String(userId) : null,
    acao: String(acao),
    recurso: String(recurso || 'sistema'),
    detalhes: sanitizarObjeto(detalhes),
    criadoEm: new Date().toISOString()
  };
}

export function filtrarAuditoriaPorUsuario(registros = [], userId) {
  const id = String(userId || '');
  if (!id) return [];
  return (Array.isArray(registros) ? registros : []).filter(r => r.userId === id);
}
