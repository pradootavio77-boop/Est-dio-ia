import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

import {
  listarPlanosFuturos,
  verificarLimitePlano
} from '../src/modules/saas/quotaPlans.js';
import {
  dividirClipeNoTempo,
  ajustarVelocidadeClipe
} from '../src/modules/editor/timelineEngine.js';
import { auditarArquivoMp4 } from '../server/videoQualityAudit.js';

const MP4_60S = '/working_dir/c_cdc251e0abad0d2a/artifacts/file_generation/ttl=63d/output/motion_studio_60s_v2_1080p.mp4';

test('Dept 29: planos futuros mantem cobrancaAtiva=false e impoem limites', () => {
  const planos = listarPlanosFuturos();
  assert.equal(planos.length, 3);
  for (const p of planos) assert.equal(p.cobrancaAtiva, false);

  const ok = verificarLimitePlano({ planoId: 'gratis_staging', videosHoje: 1, videos3DHoje: 0, quer3D: true });
  assert.equal(ok.permitido, true);

  const bloqueado3D = verificarLimitePlano({ planoId: 'gratis_staging', videosHoje: 1, videos3DHoje: 1, quer3D: true });
  assert.equal(bloqueado3D.permitido, false);
  assert.match(bloqueado3D.motivo, /3D/);
});

test('Dept 12: split e velocidade preservam integridade temporal', () => {
  const clips = [{ id: 'c1', start: 0, duration: 8 }];
  const split = dividirClipeNoTempo(clips, 'c1', 4);
  assert.equal(split.length, 2);
  assert.equal(split[0].duration, 4);
  assert.equal(split[1].start, 4);
  assert.equal(split[1].duration, 4);

  const rapido = ajustarVelocidadeClipe(clips, 'c1', 2);
  assert.equal(rapido[0].duration, 4);
  assert.equal(rapido[0].originalDuration, 8);
});

test('Dept 30: auditarArquivoMp4 valida MP4 real 1080p 62s com audio estereo e 0 quadros pretos', { skip: !existsSync(MP4_60S) }, async () => {
  const relatorio = await auditarArquivoMp4(MP4_60S, { verificarQuadrosPretos: true });
  assert.equal(relatorio.ok, true);
  assert.equal(relatorio.video?.width, 1920);
  assert.equal(relatorio.video?.height, 1080);
  assert.equal(relatorio.video?.fps, 30);
  assert.equal(relatorio.audio?.codec, 'aac');
  assert.equal(relatorio.audio?.sampleRate, 48000);
  assert.equal(relatorio.audio?.channels, 2);
  assert.equal(relatorio.quadrosPretosDetectados, 0);
  assert.ok(relatorio.duracaoSeg >= 60);
});
