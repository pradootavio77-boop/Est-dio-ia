// Middleware leve de rate limit em memória por rota (sem dependências externas).
// Em produção com múltiplas instâncias, substitua o store interno por Redis/Upstash
// ou edge rate limit mantendo a mesma assinatura e cabeçalhos HTTP.

export const LIMITES_RATE_PADRAO = {
  direcao: { max: 20, windowMs: 60_000 },
  qualidade: { max: 30, windowMs: 60_000 },
  legendas: { max: 30, windowMs: 60_000 },
  planoAgentes: { max: 20, windowMs: 60_000 },
  renderJobs: { max: 15, windowMs: 60_000 },
  renderSync: { max: 10, windowMs: 60_000 },
  agentesExec: { max: 10, windowMs: 60_000 },
  voz: { max: 20, windowMs: 60_000 },
  sonic: { max: 20, windowMs: 60_000 }
};

export function lerLimitePositivo(valorEnv, fallback) {
  const num = Number(valorEnv);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : fallback;
}

export function obterIdentificadorCliente(req) {
  if (req?.usuarioId) {
    return `u:${String(req.usuarioId)}`;
  }
  const forwarded = req?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const primeiro = forwarded.split(',')[0].trim();
    if (primeiro) return `ip:${primeiro}`;
  }
  const ip = req?.ip || req?.socket?.remoteAddress || 'desconhecido';
  return `ip:${String(ip)}`;
}

/**
 * Cria um middleware Express de rate limit por janela fixa com cabeçalhos padrão.
 */
export function criarRateLimiter({
  nome = 'global',
  max = 30,
  windowMs = 60_000,
  chaveFn = obterIdentificadorCliente,
  agoraFn = () => Date.now(),
  maxEntradas = 5000
} = {}) {
  const limite = Math.max(1, Math.floor(Number(max) || 30));
  const janela = Math.max(1000, Math.floor(Number(windowMs) || 60_000));
  const baldes = new Map();
  let ultimaLimpeza = agoraFn();

  function limparExpirados(agora) {
    if (agora - ultimaLimpeza < janela && baldes.size < maxEntradas) return;
    ultimaLimpeza = agora;
    for (const [k, entry] of baldes.entries()) {
      if (agora >= entry.resetAt) baldes.delete(k);
    }
    // Proteção extra contra crescimento ilimitado de memória sob ataque de IPs aleatórios.
    if (baldes.size > maxEntradas) {
      const excesso = baldes.size - maxEntradas;
      let removidos = 0;
      for (const k of baldes.keys()) {
        baldes.delete(k);
        removidos += 1;
        if (removidos >= excesso) break;
      }
    }
  }

  function middleware(req, res, next) {
    const agora = agoraFn();
    limparExpirados(agora);

    const cliente = String(chaveFn(req) || 'ip:desconhecido');
    const chave = `${nome}:${cliente}`;
    let entry = baldes.get(chave);

    if (!entry || agora >= entry.resetAt) {
      entry = { count: 0, resetAt: agora + janela };
      baldes.set(chave, entry);
    }

    entry.count += 1;
    const restante = Math.max(0, limite - entry.count);
    const resetSegundos = Math.ceil(Math.max(0, entry.resetAt - agora) / 1000);

    res.setHeader('X-RateLimit-Limit', String(limite));
    res.setHeader('X-RateLimit-Remaining', String(restante));
    res.setHeader('X-RateLimit-Reset', String(resetSegundos));

    if (entry.count > limite) {
      res.setHeader('Retry-After', String(Math.max(1, resetSegundos)));
      return res.status(429).json({
        sucesso: false,
        codigo: 'RATE_LIMIT_EXCEEDED',
        rota: nome,
        retryAfterSegundos: Math.max(1, resetSegundos),
        mensagem: `Limite de requisições excedido para ${nome}. Aguarde ${Math.max(1, resetSegundos)}s e tente novamente.`
      });
    }

    return next();
  }

  middleware._tamanhoBaldes = () => baldes.size;
  middleware._resetar = () => baldes.clear();
  return middleware;
}
