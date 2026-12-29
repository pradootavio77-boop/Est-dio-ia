import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  gerarArcoDramatico,
  enriquecerStoryboardComTempo,
  sugerirIluminacaoPorHumor,
  validarConsistenciaElenco,
  comporAmbienteECamera,
  montarSpecEdicaoImagem,
  compararRevisoesProducao,
  avaliarScoreQualidadeFinal
} from '../src/modules/studio/cinemaPipeline.js';
import {
  clonarCenaComAjustes,
  removerCenaEAlinharTimeline,
  aplicarDuracaoEmLote,
  aplicarTransicoesEntreCenas,
  sincronizarDublagemCenas,
  exportarLegendasVtt,
  planejarRecuperacaoRender
} from '../src/modules/editor/proEditorOps.js';
import {
  criarMetadadosProjetoConta,
  verificarPropriedadeRecurso,
  listarStatusChavesMascaradas,
  ordenarLotePorPrioridadeSaas,
  gerarResumoCapacidadeDispositivo,
  calcularSaudeOperacional,
  compararPlanosComerciais
} from '../src/modules/saas/platformOps.js';

test('Ciclos 21-30: pipeline cinematografico completo', () => {
  const arco = gerarArcoDramatico('Jornada ao espaço', 5);
  assert.equal(arco.totalBeats, 5);
  assert.equal(arco.beats[0].fase, 'gancho');
  assert.equal(arco.beats[4].fase, 'resolucao');

  const sb = enriquecerStoryboardComTempo([{ duracaoSegundos: 5 }, { duracaoSegundos: 7 }]);
  assert.equal(sb[0].timecodeInicio, '00:00:00');
  assert.equal(sb[1].timecodeInicio, '00:00:05');

  assert.ok(sugerirIluminacaoPorHumor('futurista').tempKelvin >= 6000);

  const elenco = validarConsistenciaElenco(
    [{ characterIds: ['p1'], characterRenderMode: 'rig_2d' }, { characterIds: ['p1'], characterRenderMode: 'rig_3d' }],
    [{ id: 'p1', renderMode: 'rig_2d' }]
  );
  assert.equal(elenco.consistente, false);

  const shot = comporAmbienteECamera({ name: 'Praia', description: 'Pôr do sol' }, { aspectRatio: '9:16', humor: 'nostalgia' });
  assert.ok(shot.cenario && shot.camera && shot.iluminacao);

  assert.equal(montarSpecEdicaoImagem({ operacao: 'upscale', provedor: 'externo' }).requerInfraExterna, true);

  const diff = compararRevisoesProducao({ scenes: [{ name: 'A' }, { name: 'B' }] }, { scenes: [{ name: 'A' }, { name: 'B2' }] });
  assert.deepEqual(diff.cenasAlteradas, [1]);

  const q = avaliarScoreQualidadeFinal({ scenes: [{ name: 'A', description: 'Teste' }], sceneDurations: [5] });
  assert.ok(q.score >= 0 && q.score <= 100);
});

test('Ciclos 31-40: operacoes de editor, dublagem, WebVTT e recuperacao de render', () => {
  const cenas = [{ name: 'C1', durationInSeconds: 4 }, { name: 'C2', durationInSeconds: 6 }];
  const clonadas = clonarCenaComAjustes(cenas, 0);
  assert.equal(clonadas.length, 3);

  const removidas = removerCenaEAlinharTimeline(clonadas, [4, 4, 6], 1);
  assert.equal(removidas.scenes.length, 2);
  assert.deepEqual(aplicarDuracaoEmLote([4, 6], 8), [8, 8]);

  const trans = aplicarTransicoesEntreCenas(cenas, 'fade_preto', 0.5);
  assert.equal(trans.length, 1);
  assert.match(trans[0].filtroFFmpeg, /xfade=transition=fadeblack/);

  const sinc = sincronizarDublagemCenas(cenas, [6.2, 3.0]);
  assert.ok(sinc[0].durationInSeconds > 6.2);
  assert.equal(sinc[1].durationInSeconds, 6);

  const vtt = exportarLegendasVtt([{ inicio: 0, fim: 2.5, texto: 'Olá Motion Studio' }]);
  assert.match(vtt, /^WEBVTT/);
  assert.match(vtt, /00:00:00\.000 --> 00:00:02\.500/);

  const recOom = planejarRecuperacaoRender({ itens: [{ index: 0, status: 'pendente' }] }, 'Process out of memory (OOM)');
  assert.equal(recOom.recuperavel, true);
  assert.equal(recOom.reduzirConcorrencia, true);

  const recFatal = planejarRecuperacaoRender({ itens: [{ index: 0, status: 'pendente' }] }, 'invalid codec');
  assert.equal(recFatal.recuperavel, false);
});

test('Ciclos 41-50: SaaS, isolamento, BYOK, prioridade, mobile e saude operacional', () => {
  const proj = criarMetadadosProjetoConta({ userId: 'u1', titulo: 'Meu Filme', aspectRatio: '9:16' });
  assert.equal(proj.user_id, 'u1');

  assert.equal(verificarPropriedadeRecurso(proj, '').codigoHttp, 401);
  assert.equal(verificarPropriedadeRecurso(proj, 'u2').codigoHttp, 403);
  assert.equal(verificarPropriedadeRecurso(proj, 'u1').autorizado, true);

  const chaves = listarStatusChavesMascaradas({ gemini: 'AIza1234567890wxyz', openai: '' });
  assert.equal(chaves[0].mascara, 'AIz...wxyz');
  assert.equal(chaves[1].configurada, false);

  const lote = ordenarLotePorPrioridadeSaas([
    { id: 'free', planoId: 'gratis_staging', durationInSeconds: 30 },
    { id: 'studio', planoId: 'studio', durationInSeconds: 60 }
  ]);
  assert.equal(lote[0].id, 'studio');

  const mobile = gerarResumoCapacidadeDispositivo({ larguraPx: 390, memoriaGb: 4 });
  assert.equal(mobile.usarRenderServidor, true);

  assert.equal(calcularSaudeOperacional({ errosRecentes: 0, totalJobs: 10, latenciaMediaMs: 300 }).status, 'saudavel');
  assert.equal(calcularSaudeOperacional({ errosRecentes: 5, totalJobs: 10, latenciaMediaMs: 300 }).status, 'critico');

  const planos = compararPlanosComerciais();
  assert.equal(planos.cobrancaAtiva, false);
  assert.ok(planos.planos.length >= 2);
});

test('HTTP Ciclos 21-50: /api/cinema/avaliar, /api/legendas/vtt e /api/saude/operacional', async t => {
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

  const av = await fetch(`${base}/api/cinema/avaliar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ideia: 'Teste', humor: 'epico', scenes: [{ name: 'Cena 1', description: 'Teste' }] })
  });
  assert.equal(av.status, 200);
  assert.equal((await av.json()).sucesso, true);

  const vtt = await fetch(`${base}/api/legendas/vtt`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ blocos: [{ inicio: 0, fim: 2, texto: 'Olá' }] })
  });
  assert.equal(vtt.status, 200);
  assert.match(await vtt.text(), /^WEBVTT/);

  const saude = await fetch(`${base}/api/saude/operacional?erros=0&total=20&latenciaMs=250`);
  assert.equal(saude.status, 200);
  assert.equal((await saude.json()).status, 'saudavel');
});
