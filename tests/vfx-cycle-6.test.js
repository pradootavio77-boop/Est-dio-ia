import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESETS_LUT_FFMPEG,
  montarFiltroChromaKeyFFmpeg,
  montarCadeiaVfxFFmpeg
} from '../src/modules/vfx/postProcessing.js';

test('montarFiltroChromaKeyFFmpeg sanitiza cor hex e limita parametros', () => {
  assert.equal(
    montarFiltroChromaKeyFFmpeg({ corHex: '#00FF00', similaridade: 0.3, blend: 0.1 }),
    'colorkey=0x00ff00:0.30:0.10'
  );
  // Previne injecao de filtro FFmpeg com string invalida
  assert.equal(
    montarFiltroChromaKeyFFmpeg({ corHex: 'red;rm -rf /', similaridade: 5, blend: -2 }),
    'colorkey=0x00ff00:1.00:0.00'
  );
});

test('montarCadeiaVfxFFmpeg combina LUT, chroma key, desfoque, estabilizacao e vinheta', () => {
  assert.ok(PRESETS_LUT_FFMPEG.cinema_quente.includes('colorbalance'));
  assert.equal(montarCadeiaVfxFFmpeg({ presetId: 'limpo' }), '');

  const cadeia = montarCadeiaVfxFFmpeg({
    presetId: 'noir_dramatico',
    chromaKey: { corHex: '#00aa00', similaridade: 0.25, blend: 0.05 },
    desfoque: 2,
    estabilizar: true,
    vinheta: true
  });
  assert.match(cadeia, /colorkey=0x00aa00:0\.25:0\.05/);
  assert.match(cadeia, /hue=s=0/);
  assert.match(cadeia, /gblur=sigma=2\.0/);
  assert.match(cadeia, /deshake/);
  assert.match(cadeia, /vignette=PI\/4/);
});
