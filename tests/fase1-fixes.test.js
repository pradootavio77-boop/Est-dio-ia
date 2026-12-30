import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Fase 1: src/main.jsx importa ./style.css para incluir estilos no build Vite/Vercel', () => {
  const src = fs.readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  assert.match(src, /import\s+['"]\.\/style\.css['"]/);
});

test('Fase 1: src/style.css desativa sticky no mobile e define contraste para <option>', () => {
  const css = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.ms-preview-sticky'));
  assert.ok(css.includes('position: static;'));
  assert.ok(css.includes('@media (min-width: 861px)'));
  assert.ok(css.includes('select option'));
});

test('Fase 1: CharacterCreator.jsx sincroniza modoPrevia ao aplicar preset 3D e remove sticky inline', () => {
  const src = fs.readFileSync(new URL('../src/CharacterCreator.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('setModoPrevia(modoPreset)'));
  assert.ok(src.includes("characterRenderMode === 'rig_3d' ? '3d' : '2d'"));
  assert.ok(src.includes('ms-preview-sticky'));
  assert.equal(src.includes("position: 'sticky', top: 16"), false);
});
