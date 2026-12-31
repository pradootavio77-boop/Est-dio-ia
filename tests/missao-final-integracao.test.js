import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.cwd());

test('Missao Final: modulos principais estao realmente integrados no app e no backend', () => {
  const sdp = fs.readFileSync(path.join(ROOT, 'src/features/studio/StudioDirectionPanel.jsx'), 'utf8');
  const pqb = fs.readFileSync(path.join(ROOT, 'src/features/studio/ProductionQualityBar.jsx'), 'utf8');
  const app = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
  const meta = fs.readFileSync(path.join(ROOT, 'server/routes/studioMetaRoutes.js'), 'utf8');

  assert.match(sdp, /construirRegistroContinuidade/);
  assert.match(sdp, /avaliarQualidadeAnimacaoCena/);
  assert.match(sdp, /Dirigir atuação e continuidade/);

  assert.match(pqb, /PERFIS_EXPORTACAO/);
  assert.match(pqb, /FPS_SUPORTADOS/);
  assert.match(pqb, /resolverPerfilExportacao/);

  assert.match(app, /personagens=\{personagensDaHistoria\}/);

  assert.match(meta, /criarStoreRateLimitDistribuido/);
  assert.match(meta, /rateLimitDistribuido:/);
});
