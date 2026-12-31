import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PRESETS_CRIATURAS,
  listarCatalogoPersonagensUnificado,
  buscarPersonagensCatalogo,
  calcularHashIdentidadeVisual,
  verificarConsistenciaIdentidade
} from '../src/modules/characters/presets.js';

test('Etapa 2: criaturas fantasticas e catalogo unificado pesquisavel', () => {
  assert.ok(PRESETS_CRIATURAS.length >= 6);
  const todos = listarCatalogoPersonagensUnificado();
  assert.ok(todos.length >= 26);

  assert.ok(buscarPersonagensCatalogo({ query: 'medico' }).length >= 1);
  assert.ok(buscarPersonagensCatalogo({ query: 'dragao' }).length >= 1);
  assert.ok(buscarPersonagensCatalogo({ categoria: 'criatura' }).length === PRESETS_CRIATURAS.length);
  assert.ok(buscarPersonagensCatalogo({ categoria: 'profissao' }).length >= 6);
});

test('Etapa 2: identidade visual persistente detecta divergencias entre cenas', () => {
  const base = { skin: '#c68b67', hairColor: '#2b1a12', hairStyle: 'curto', outfitColor: '#2563eb', eyes: '#1e1b18', bodyType: 'Padrão' };
  const igual = { ...base };
  const alterado = { ...base, outfitColor: '#ef4444' };

  assert.equal(calcularHashIdentidadeVisual(base), calcularHashIdentidadeVisual(igual));
  const ok = verificarConsistenciaIdentidade(base, igual);
  assert.equal(ok.consistente, true);
  assert.equal(ok.divergencias.length, 0);

  const err = verificarConsistenciaIdentidade(base, alterado);
  assert.equal(err.consistente, false);
  assert.equal(err.divergencias.length, 1);
  assert.equal(err.divergencias[0].campo, 'outfitColor');
});

test('Etapa 2: CharacterCreator.jsx integra busca e filtro da biblioteca de presets', () => {
  const src = fs.readFileSync('src/CharacterCreator.jsx', 'utf8');
  assert.ok(src.includes('buscarPersonagensCatalogo'));
  assert.ok(src.includes('buscaPreset'));
  assert.ok(src.includes('categoriaPreset'));
  assert.ok(src.includes('Criaturas'));
});
