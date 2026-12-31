import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarStoreRateLimitDistribuido } from '../server/middleware/distributedRateLimit.js';
import { ETAPAS_FLUXO_CLIENTE, avaliarFluxoCliente } from '../src/modules/studio/customerFlowAudit.js';

const ROOT = path.resolve(process.cwd());

test('Ciclos 151-160: ErrorBoundary global esta montado no src/main.jsx', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.jsx'), 'utf8');
  const boundaryPath = path.join(ROOT, 'src/components/ErrorBoundary.jsx');
  assert.equal(fs.existsSync(boundaryPath), true);
  assert.match(mainSrc, /ErrorBoundary/);
});

test('Ciclos 251-270: store de rate limit distribuido opera em memoria com fallback honesto e suporta Redis', async () => {
  let tempo = 1000;
  const memStore = criarStoreRateLimitDistribuido({ agora: () => tempo });
  assert.equal(memStore.diagnosticar().modo, 'memoria');
  assert.equal(memStore.diagnosticar().compartilhadoEntreWorkers, false);

  const r1 = await memStore.consumir('user-1', { limite: 2, janelaMs: 10_000 });
  const r2 = await memStore.consumir('user-1', { limite: 2, janelaMs: 10_000 });
  const r3 = await memStore.consumir('user-1', { limite: 2, janelaMs: 10_000 });
  assert.equal(r1.permitido, true);
  assert.equal(r2.permitido, true);
  assert.equal(r3.permitido, false);
  assert.ok(r3.retryAfterSeg >= 1);

  tempo += 11_000;
  const r4 = await memStore.consumir('user-1', { limite: 2, janelaMs: 10_000 });
  assert.equal(r4.permitido, true);

  // Cliente Redis/Valkey compatível
  const contadores = new Map();
  let expirou = false;
  const fakeRedis = {
    async incr(k) {
      const v = (contadores.get(k) || 0) + 1;
      contadores.set(k, v);
      return v;
    },
    async expire() {
      expirou = true;
    }
  };
  const redisStore = criarStoreRateLimitDistribuido({ redisClient: fakeRedis });
  assert.equal(redisStore.diagnosticar().modo, 'redis');
  assert.equal(redisStore.diagnosticar().compartilhadoEntreWorkers, true);
  const rr1 = await redisStore.consumir('user-2', { limite: 1, janelaMs: 5_000 });
  const rr2 = await redisStore.consumir('user-2', { limite: 1, janelaMs: 5_000 });
  assert.equal(rr1.permitido, true);
  assert.equal(rr2.permitido, false);
  assert.equal(expirou, true);
});

test('Ciclos 271-300: todas as 15 etapas do fluxo do cliente apontam para arquivos reais', () => {
  assert.equal(ETAPAS_FLUXO_CLIENTE.length, 15);
  for (const etapa of ETAPAS_FLUXO_CLIENTE) {
    assert.equal(
      fs.existsSync(path.join(ROOT, etapa.arquivo)),
      true,
      `Arquivo ausente para etapa ${etapa.id} (${etapa.chave}): ${etapa.arquivo}`
    );
  }
  const resumo = avaliarFluxoCliente();
  assert.equal(resumo.total, 15);
  assert.equal(resumo.naoImplementadas, 0);
  assert.equal(resumo.percentualFluxoCoberto, 100);
});

test('Ciclos 281-300: seguranca basica e ausencia de dependencias circulares nos novos paineis', () => {
  const paineis = [
    'src/features/studio/StudioDirectionPanel.jsx',
    'src/features/studio/MultitrackControlsBar.jsx',
    'src/features/studio/ProductionQualityBar.jsx',
    'src/components/ErrorBoundary.jsx'
  ];
  for (const rel of paineis) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.doesNotMatch(src, /import .*from ['"]\.\.\/\.\.\/App\.jsx['"]/);
    assert.doesNotMatch(src, /sk-[A-Za-z0-9]{20,}/);
  }
});
