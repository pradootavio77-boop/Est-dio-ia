import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { criarRateLimiter } from '../server/middleware/rateLimit.js';
import { createQuotaStore } from '../server/quotaStore.js';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';

function criarMockRes() {
  const headers = {};
  let statusCode = 200;
  let body = null;
  return {
    setHeader(k, v) { headers[k.toLowerCase()] = v; },
    status(code) { statusCode = code; return this; },
    json(payload) { body = payload; return this; },
    get statusCode() { return statusCode; },
    get body() { return body; },
    headers
  };
}

test('criarRateLimiter bloqueia excesso com 429, Retry-After e reseta após janela', () => {
  let agora = 1_000_000;
  const limiter = criarRateLimiter({ nome: 'teste_rota', max: 2, windowMs: 10_000, agoraFn: () => agora });

  const reqA = { headers: { 'x-forwarded-for': '203.0.113.10' } };
  const reqB = { headers: { 'x-forwarded-for': '203.0.113.20' } };

  let nextCount = 0;
  const res1 = criarMockRes();
  limiter(reqA, res1, () => { nextCount += 1; });
  assert.equal(nextCount, 1);
  assert.equal(res1.headers['x-ratelimit-limit'], '2');
  assert.equal(res1.headers['x-ratelimit-remaining'], '1');

  const res2 = criarMockRes();
  limiter(reqA, res2, () => { nextCount += 1; });
  assert.equal(nextCount, 2);
  assert.equal(res2.headers['x-ratelimit-remaining'], '0');

  const res3 = criarMockRes();
  limiter(reqA, res3, () => { nextCount += 1; });
  assert.equal(nextCount, 2);
  assert.equal(res3.statusCode, 429);
  assert.equal(res3.body?.codigo, 'RATE_LIMIT_EXCEEDED');
  assert.ok(Number(res3.headers['retry-after']) >= 1);

  // Outro IP continua liberado
  const resB = criarMockRes();
  limiter(reqB, resB, () => { nextCount += 1; });
  assert.equal(nextCount, 3);

  // Após expirar a janela, reqA volta a ser liberado
  agora += 10_500;
  const res4 = criarMockRes();
  limiter(reqA, res4, () => { nextCount += 1; });
  assert.equal(nextCount, 4);
  assert.equal(res4.headers['x-ratelimit-remaining'], '1');
});

test('createQuotaStore persiste e isola cotas por usuário via Supabase', async () => {
  const tabela = new Map();
  const mockSupabase = {
    from() {
      const filtros = {};
      const chain = {
        select() { return chain; },
        eq(k, v) { filtros[k] = v; return chain; },
        async maybeSingle() {
          const row = tabela.get(`${filtros.user_id}:${filtros.dia}`) || null;
          return { data: row, error: null };
        }
      };
      return chain;
    },
    async rpc(fn, params) {
      assert.equal(fn, 'incrementar_cota_diaria');
      const k = `${params.p_user_id}:${params.p_dia}`;
      const prev = tabela.get(k) || { total_videos: 0, total_3d: 0, segundos_3d: 0 };
      const next = {
        total_videos: prev.total_videos + 1,
        total_3d: prev.total_3d + (params.p_usa_3d ? 1 : 0),
        segundos_3d: prev.segundos_3d + (params.p_usa_3d ? params.p_duracao_segundos : 0)
      };
      tabela.set(k, next);
      return { data: [next], error: null };
    }
  };

  const store = createQuotaStore({
    supabase: mockSupabase,
    limites: { limiteDiarioTotal: 3, limiteDiario3D: 1, limiteSegundos3DPorDia: 60 },
    logger: { warn() {} }
  });
  const dia = new Date('2026-12-29T12:00:00Z');

  const reg = await store.registrar({ userId: USER_A, videoType: 'animacao_3d', durationInSeconds: 30 }, dia);
  assert.equal(reg.origem, 'supabase');
  assert.equal(reg.total, 1);
  assert.equal(reg.total3D, 1);

  const checkA = await store.verificar({ userId: USER_A, videoType: 'animacao_3d', durationInSeconds: 15 }, dia);
  assert.equal(checkA.permitido, false);
  assert.equal(checkA.origem, 'supabase');

  // Usuário B não é afetado
  const checkB = await store.verificar({ userId: USER_B, videoType: 'animacao_3d', durationInSeconds: 30 }, dia);
  assert.equal(checkB.permitido, true);
  assert.equal(checkB.origem, 'supabase');
});

test('createQuotaStore degrada com segurança para memória quando Supabase falha', async () => {
  const warnings = [];
  const brokenSupabase = {
    from() {
      const chain = {
        select() { return chain; },
        eq() { return chain; },
        async maybeSingle() {
          return { data: null, error: new Error('db_offline') };
        }
      };
      return chain;
    },
    async rpc() {
      return { data: null, error: new Error('db_offline') };
    }
  };

  const store = createQuotaStore({
    supabase: brokenSupabase,
    limites: { limiteDiarioTotal: 2, limiteDiario3D: 1, limiteSegundos3DPorDia: 60 },
    logger: { warn: (...args) => warnings.push(args.join(' ')) }
  });
  const dia = new Date('2026-12-29T12:00:00Z');

  const reg = await store.registrar({ userId: USER_A, videoType: 'animacao_2d', durationInSeconds: 20 }, dia);
  assert.equal(reg.origem, 'memoria_fallback');
  assert.equal(reg.total, 1);
  assert.ok(warnings.length >= 1);

  const check = await store.verificar({ userId: USER_A, videoType: 'animacao_2d', durationInSeconds: 20 }, dia);
  assert.equal(check.origem, 'memoria_fallback');
  assert.equal(check.usadosHoje, 1);
  assert.equal(check.permitido, true);
});

