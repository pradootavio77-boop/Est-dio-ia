import { test } from 'node:test';
import assert from 'node:assert/strict';
import { executarPipelineAgentes } from '../agents/orchestrator.js';

const entrada = {
  roteiro: 'Lia corre pela floresta.\n\nLia: cheguei!',
  personagens: [{ name: 'Lia' }]
};

test('os 12 agentes rodam sem IA e geram cenas e legendas', async () => {
  const r = await executarPipelineAgentes({ entrada });
  assert.equal(r.status, 'concluido');
  assert.equal(r.etapas.length, 12);
  assert.ok(r.scenes.length >= 1);
  assert.match(r.saidas.legenda.srt, /00:00:00,000 -->/);
});

test('com IA, só Script e Cinema chamam o modelo (os demais são regras locais)', async () => {
  const chamaram = [];
  const chamarIA = async ({ agenteId }) => {
    chamaram.push(agenteId);
    return {
      texto: JSON.stringify({ title: 'T', scenes: [{ description: 'Lia corre' }], storyboard: [{}] }),
      provedor: 'falso',
      modelo: 'falso'
    };
  };
  const r = await executarPipelineAgentes({
    entrada: { ...entrada, usarIA: true, enriquecerComIA: true },
    chamarIA
  });
  assert.equal(r.status, 'concluido');
  assert.deepEqual(chamaram, ['script', 'cinema']);
});
