import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.cwd());

test('Missao 8: projectManager esta realmente integrado ao ProjectVersionsPanel e montado no App.jsx', () => {
  const panel = fs.readFileSync(path.join(ROOT, 'src/features/studio/ProjectVersionsPanel.jsx'), 'utf8');
  const app = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');

  assert.match(panel, /criarProjetoCliente/);
  assert.match(panel, /salvarVersaoProjeto/);
  assert.match(panel, /duplicarProjetoCliente/);
  assert.match(panel, /restaurarVersaoProjeto/);
  assert.match(panel, /Modo local/);
  assert.match(panel, /Supabase autenticado/);
  assert.match(app, /ProjectVersionsPanel/);
});
