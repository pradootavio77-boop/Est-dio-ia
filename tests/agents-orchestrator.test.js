import test from 'node:test';
import assert from 'node:assert/strict';
import { executarPipelineAgentes } from '../agents/orchestrator.js';

test('pipeline local conclui os 12 agentes sem deixar timers ativos', async () => {
  const resultado = await executarPipelineAgentes({
    userId: 'usuario-teste-local',
    entrada: {
      title: 'Teste local dos agentes',
      roteiro: 'A personagem corre pela floresta. Ela encontra uma luz e comemora.',
      genero: 'Aventura',
      estiloVisual: '2D animado',
      quantidadeCenas: 2,
      usarIA: false
    },
    limites: { timeoutMs: 1000, maxRetries: 0 }
  });

  assert.equal(resultado.status, 'concluido');
  assert.equal(resultado.plano.totalAgentesCatalogo, 12);
  assert.equal(resultado.plano.totalAgentesAtivosNoPlano, 12);
  assert.equal(resultado.etapas.length, 12);
  assert.ok(resultado.etapas.every(etapa => etapa.status === 'concluido'));
  assert.equal(resultado.saidas.sonic.cuesSFX.length, 2);
  assert.match(resultado.saidas.sonic.limitacaoAudioExterno, /não está integrada/i);
  assert.equal(resultado.saidas.editor.prontoParaRender, true);
});
