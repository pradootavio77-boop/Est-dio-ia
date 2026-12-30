import test from 'node:test';
import assert from 'node:assert/strict';

import {
  IDIOMAS_DUBLAGEM,
  ajustarConfigAudioCena,
  gerarCurvaLabialSimples
} from '../src/modules/audio/sfxAndMusicCatalog.js';

test('Etapa 7: dublagem multilingue, controle de velocidade/volume e curva labial', () => {
  assert.ok(IDIOMAS_DUBLAGEM.length >= 6);
  const cfg = ajustarConfigAudioCena({
    voiceId: 'pt-br-narradora',
    idioma: 'en-US',
    velocidade: 3.0,
    volumeVoz: 1.5,
    volumeMusica: -0.5,
    sfxId: 'chuva'
  });
  assert.equal(cfg.idioma, 'en-US');
  assert.equal(cfg.velocidade, 2);
  assert.equal(cfg.volumeVoz, 1);
  assert.equal(cfg.volumeMusica, 0);

  const curva = gerarCurvaLabialSimples('Olá mundo!', { fps: 10, duracaoSeg: 2 });
  assert.equal(curva.length, 20);
  assert.ok(curva.some(v => v > 0.5));
  assert.ok(curva.every(v => v >= 0 && v <= 1));
});
