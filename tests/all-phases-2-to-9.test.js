import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PRESETS_FAIXA_ETARIA,
  PRESETS_PROFISSOES,
  PRESETS_FANTASIA,
  TONS_DE_PELE_DISPONIVEIS
} from '../src/modules/characters/presets.js';
import { CATALOGO_ANIMAIS, buscarAnimais, calcularPoseAcaoAnimal } from '../src/modules/characters/animalsCatalog.js';
import { EMOCOES_COMPLETAS, ACOES_ATUACAO_COMPLETAS } from '../src/modules/animation/actingEngine.js';
import { BIBLIOTECA_MOVIMENTOS_PRO } from '../src/modules/animation/extendedKinematics.js';
import { EFEITOS_CODIGO } from '../src/modules/vfx/postProcessing.js';
import {
  CENARIOS_DETALHADOS,
  PLANOS_CAMERA,
  aplicarPeriodoDiaNoite,
  calcularTransformCamera
} from '../src/modules/worlds/detailedScenes.js';
import { CATALOGO_OBJETOS, calcularEstadoPorta } from '../src/modules/worlds/objectsCatalog.js';
import { VOZES_PTBR_PADRAO, EFEITOS_SONOROS_PROCEDURAIS, MUSICAS_POR_EMOCAO, normalizarVolumesAudio } from '../src/modules/audio/sfxAndMusicCatalog.js';
import { TEMPLATES_PRODUCAO } from '../src/modules/templates/templateCatalog.js';

test('Fase 4: personagens expandidos (idades, profissoes, fantasia) e 11 animais', () => {
  assert.ok(PRESETS_FAIXA_ETARIA.length >= 6);
  assert.ok(PRESETS_PROFISSOES.length >= 6);
  assert.ok(PRESETS_FANTASIA.length >= 5);
  assert.ok(TONS_DE_PELE_DISPONIVEIS.length >= 6);

  assert.equal(CATALOGO_ANIMAIS.length, 11);
  assert.equal(buscarAnimais('leao').length, 1);
  assert.equal(buscarAnimais('macaco').length, 1);
  const poseCorrer = calcularPoseAcaoAnimal('correr', 15, 30);
  assert.equal(poseCorrer.acao, 'correr');
  assert.ok(poseCorrer.velocidade > 1);
});

test('Fase 5 e 6: 26+ efeitos por codigo, 27 cenarios dia/noite e 17 objetos/veiculos', () => {
  assert.ok(EFEITOS_CODIGO.length >= 26);
  assert.ok(Object.keys(CENARIOS_DETALHADOS).length >= 27);
  assert.ok(CATALOGO_OBJETOS.length >= 17);

  const noite = aplicarPeriodoDiaNoite(CENARIOS_DETALHADOS.praia, 'noite');
  assert.equal(noite.periodo, 'noite');
  assert.notEqual(noite.filtroPeriodo, 'none');

  const porta = calcularEstadoPorta(1, 'abrindo');
  assert.equal(porta.abertura, 1);
  assert.equal(porta.anguloDeg, -78);
});

test('Fase 7, 8 e 9: atuacao completa, camera, audio PT-BR sem direitos autorais e 12 templates', () => {
  assert.ok(EMOCOES_COMPLETAS.sono);
  assert.ok(ACOES_ATUACAO_COMPLETAS.includes('telefonar'));
  assert.ok(BIBLIOTECA_MOVIMENTOS_PRO.includes('dirigir'));

  assert.ok(PLANOS_CAMERA.flashback);
  const cam = calcularTransformCamera({ plano: 'tremor_camera', progresso: 0.4 });
  assert.equal(cam.plano, 'tremor_camera');
  assert.ok(cam.cssTransform.includes('scale('));

  assert.ok(VOZES_PTBR_PADRAO.length >= 5);
  assert.ok(EFEITOS_SONOROS_PROCEDURAIS.length >= 6);
  assert.ok(MUSICAS_POR_EMOCAO.length >= 6);
  assert.deepEqual(normalizarVolumesAudio({ voz: 1.5, sfx: -1, musica: 0.3 }), { voz: 1, sfx: 0, musica: 0.3 });

  assert.ok(TEMPLATES_PRODUCAO.length >= 12);
});

test('UI: Duplicar personagem, Baixar capa PNG e seletores conectados no app', () => {
  const creator = fs.readFileSync('src/CharacterCreator.jsx', 'utf8');
  assert.ok(creator.includes('duplicarPersonagem'));

  const bar = fs.readFileSync('src/features/studio/ProductionQualityBar.jsx', 'utf8');
  assert.ok(bar.includes('exportarCapaPNG'));

  const editor = fs.readFileSync('src/EditorCenas.jsx', 'utf8');
  assert.ok(editor.includes('EFEITOS_CODIGO'));
  assert.ok(editor.includes('CATALOGO_ANIMAIS'));
  assert.ok(editor.includes('CATALOGO_OBJETOS'));
});
