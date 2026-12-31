import test from 'node:test';
import assert from 'node:assert/strict';
import {
  criarHistoricoTimeline,
  aplicarAcaoTimeline,
  desfazerTimeline,
  refazerTimeline,
  adicionarKeyframe,
  removerKeyframe,
  interpolarKeyframes,
  reordenarClipesTimeline,
  calcularEscalaZoomTimeline
} from '../src/modules/editor/timelineEngine.js';

test('keyframes: adicionar, interpolar linearmente e remover sem mutar o clipe original', () => {
  const clipOriginal = { id: 'c1', duration: 10 };
  let clip = adicionarKeyframe(clipOriginal, 'opacidade', 0, 0);
  clip = adicionarKeyframe(clip, 'opacidade', 4, 1);

  assert.equal(clipOriginal.keyframes, undefined);
  assert.equal(clip.keyframes.opacidade.length, 2);
  assert.equal(interpolarKeyframes(clip.keyframes.opacidade, -1, 0), 0);
  assert.equal(interpolarKeyframes(clip.keyframes.opacidade, 2, 0), 0.5);
  assert.equal(interpolarKeyframes(clip.keyframes.opacidade, 6, 0), 1);

  const removido = removerKeyframe(clip, 'opacidade', 0);
  assert.equal(removido.keyframes.opacidade.length, 1);
});

test('reordenarClipesTimeline recalcula start sequencial e preserva undo/redo nao destrutivo', () => {
  const iniciais = [
    { id: 'a', duration: 4, start: 0 },
    { id: 'b', duration: 6, start: 4 },
    { id: 'c', duration: 5, start: 10 }
  ];

  const hist0 = criarHistoricoTimeline({ clips: iniciais });
  const reordenados = reordenarClipesTimeline(iniciais, 2, 0);
  assert.deepEqual(reordenados.map(c => c.id), ['c', 'a', 'b']);
  assert.deepEqual(reordenados.map(c => c.start), [0, 5, 9]);

  const hist1 = aplicarAcaoTimeline(hist0, { clips: reordenados });
  const histDesfeito = desfazerTimeline(hist1);
  assert.deepEqual(histDesfeito.presente.clips.map(c => c.id), ['a', 'b', 'c']);

  const histRefeito = refazerTimeline(histDesfeito);
  assert.deepEqual(histRefeito.presente.clips.map(c => c.id), ['c', 'a', 'b']);
});

test('calcularEscalaZoomTimeline limita zoom entre 0.5x e 4x', () => {
  assert.equal(calcularEscalaZoomTimeline({ zoom: 0.1, duracaoTotalSeg: 60 }).zoom, 0.5);
  assert.equal(calcularEscalaZoomTimeline({ zoom: 10, duracaoTotalSeg: 60 }).zoom, 4);
  const normal = calcularEscalaZoomTimeline({ zoom: 2, duracaoTotalSeg: 40, larguraBasePx: 800 });
  assert.equal(normal.larguraTotalPx, 1600);
  assert.equal(normal.pixelsPorSegundo, 40);
});
