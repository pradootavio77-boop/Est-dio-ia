import test from 'node:test';
import assert from 'node:assert/strict';

import { AGENTES } from '../agents/registry.js';
import { PROVEDORES_GRATUITOS_ORDEM } from '../server/aiProviders.js';

test('Etapa 8: 12 agentes especializados registrados com ordem de fallback gratuita', () => {
  assert.equal(AGENTES.length, 12);
  const ids = new Set(AGENTES.map(a => a.id));
  assert.equal(ids.size, 12);
  for (const ag of AGENTES) {
    assert.ok((ag.name || ag.nome || ag.id).length > 1);
  }
  assert.ok(Array.isArray(PROVEDORES_GRATUITOS_ORDEM));
  assert.ok(PROVEDORES_GRATUITOS_ORDEM.includes('gemini'));
  assert.ok(PROVEDORES_GRATUITOS_ORDEM.includes('openrouter'));
});
