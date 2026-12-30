import test from 'node:test';
import assert from 'node:assert/strict';
import { dirigirAtuacaoCena, construirRegistroContinuidade } from '../src/modules/direction/aiActingDirector.js';

test('aiActingDirector: define orador, ouvinte, contato visual e gesto coerente com a fala', () => {
  const elenco = [
    { id: 'p1', name: 'Ana', roupaId: 'azul' },
    { id: 'p2', name: 'Leo', roupaId: 'verde' }
  ];
  const dir = dirigirAtuacaoCena({ id: 'c1', dialogue: 'Olá, bom dia Leo!', clima: 'chuva' }, elenco);
  assert.equal(dir.oradorId, 'p1');
  assert.equal(dir.ouvinteId, 'p2');
  assert.equal(dir.contatoVisual, true);
  assert.equal(dir.gestoOrador, 'acenar');
  assert.equal(dir.reacaoOuvinte, 'atento');
  assert.equal(dir.acaoAmbiente, 'chuva_ativa');
});

test('aiActingDirector: preserva continuidade de roupa, ambiente e emocao entre cenas', () => {
  const elenco = [{ id: 'p1', name: 'Ana', roupaId: 'azul' }];
  const reg = construirRegistroContinuidade([
    { id: 'c1', emocaoInicio: 'surpresa', emocaoFim: 'alivio', periodoDia: 'entardecer', cenarioId: 'parque' },
    { id: 'c2', dialogue: 'Que lugar bonito!' }
  ], elenco);

  assert.equal(reg.totalCenas, 2);
  assert.equal(reg.cenas[1].emocao, 'alivio');
  assert.equal(reg.cenas[1].continuidadeSaida.periodoDia, 'entardecer');
  assert.equal(reg.cenas[1].continuidadeSaida.ambiente, 'parque');
  assert.equal(reg.cenas[1].continuidadeSaida.roupas.p1, 'azul');
});
