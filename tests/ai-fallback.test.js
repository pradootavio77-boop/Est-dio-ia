import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROVEDORES_GRATUITOS_ORDEM,
  ehErroRecuperavelFallback,
  executarTextoComFallback
} from '../server/aiProviders.js';

test('ordem gratuita padrão prioriza Gemini, Groq, OpenRouter e Ollama', () => {
  assert.deepEqual(PROVEDORES_GRATUITOS_ORDEM, ['gemini', 'groq', 'openrouter', 'ollama']);
});

test('ehErroRecuperavelFallback identifica 429, 502, quota e timeout', () => {
  assert.equal(ehErroRecuperavelFallback(Object.assign(new Error('rate limit'), { status: 429 })), true);
  assert.equal(ehErroRecuperavelFallback(Object.assign(new Error('bad gateway'), { status: 502 })), true);
  assert.equal(ehErroRecuperavelFallback(new Error('Quota exceeded for today')), true);
  assert.equal(ehErroRecuperavelFallback(Object.assign(new Error('Abort'), { name: 'AbortError' })), true);
  assert.equal(ehErroRecuperavelFallback(Object.assign(new Error('Prompt inválido'), { status: 400 })), false);
});

test('executarTextoComFallback retorna provedor primário sem chamadas extras quando dá certo', async () => {
  const chamadas = [];
  const res = await executarTextoComFallback({
    provedorPreferido: 'gemini',
    chavesPorProvedor: { gemini: 'k-gem', groq: 'k-groq' },
    instrucao: 'Crie 3 cenas',
    executor: async ({ provedor }) => {
      chamadas.push(provedor);
      return { texto: 'ok-gemini', provedor, modelo: 'gemini-3.5-flash-lite' };
    }
  });
  assert.deepEqual(chamadas, ['gemini']);
  assert.equal(res.texto, 'ok-gemini');
  assert.equal(res.fallbackUsado, false);
  assert.equal(res.tentativas.length, 0);
});

test('executarTextoComFallback rotaciona Gemini (429) -> Groq (502) -> OpenRouter (:free)', async () => {
  const chamadas = [];
  const res = await executarTextoComFallback({
    provedorPreferido: 'gemini',
    chavesPorProvedor: { gemini: 'k1', groq: 'k2', openrouter: 'k3' },
    modelosPorProvedor: { openrouter: 'openai/gpt-4o' }, // pago deve ser bloqueado e virar openrouter/free!
    permitirPagos: false,
    instrucao: 'Roteiro de vídeo',
    executor: async ({ provedor, modelo }) => {
      chamadas.push({ provedor, modelo });
      if (provedor === 'gemini') throw Object.assign(new Error('429 rate limit'), { status: 429 });
      if (provedor === 'groq') throw Object.assign(new Error('502 bad gateway'), { status: 502 });
      return { texto: 'ok-openrouter', provedor, modelo };
    }
  });

  assert.equal(chamadas.length, 3);
  assert.equal(chamadas[2].provedor, 'openrouter');
  assert.equal(chamadas[2].modelo, 'openrouter/free');
  assert.equal(res.provedor, 'openrouter');
  assert.equal(res.fallbackUsado, true);
  assert.equal(res.tentativas.length, 2);
});

test('executarTextoComFallback bloqueia provedores pagos sem autorização e usa fallback local', async () => {
  const chamadas = [];
  const res = await executarTextoComFallback({
    provedorPreferido: 'anthropic',
    chavesPorProvedor: { anthropic: 'k-claude', openai: 'k-openai', gemini: 'k-gem' },
    permitirPagos: false,
    instrucao: 'Roteiro curto',
    executor: async ({ provedor }) => {
      chamadas.push(provedor);
      throw Object.assign(new Error('Quota exceeded'), { status: 429 });
    },
    fallbackLocal: async () => ({ texto: 'plano-local' })
  });

  assert.equal(chamadas.includes('anthropic'), false);
  assert.equal(chamadas.includes('openai'), false);
  assert.equal(res.provedor, 'local');
  assert.equal(res.texto, 'plano-local');
  assert.equal(res.fallbackUsado, true);
});