test('supabase/schema.sql define uso_cotas_diarias com RLS e RPC restrita ao service_role', async () => {
  const sql = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  assert.match(sql, /create table if not exists public\.uso_cotas_diarias/i);
  assert.match(sql, /alter table public\.uso_cotas_diarias enable row level security/i);
  assert.match(sql, /create policy "uso_cotas_diarias_select_own"/i);
  assert.match(sql, /drop policy if exists "uso_cotas_diarias_insert_own"/i);
  assert.match(sql, /create or replace function public\.incrementar_cota_diaria/i);
  assert.match(sql, /revoke all on function public\.incrementar_cota_diaria\(uuid, date, boolean, numeric\) from public, anon, authenticated/i);
  assert.match(sql, /grant execute on function public\.incrementar_cota_diaria\(uuid, date, boolean, numeric\) to service_role/i);
});

function listen(server) {
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

test('HTTP Ciclo 1: auth de /api/cotas/me, isolamento, validação e rate limit 429', async t => {
  const supabase = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/auth/v1/user') {
      const token = req.headers.authorization;
      const userId = token === 'Bearer token-a' ? USER_A : token === 'Bearer token-b' ? USER_B : null;
      res.writeHead(userId ? 200 : 401, { 'content-type': 'application/json' });
      res.end(JSON.stringify(userId ? { id: userId, aud: 'authenticated', role: 'authenticated' } : { message: 'invalid' }));
      return;
    }
    if (url.pathname === '/rest/v1/uso_cotas_diarias') {
      const isUserA = url.searchParams.get('user_id') === `eq.${USER_A}`;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(isUserA ? { total_videos: 4, total_3d: 1, segundos_3d: 30 } : null));
      return;
    }
    if (url.pathname === '/rest/v1/render_jobs') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('[]');
      return;
    }
    res.writeHead(404);
    res.end();
  });
  const supabasePort = await listen(supabase);

  const probe = createServer();
  const appPort = await listen(probe);
  await new Promise(resolve => probe.close(resolve));

  const app = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(appPort),
      SUPABASE_URL: `http://127.0.0.1:${supabasePort}`,
      SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
      AI_ENCRYPTION: '0'.repeat(64),
      RATE_LIMIT_DIRECAO_MAX: '2',
      RATE_LIMIT_QUALIDADE_MAX: '3',
      RATE_LIMIT_WINDOW_MS: '60000'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  app.stdout.on('data', chunk => { output += chunk.toString(); });
  app.stderr.on('data', chunk => { output += chunk.toString(); });
  t.after(async () => {
    app.kill('SIGTERM');
    await once(app, 'exit').catch(() => {});
    await new Promise(resolve => supabase.close(resolve));
  });

  let ready = false;
  for (let i = 0; i < 150; i += 1) {
    if (output.includes('Estúdio IA funcionando')) { ready = true; break; }
    if (app.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `server failed to start: ${output}`);

  const base = `http://127.0.0.1:${appPort}`;

  // Auth obrigatória em /api/cotas/me e /api/agentes/executar
  assert.equal((await fetch(`${base}/api/cotas/me`)).status, 401);
  assert.equal((await fetch(`${base}/api/agentes/executar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401);

  // Isolamento em /api/cotas/me
  const resCotaA = await fetch(`${base}/api/cotas/me`, { headers: { Authorization: 'Bearer token-a' } });
  assert.equal(resCotaA.status, 200);
  const bodyA = await resCotaA.json();
  assert.equal(bodyA.cota.origem, 'supabase');
  assert.equal(bodyA.cota.usadosHoje, 4);

  const resCotaB = await fetch(`${base}/api/cotas/me`, { headers: { Authorization: 'Bearer token-b' } });
  assert.equal(resCotaB.status, 200);
  const bodyB = await resCotaB.json();
  assert.equal(bodyB.cota.usadosHoje, 0);

  // Rate limit 429 em /api/direcao/planejar (max=2)
  const payloadDirecao = JSON.stringify({ scenes: [{ name: 'Cena 1', description: 'Teste' }] });
  const d1 = await fetch(`${base}/api/direcao/planejar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: payloadDirecao });
  const d2 = await fetch(`${base}/api/direcao/planejar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: payloadDirecao });
  const d3 = await fetch(`${base}/api/direcao/planejar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: payloadDirecao });
  assert.equal(d1.status, 200);
  assert.equal(d2.status, 200);
  assert.equal(d3.status, 429);
  assert.ok(d3.headers.get('retry-after'));

  // Validação de payload em /api/qualidade/auditar
  const badType = await fetch(`${base}/api/qualidade/auditar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ scenes: 'nao-array' })
  });
  assert.equal(badType.status, 400);

  const tooMany = await fetch(`${base}/api/qualidade/auditar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ scenes: Array.from({ length: 201 }, () => ({ name: 'x' })) })
  });
  assert.equal(tooMany.status, 400);
});
