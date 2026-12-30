import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FORMATOS_EXPORTACAO,
  validarConfiguracaoExportacao
} from '../src/modules/render/exportPresets.js';

test('Etapa 9: validacao unificada de exportacao MP4 (servidor) e WebM (navegador gratuito)', () => {
  assert.deepEqual(FORMATOS_EXPORTACAO, ['mp4', 'webm']);

  const webm = validarConfiguracaoExportacao({ perfilId: 'vertical_1080p', formato: 'webm', fps: 30, duracaoSeg: 15 });
  assert.equal(webm.extensao, 'webm');
  assert.equal(webm.width, 1080);
  assert.equal(webm.height, 1920);
  assert.equal(webm.execucaoLocalGratuita, true);

  const mp4 = validarConfiguracaoExportacao({ perfilId: 'quadrado_1080p', formato: 'mp4', fps: 24, duracaoSeg: 30 });
  assert.equal(mp4.extensao, 'mp4');
  assert.equal(mp4.width, 1080);
  assert.equal(mp4.height, 1080);
  assert.equal(mp4.execucaoLocalGratuita, false);
  assert.ok(mp4.avisos[0].includes('VITE_VOICE_API_URL'));
});
