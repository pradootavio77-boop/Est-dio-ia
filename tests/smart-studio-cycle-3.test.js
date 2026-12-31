import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  identificarGeneroEPublico,
  estruturarHistoriaPorIdeia,
  montarProducaoInteligente
} from '../src/modules/studio/smartStudioEngine.js';

test('identificarGeneroEPublico detecta genero, publico e formato adequados', () => {
  const pub = identificarGeneroEPublico('Promoção de lançamento do produto com desconto especial');
  assert.equal(pub.genero, 'publicidade');
  assert.equal(pub.aspectRatio, '9:16');
  assert.equal(pub.videoType, 'vertical_social');

  const inf = identificarGeneroEPublico('Um menino encontra um dragão mágico perto da escola');
  assert.equal(inf.genero, 'infantil');
  assert.equal(inf.aspectRatio, '16:9');
});

test('estruturarHistoriaPorIdeia organiza frase curta em 3 atos', () => {
  const cenas = estruturarHistoriaPorIdeia('Uma aventura espacial até Marte');
  assert.equal(cenas.length, 3);
  assert.equal(cenas[0].ato, 'comeco');
  assert.equal(cenas[1].ato, 'desenvolvimento');
  assert.equal(cenas[2].ato, 'conclusao');
});

test('montarProducaoInteligente integra direcao, cenarios, legendas, continuidade e segmentos', () => {
  const producao = montarProducaoInteligente({
    ideia: 'Um menino encontra um dragão mágico na floresta. Eles enfrentam uma tempestade. No final voltam para casa como grandes amigos.'
  });

  assert.equal(producao.totalCenas, 3);
  assert.ok(producao.duracaoTotalSegundos > 0);
  assert.equal(producao.scenes.length, 3);
  assert.equal(producao.sceneDurations.length, 3);
  assert.ok(producao.scenes.every(c => Boolean(c.cenario)));
  assert.ok(producao.legendas.totalBlocos >= 1);
  assert.ok(producao.etapasEspecialistas.length >= 6);
  assert.equal(producao.checklistRevisao.length, 5);
  assert.equal(typeof producao.prontoParaExportar, 'boolean');
});

test('POST /api/estudio/montar valida entrada, retorna plano completo e respeita rate limit', async t => {
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));

  const app = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      RATE_LIMIT_DIRECAO_MAX: '2',
      RATE_LIMIT_WINDOW_MS: '60000'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  app.stdout.on('data', c => { output += c.toString(); });
  app.stderr.on('data', c => { output += c.toString(); });
  t.after(async () => {
    app.kill('SIGTERM');
    await once(app, 'exit').catch(() => {});
  });

  let ready = false;
  for (let i = 0; i < 150; i += 1) {
    if (output.includes('Estúdio IA funcionando')) { ready = true; break; }
    if (app.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `server failed to start: ${output}`);

  const base = `http://127.0.0.1:${port}`;

  // 400 sem ideia nem cenas
  const emptyRes = await fetch(`${base}/api/estudio/montar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(emptyRes.status, 400);

  // 200 com ideia válida
  const okRes = await fetch(`${base}/api/estudio/montar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ideia: 'Aula rápida explicando como funciona a inteligência artificial.' })
  });
  assert.equal(okRes.status, 200);
  const body = await okRes.json();
  assert.equal(body.sucesso, true);
  assert.equal(body.genero, 'educativo');
  assert.equal(body.totalCenas, 3);

  // 429 ao exceder RATE_LIMIT_DIRECAO_MAX (2)
  const limitedRes = await fetch(`${base}/api/estudio/montar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ideia: 'Mais uma ideia para testar limite.' })
  });
  assert.equal(limitedRes.status, 429);
});
