import test from 'node:test';
import assert from 'node:assert/strict';
import { executarComCancelamento } from '../render-service.js';

test('executarComCancelamento devolve o resultado quando termina antes do timeout', async () => {
  let cancelou = false;
  const resultado = await executarComCancelamento(
    async ({ cancelSignal, controle }) => {
      assert.ok(cancelSignal);
      assert.equal(controle.cancelado, false);
      return 'ok';
    },
    1000,
    {
      criarSinal: async () => ({
        cancelSignal: { aborted: false },
        cancel: () => { cancelou = true; }
      })
    }
  );
  assert.equal(resultado, 'ok');
  assert.equal(cancelou, false);
});

test('executarComCancelamento cancela o renderMedia e espera ele encerrar no timeout', async () => {
  let cancelou = 0;
  let tarefaEncerrou = false;
  const inicio = Date.now();
  await assert.rejects(
    executarComCancelamento(
      async () => {
        await new Promise(resolve => setTimeout(resolve, 60));
        tarefaEncerrou = true;
        return 'tarde demais';
      },
      10,
      {
        esperaCancelamentoMs: 500,
        criarSinal: async () => ({
          cancelSignal: { aborted: false },
          cancel: () => { cancelou += 1; }
        })
      }
    ),
    erro => erro.renderTimeout === true && /limite de tempo/.test(erro.message)
  );
  assert.equal(cancelou, 1);
  assert.equal(tarefaEncerrou, true);
  assert.ok(Date.now() - inicio >= 55);
});

test('executarComCancelamento não espera além do limite de cancelamento', async () => {
  let cancelou = 0;
  const inicio = Date.now();
  await assert.rejects(
    executarComCancelamento(
      async () => new Promise(() => {}),
      10,
      {
        esperaCancelamentoMs: 40,
        criarSinal: async () => ({
          cancelSignal: { aborted: false },
          cancel: () => { cancelou += 1; }
        })
      }
    ),
    erro => erro.renderTimeout === true
  );
  assert.equal(cancelou, 1);
  assert.ok(Date.now() - inicio < 500);
});
