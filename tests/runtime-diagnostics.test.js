import test from 'node:test';
import assert from 'node:assert/strict';
import { detectarAmbienteRender } from '../server/runtimeDiagnostics.js';

test('detecta ambiente com ffmpeg e chromium configurados sem expor caminhos', () => {
  const info = detectarAmbienteRender(
    { REMOTION_BROWSER_EXECUTABLE: '/usr/bin/chromium' },
    {
      executavelExiste: caminho => caminho === '/usr/bin/chromium',
      comandoDisponivel: cmd => cmd === 'ffmpeg'
    }
  );

  assert.equal(info.node, process.version);
  assert.equal(info.ffmpegDisponivel, true);
  assert.equal(info.chromiumDisponivel, true);
  assert.equal(info.chromiumConfigurado, true);
  assert.deepEqual(Object.keys(info).sort(), [
    'chromiumConfigurado',
    'chromiumDisponivel',
    'ffmpegDisponivel',
    'node'
  ]);
});

test('sinaliza ausencia quando executavel configurado nao existe', () => {
  const info = detectarAmbienteRender(
    { REMOTION_BROWSER_EXECUTABLE: '/caminho/inexistente/chromium' },
    {
      executavelExiste: () => false,
      comandoDisponivel: () => false
    }
  );

  assert.equal(info.ffmpegDisponivel, false);
  assert.equal(info.chromiumDisponivel, false);
  assert.equal(info.chromiumConfigurado, true);
});
