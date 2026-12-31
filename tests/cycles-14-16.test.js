import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validarReferenciaVisual,
  agruparReferenciasPorTipo
} from '../src/modules/visuals/referenceValidator.js';
import {
  construirCatalogoRecursos,
  buscarRecursosCatalogo
} from '../src/modules/library/assetCatalog.js';
import { listarStatusRecursosExternos } from '../src/modules/contracts/externalContracts.js';

const PNG_1X1_BASE64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=';

test('Ciclo 15 (Dept 8): validarReferenciaVisual aceita PNG data URL valido e rejeita invalido', () => {
  const ok = validarReferenciaVisual({ dataUrl: PNG_1X1_BASE64, tipo: 'personagem', rotulo: 'Lucas frente' });
  assert.equal(ok.valida, true);
  assert.equal(ok.referencia.tipo, 'personagem');

  const bad = validarReferenciaVisual({ dataUrl: 'https://externo.invalid/foto.png', tipo: 'cenario' });
  assert.equal(bad.valida, false);
  assert.ok(bad.erros.length > 0);

  const grupos = agruparReferenciasPorTipo([ok.referencia, { id: 'r2', tipo: 'inexistente' }]);
  assert.equal(grupos.personagem.length, 1);
  assert.equal(grupos.estilo.length, 1);
});

test('Ciclo 15 (Dept 18): assetCatalog agrega personagens, cores e templates pesquisaveis', () => {
  const todos = construirCatalogoRecursos();
  assert.ok(todos.length >= 9);
  const templates = buscarRecursosCatalogo({ categoria: 'template' });
  assert.ok(templates.length >= 3);
  const noir = buscarRecursosCatalogo({ query: 'noir' });
  assert.ok(noir.some(item => item.categoria === 'cor'));
  assert.ok(noir.some(item => item.categoria === 'template'));
});

test('Ciclo 16: contratos externos declaram disponibilidade=false com motivo honesto', () => {
  const lista = listarStatusRecursosExternos();
  assert.equal(lista.length, 5);
  for (const item of lista) {
    assert.equal(item.disponivel, false);
    assert.ok(item.motivo.length > 10);
  }
});
