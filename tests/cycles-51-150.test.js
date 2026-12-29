import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { MAPA_ARQUITETURA, resumirMapaArquitetura } from '../src/modules/studio/systemRegistry.js';
import { avaliarMetaCapacidadeDiaria } from '../server/capacityEvaluator.js';
import { montarProducaoInteligente } from '../src/modules/studio/smartStudioEngine.js';
import { gerarArcoDramatico, enriquecerStoryboardComTempo, avaliarScoreQualidadeFinal } from '../src/modules/studio/cinemaPipeline.js';
import { sincronizarDublagemCenas, exportarLegendasVtt, planejarRecuperacaoRender } from '../src/modules/editor/proEditorOps.js';
import { gerarBlocosLegenda } from '../src/modules/subtitles/subtitleEngine.js';
import { criarCheckpointSegmentos } from '../src/modules/render/segmentPlanner.js';
import { criarRegistroAuditoria, filtrarAuditoriaPorUsuario } from '../src/modules/saas/auditLog.js';

test('Etapa 1: todos os arquivos listados em MAPA_ARQUITETURA existem no repositorio', async () => {
  const resumo = resumirMapaArquitetura();
  assert.equal(resumo.totalDominios, 10);
  assert.ok(resumo.implementadoTestado >= 8);

  for (const dominio of MAPA_ARQUITETURA) {
    for (const relPath of dominio.modulos) {
      await access(relPath, constants.F_OK);
    }
  }
});

test('Etapa 1: zero rotas duplicadas entre server.js e server/routes/studioMetaRoutes.js', async () => {
  const srv = await readFile('server.js', 'utf8');
  const meta = await readFile('server/routes/studioMetaRoutes.js', 'utf8');
  const re = /app\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/g;
  const vistas = new Set();
  const duplicadas = [];

  for (const conteudo of [srv, meta]) {
    for (const match of conteudo.matchAll(re)) {
      const chave = `${match[1].toUpperCase()} ${match[2]}`;
      if (vistas.has(chave)) duplicadas.push(chave);
      vistas.add(chave);
    }
  }
  assert.deepEqual(duplicadas, []);
});

test('Etapa 10: avaliacao de capacidade para 60 curtos + 7 longos/dia e fluxo integrado', () => {
  const cap1 = avaliarMetaCapacidadeDiaria({ workers: 1, curtosPorDia: 60, longosPorDia: 7 });
  const cap2 = avaliarMetaCapacidadeDiaria({ workers: 2, curtosPorDia: 60, longosPorDia: 7 });
  const cap4 = avaliarMetaCapacidadeDiaria({ workers: 4, curtosPorDia: 60, longosPorDia: 7 });

  assert.equal(cap1.testeCarga24hRealizado, false);
  assert.equal(cap1.compativelRenderFree512Mb, false);
  assert.ok(cap2.capacidade2D.ocupacaoPct < cap1.capacidade2D.ocupacaoPct);
  assert.equal(cap4.capacidade2D.atendeMeta, true);

  // Fluxo ponta a ponta em memória
  const producao = montarProducaoInteligente({
    ideia: 'Uma exploradora encontra um santuário antigo. Ela decifra o enigma. O portal se abre.'
  });
  const arco = gerarArcoDramatico('Santuário', producao.scenes.length);
  const storyboard = enriquecerStoryboardComTempo(
    producao.scenes.map((s, i) => ({ ...s, duracaoSegundos: producao.sceneDurations[i] }))
  );
  const sinc = sincronizarDublagemCenas(producao.scenes, [7.5, 4.0, 5.0]);
  const blocos = gerarBlocosLegenda({ scenes: sinc, sceneDurations: sinc.map(s => s.durationInSeconds) });
  const vtt = exportarLegendasVtt(blocos);
  const qualidade = avaliarScoreQualidadeFinal(producao);
  const cp = criarCheckpointSegmentos(producao.planoSegmentos, {});
  const rec = planejarRecuperacaoRender(cp, 'timeout na tentativa 1');
  const aud = criarRegistroAuditoria({ userId: 'u1', acao: 'homologar', detalhes: { token: 'secreto', score: qualidade.score } });

  assert.equal(arco.totalBeats, 3);
  assert.equal(storyboard[0].timecodeInicio, '00:00:00');
  assert.match(vtt, /^WEBVTT/);
  assert.equal(rec.recuperavel, true);
  assert.equal(aud.detalhes.token, '[REDACTED]');
  assert.equal(filtrarAuditoriaPorUsuario([aud], 'u2').length, 0);
});

test('HTTP Ciclos 51-150: /api/arquitetura/mapa e /api/capacidade/avaliar', async t => {
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));

  const app = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port) },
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
  const mapaRes = await fetch(`${base}/api/arquitetura/mapa`);
  assert.equal(mapaRes.status, 200);
  const mapaJson = await mapaRes.json();
  assert.equal(mapaJson.resumo.totalDominios, 10);

  const capRes = await fetch(`${base}/api/capacidade/avaliar?workers=2&curtos=60&longos=7`);
  assert.equal(capRes.status, 200);
  const capJson = await capRes.json();
  assert.equal(capJson.testeCarga24hRealizado, false);
  assert.equal(capJson.workers, 2);
});
