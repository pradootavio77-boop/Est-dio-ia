// Ciclos 251-270 — Contrato de Rate Limiting Distribuído (Redis/Valkey opcional + fallback em memória)

export function criarStoreRateLimitDistribuido({
  redisClient = null,
  prefixo = 'ms:rl:',
  agora = () => Date.now()
} = {}) {
  const memoria = new Map();
  const modo = redisClient && typeof redisClient.incr === 'function' ? 'redis' : 'memoria';

  async function consumir(chave, { limite = 60, janelaMs = 60_000 } = {}) {
    const id = `${prefixo}${String(chave || 'anon').slice(0, 120)}`;
    const max = Math.max(1, Number(limite) || 60);
    const janela = Math.max(1_000, Number(janelaMs) || 60_000);

    if (modo === 'redis') {
      const ttlSeg = Math.ceil(janela / 1000);
      const total = await redisClient.incr(id);
      if (total === 1 && typeof redisClient.expire === 'function') {
        await redisClient.expire(id, ttlSeg);
      }
      const restante = Math.max(0, max - total);
      return {
        permitido: total <= max,
        total,
        restante,
        retryAfterSeg: total > max ? ttlSeg : 0,
        modo
      };
    }

    const t = agora();
    const atual = memoria.get(id);
    if (!atual || atual.expiraEm <= t) {
      const novo = { total: 1, expiraEm: t + janela };
      memoria.set(id, novo);
      return {
        permitido: true,
        total: 1,
        restante: Math.max(0, max - 1),
        retryAfterSeg: 0,
        modo
      };
    }

    atual.total += 1;
    const permitido = atual.total <= max;
    const retryAfterSeg = permitido ? 0 : Math.max(1, Math.ceil((atual.expiraEm - t) / 1000));
    return {
      permitido,
      total: atual.total,
      restante: Math.max(0, max - atual.total),
      retryAfterSeg,
      modo
    };
  }

  function diagnosticar() {
    return {
      modo,
      compartilhadoEntreWorkers: modo === 'redis',
      dependenciaExterna: modo === 'redis' ? null : 'REDIS_URL / Valkey não configurado; operando em memória local.'
    };
  }

  return { consumir, diagnosticar, modo };
}
