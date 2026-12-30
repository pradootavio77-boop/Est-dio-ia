import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Etapa 6: EditorCenas.jsx possui duplicacao de cena, confirmacao de exclusao, horario e clima', () => {
  const src = fs.readFileSync('src/EditorCenas.jsx', 'utf8');
  assert.ok(src.includes('clonarCenaComAjustes'));
  assert.ok(src.includes('duplicarCena'));
  assert.ok(src.includes('window.confirm'));
  assert.ok(src.includes('HORARIOS_CENARIO'));
  assert.ok(src.includes('CLIMAS_CENARIO'));
});
