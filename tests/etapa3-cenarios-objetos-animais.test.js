import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CENARIOS_DETALHADOS,
  buscarCenariosDetalhados,
  aplicarAtmosferaCenario,
  CLIMAS_CENARIO,
  HORARIOS_CENARIO
} from '../src/modules/worlds/detailedScenes.js';
import { CATALOGO_OBJETOS, buscarObjetosCatalogo } from '../src/modules/worlds/objectsCatalog.js';
import { CATALOGO_ANIMAIS, CRIATURAS_FANTASTICAS_ANIMAIS } from '../src/modules/characters/animalsCatalog.js';

test('Etapa 3: objetos historicos e futuristas no catalogo', () => {
  assert.ok(CATALOGO_OBJETOS.length >= 27);
  assert.ok(buscarObjetosCatalogo('', 'historico').length >= 5);
  assert.ok(buscarObjetosCatalogo('', 'futurista').length >= 5);
  assert.equal(buscarObjetosCatalogo('holograma').length, 1);
  assert.equal(buscarObjetosCatalogo('espada').length, 1);
});

test('Etapa 3: busca de cenarios e atmosfera (horario + clima)', () => {
  assert.ok(buscarCenariosDetalhados('escola').length >= 1);
  assert.ok(buscarCenariosDetalhados('praia').length >= 1);
  assert.ok(CLIMAS_CENARIO.includes('tempestade'));
  assert.ok(HORARIOS_CENARIO.includes('entardecer'));

  const atm = aplicarAtmosferaCenario(CENARIOS_DETALHADOS.castelo, { periodo: 'entardecer', clima: 'neblina' });
  assert.equal(atm.periodo, 'entardecer');
  assert.equal(atm.clima, 'neblina');
  assert.notEqual(atm.filtroAtmosfera, 'none');
});

test('Etapa 3: preserva 11 animais base e adiciona criaturas fantasticas separadas', () => {
  assert.equal(CATALOGO_ANIMAIS.length, 11);
  assert.ok(CRIATURAS_FANTASTICAS_ANIMAIS.length >= 4);
});
