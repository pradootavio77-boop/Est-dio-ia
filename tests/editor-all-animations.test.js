import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('EditorCenas.jsx expõe todos os controles de animação, cenário, câmera, fala e arco emocional', () => {
  const ec = fs.readFileSync(new URL('../src/EditorCenas.jsx', import.meta.url), 'utf8');
  for (const campo of [
    'dialogue',
    'expression',
    'action',
    'camera',
    'transicao',
    'animal',
    'veiculo',
    'clima',
    'multidao',
    'periodoDia',
    'cenarioDetalhado',
    'planoCamera',
    'emocaoInicio',
    'emocaoFim'
  ]) {
    assert.ok(ec.includes(campo), `EditorCenas.jsx deve expor o campo ${campo}`);
  }
});

test('VideoComposition.jsx aplica cenários detalhados, sombra no chão e plano de câmera suave', () => {
  const vc = fs.readFileSync(new URL('../src/VideoComposition.jsx', import.meta.url), 'utf8');
  assert.ok(vc.includes('resolverCenarioDetalhado'));
  assert.ok(vc.includes('calcularTransformCamera'));
  assert.ok(vc.includes('cenarioDetalhado.sombraChao'));
  assert.ok(vc.includes('transformPlanoCamera.cssTransform'));
});
