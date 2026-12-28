import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DURACAO_MAXIMA_CENA,
  DURACAO_MINIMA_CENA,
  DURACAO_PADRAO_CENA,
  limitarDuracao,
  normalizarDuracoes,
  moverItem
} from '../src/sceneUtils.js';

test('limitarDuracao limita a duração das cenas ao intervalo permitido', () => {
  assert.equal(limitarDuracao('12'), 12);
  assert.equal(limitarDuracao(0), DURACAO_MINIMA_CENA);
  assert.equal(limitarDuracao(-5), DURACAO_MINIMA_CENA);
  assert.equal(limitarDuracao(9999), DURACAO_MAXIMA_CENA);
  assert.equal(limitarDuracao(''), DURACAO_MINIMA_CENA);
  assert.equal(limitarDuracao('abc'), DURACAO_PADRAO_CENA);
  assert.equal(limitarDuracao(undefined), DURACAO_PADRAO_CENA);
});

test('normalizarDuracoes alinha o vetor de durações à quantidade de cenas', () => {
  assert.deepEqual(normalizarDuracoes([7], 3), [7, 5, 5]);
  assert.deepEqual(normalizarDuracoes([7, 9, 11, 13], 2), [7, 9]);
  assert.deepEqual(normalizarDuracoes([0, 'x', 500], 3), [5, 5, 300]);
  assert.deepEqual(normalizarDuracoes(null, 2), [5, 5]);
  assert.deepEqual(normalizarDuracoes([1, 2], 0), []);
});

test('moverItem troca cenas e respectivas durações preservando os demais itens', () => {
  const cenas = ['A', 'B', 'C'];
  const duracoes = [5, 8, 12];

  assert.deepEqual(moverItem(cenas, 0, 1), ['B', 'A', 'C']);
  assert.deepEqual(moverItem(duracoes, 0, 1), [8, 5, 12]);
  assert.deepEqual(moverItem(duracoes, 2, -1), [5, 12, 8]);

  // Movimento fora dos limites não altera a lista.
  assert.deepEqual(moverItem(cenas, 0, -1), cenas);
  assert.deepEqual(moverItem(cenas, 2, 1), cenas);
  assert.deepEqual(moverItem(null, 0, 1), []);
});
