import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  aplicarExpressaoMorphTargets,
  CATALOGO_LICENCAS_GLB_GRATUITAS,
  mapearOssosPadrao
} from '../src/modules/characters/glbRigLoader.js';
import {
  calcularTransformCamera,
  FORMATO_VERTICAL_PADRAO,
  resolverCenarioDetalhado,
  segmentarLegendaPalavraPorPalavra
} from '../src/modules/worlds/detailedScenes.js';

test('Fase 2: glbRigLoader mapeia ossos padrão e aplica expressões faciais via morph targets', () => {
  const boneHead = { isBone: true, name: 'mixamorig:Head' };
  const boneLeftArm = { isBone: true, name: 'LeftUpperArm' };
  const fakeRoot = {
    traverse(fn) {
      fn(boneHead);
      fn(boneLeftArm);
    }
  };
  const ossos = mapearOssosPadrao(fakeRoot);
  assert.equal(ossos.head, boneHead);
  assert.equal(ossos.leftArm, boneLeftArm);

  const mesh = {
    morphTargetDictionary: { mouthSmileLeft: 0, mouthSmileRight: 1, jawOpen: 2 },
    morphTargetInfluences: [0, 0, 0]
  };
  const aplicados = aplicarExpressaoMorphTargets([mesh], { sorriso: 0.8, fala: 0.5 });
  assert.ok(aplicados >= 3);
  assert.equal(mesh.morphTargetInfluences[0], 0.8);
  assert.equal(mesh.morphTargetInfluences[1], 0.8);
  assert.equal(mesh.morphTargetInfluences[2], 0.5);
  assert.ok(CATALOGO_LICENCAS_GLB_GRATUITAS.every(c => c.custo === 'R$ 0'));
});

test('Fase 3: detailedScenes resolve escola/fazenda/casa e calcula câmera 9:16 suave', () => {
  assert.equal(resolverCenarioDetalhado('Aula na escola')?.id, 'escola');
  assert.equal(resolverCenarioDetalhado('Dia na fazenda')?.id, 'fazenda');
  assert.equal(resolverCenarioDetalhado('Sala de casa')?.id, 'casa');
  assert.equal(FORMATO_VERTICAL_PADRAO.width, 1080);
  assert.equal(FORMATO_VERTICAL_PADRAO.height, 1920);

  const inicio = calcularTransformCamera({ plano: 'zoom_suave', progresso: 0 });
  const fim = calcularTransformCamera({ plano: 'zoom_suave', progresso: 1 });
  assert.ok(fim.escala > inicio.escala);
  assert.match(fim.cssTransform, /^scale\(/);
});

test('Fase 3: segmentarLegendaPalavraPorPalavra destaca palavra ativa corretamente', () => {
  const frase = 'Clara entrou na escola e sorriu para todos';
  const seg0 = segmentarLegendaPalavraPorPalavra(frase, 0, { maxPorBloco: 4 });
  assert.deepEqual(seg0.palavras, ['Clara', 'entrou', 'na', 'escola']);
  assert.equal(seg0.indiceAtivo, 0);

  const segFim = segmentarLegendaPalavraPorPalavra(frase, 0.99, { maxPorBloco: 4 });
  assert.deepEqual(segFim.palavras, ['e', 'sorriu', 'para', 'todos']);
  assert.equal(segFim.indiceAtivo, 3);
});

test('Fase 3: VideoComposition.jsx integra legendas palavra por palavra com contorno preto', () => {
  const src = fs.readFileSync(new URL('../src/VideoComposition.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('segmentarLegendaPalavraPorPalavra'));
  assert.ok(src.includes('WebkitTextStroke'));
});
