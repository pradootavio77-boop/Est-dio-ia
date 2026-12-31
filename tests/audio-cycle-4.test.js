import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  PRESETS_EMOCAO_VOZ,
  obterPresetEmocaoVoz,
  calcularGanhoNormalizacao,
  montarFiltroMasteringFFmpeg,
  montarPlanoMixagemCenas
} from '../src/modules/audio/audioMixer.js';
import { diagnosticarProvedoresTts, VOZES_PT_BR_RECOMENDADAS } from '../server/ttsService.js';

test('audioMixer: presets de emocao, normalizacao RMS e cadeia FFmpeg', () => {
  assert.ok(Object.keys(PRESETS_EMOCAO_VOZ).length >= 5);
  assert.equal(obterPresetEmocaoVoz('dramatico').id, 'dramatico');
  assert.equal(obterPresetEmocaoVoz('desconhecido').id, 'neutro');

  assert.equal(calcularGanhoNormalizacao({ rmsAtual: 0 }), 1.0);
  const ganho = calcularGanhoNormalizacao({ rmsAtual: 0.09, rmsAlvo: 0.18 });
  assert.equal(ganho, 2);

  const filtro = montarFiltroMasteringFFmpeg({ normalizar: true, reducaoRuido: true, eqVoz: true });
  assert.match(filtro, /highpass=f=80/);
  assert.match(filtro, /afftdn=nf=-25/);
  assert.match(filtro, /loudnorm=I=-16/);
});

test('montarPlanoMixagemCenas aplica ducking apenas onde ha fala', () => {
  const plano = montarPlanoMixagemCenas({
    scenes: [
      { dialogue: 'Olá mundo', emocao: 'alegre', durationInSeconds: 5 },
      { dialogue: '', durationInSeconds: 4 }
    ],
    volumeMusica: 0.4,
    volumeDucking: 0.12
  });

  assert.equal(plano.duracaoTotalSegundos, 9);
  assert.equal(plano.totalJanelasVoz, 1);
  assert.equal(plano.cenas[0].volumeMusica, 0.12);
  assert.equal(plano.cenas[1].volumeMusica, 0.4);
  assert.equal(plano.cenas[0].emocao, 'alegre');
});

test('diagnosticarProvedoresTts reporta Piper ausente de forma honesta e lista vozes PT-BR', async () => {
  assert.ok(VOZES_PT_BR_RECOMENDADAS.length >= 2);
  const diag = await diagnosticarProvedoresTts({ piperBin: '', piperModel: '' });
  assert.equal(diag.piperLocal.disponivel, false);
  assert.equal(diag.uploadUsuario.disponivel, true);
  assert.ok(diag.vozesPtBr.some(v => v.id === 'pt-BR-AntonioNeural'));
});

test('GET /api/audio/diagnostico responde 200 com status real de TTS e presets', async t => {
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

  const res = await fetch(`http://127.0.0.1:${port}/api/audio/diagnostico`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.sucesso, true);
  assert.ok(Array.isArray(body.presetsEmocao) && body.presetsEmocao.length >= 5);
  assert.equal(typeof body.tts.piperLocal.disponivel, 'boolean');
});
