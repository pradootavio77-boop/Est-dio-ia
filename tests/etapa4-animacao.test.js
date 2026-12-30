import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ANIMACOES_KEYFRAMES_REUTILIZAVEIS,
  interpolarTransicaoAcao,
  avaliarKeyframeReutilizavel
} from '../src/modules/animation/actingEngine.js';

test('Etapa 4: keyframes reutilizaveis cobrem acoes principais', () => {
  const esperadas = ['andar', 'correr', 'pular', 'dancar', 'sentar', 'levantar', 'abracar', 'rir', 'chorar', 'assustar', 'conversar', 'pegar_objeto'];
  for (const acao of esperadas) {
    assert.ok(Array.isArray(ANIMACOES_KEYFRAMES_REUTILIZAVEIS[acao]));
    assert.ok(ANIMACOES_KEYFRAMES_REUTILIZAVEIS[acao].length >= 2);
  }
});

test('Etapa 4: interpolarTransicaoAcao e avaliarKeyframeReutilizavel sao suaves e sem NaN', () => {
  const pInicio = avaliarKeyframeReutilizavel('pular', 0);
  const pTopo = avaliarKeyframeReutilizavel('pular', 0.55);
  const pFim = avaliarKeyframeReutilizavel('pular', 1);

  assert.equal(pInicio.bodyY, 0);
  assert.ok(pTopo.bodyY < -20);
  assert.equal(pFim.bodyY, 0);

  const mix = interpolarTransicaoAcao({ bodyY: 0, armLeft: 0 }, { bodyY: 20, armLeft: 60 }, 0.5);
  assert.equal(mix.bodyY, 10);
  assert.equal(mix.armLeft, 30);
});
