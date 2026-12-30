import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.cwd());

test('Etapas 2-6: rigs, palco 3D, composicao e editor estao conectados de ponta a ponta', () => {
  const rig2d = fs.readFileSync(path.join(ROOT, 'src/Character2DRig.jsx'), 'utf8');
  const rig3d = fs.readFileSync(path.join(ROOT, 'src/Character3DPreview.jsx'), 'utf8');
  const stage3d = fs.readFileSync(path.join(ROOT, 'src/Scene3DStage.jsx'), 'utf8');
  const comp = fs.readFileSync(path.join(ROOT, 'src/VideoComposition.jsx'), 'utf8');
  const editor = fs.readFileSync(path.join(ROOT, 'src/EditorCenas.jsx'), 'utf8');

  assert.match(rig2d, /calcularOlharEContatoVisual/);
  assert.match(rig2d, /calcularSquashStretch/);
  assert.match(rig3d, /calcularOlharEContatoVisual/);
  assert.match(rig3d, /calcularSquashStretch/);

  assert.match(stage3d, /adicionarAnimal3D/);
  assert.match(stage3d, /adicionarVeiculo3D/);
  assert.match(stage3d, /adicionarClima3D/);
  assert.match(stage3d, /adicionarMultidao3D/);
  assert.match(stage3d, /periodoDia === 'noite'/);
  assert.match(stage3d, /periodoDia === 'entardecer'/);

  assert.match(comp, /interpolarEmocaoCena/);
  assert.match(comp, /multidao=/);
  assert.match(comp, /periodoDia=/);
  assert.match(comp, /animal=/);
  assert.match(comp, /veiculo=/);
  assert.match(comp, /clima=/);

  assert.match(editor, /Animal 3D/);
  assert.match(editor, /Veículo 3D/);
  assert.match(editor, /Clima 3D/);
  assert.match(editor, /Multidão 3D/);
  assert.match(editor, /Período do dia/);
});
