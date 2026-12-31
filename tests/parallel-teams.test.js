import test from 'node:test';
import assert from 'node:assert/strict';

import { criarPersonagemDePreset, obterMaterialPBR } from '../src/modules/characters/presets.js';
import { calcularPoseCorporal, obterParametrosExpressao } from '../src/modules/animation/motionEngine.js';
import { construirCenarioPorDescricao } from '../src/modules/worlds/worldBuilder.js';
import { construirPromptPersonagem, planejarUpscaleImagem } from '../src/modules/visuals/promptBuilder.js';
import { planejarDirecaoCenas } from '../src/modules/direction/directorEngine.js';
import { calcularVolumeMusicaComDucking, extrairJanelasVozDasCenas } from '../src/modules/audio/audioMixer.js';
import {
  criarHistoricoTimeline,
  aplicarAcaoTimeline,
  desfazerTimeline,
  refazerTimeline,
  dividirClipeNoTempo,
  ajustarVelocidadeClipe
} from '../src/modules/editor/timelineEngine.js';
import { obterFiltroCor, gerarParticulasDeterministicas } from '../src/modules/vfx/postProcessing.js';
import { planejarSegmentosRender } from '../src/modules/render/segmentPlanner.js';
import { EQUIPES_OPERACAO, detectarConflitosArquivos } from '../server/teamCoordinator.js';
import { salvarRascunhoLocal, carregarRascunhoLocal } from '../src/modules/library/autoSave.js';

test('Equipe 1: presets 2D/3D e materiais PBR consistentes', () => {
  const c = criarPersonagemDePreset('preset-exploradora-3d', { name: 'Sofia' });
  assert.equal(c.name, 'Sofia');
  assert.equal(c.characterRenderMode, 'rig_3d');
  assert.ok(c.consistenciaHash.includes('rabo_cavalo'));
  assert.equal(obterMaterialPBR('metal').metalness, 0.85);
});

test('Equipe 2: pose biomecanica deterministica e expressoes faciais', () => {
  const correr = calcularPoseCorporal({ action: 'correr', frame: 15, fps: 30 });
  const parado = calcularPoseCorporal({ action: 'parado', frame: 15, fps: 30 });
  assert.ok(correr.torsoLean > parado.torsoLean);
  assert.ok(obterParametrosExpressao('Surpreso').browLift > 0.2);
});

test('Equipe 3: worldBuilder detecta bioma, clima e iluminacao', () => {
  const mundo = construirCenarioPorDescricao('Cidade futurista com chuva e portal luminoso');
  assert.equal(mundo.bioma, 'cidade');
  assert.equal(mundo.clima, 'chuva');
  assert.equal(mundo.efeitoParticulas, 'chuva');
});

test('Equipe 4: prompt de personagem consistente e calculo de upscale', () => {
  const p = construirPromptPersonagem({ name: 'Lucas', hairStyle: 'cacheado', accessoriesList: ['oculos'] });
  assert.match(p, /Lucas/);
  assert.match(p, /oculos/);
  const up = planejarUpscaleImagem({ width: 512, height: 512, target: '1080p' });
  assert.equal(up.precisaUpscale, true);
  assert.ok(up.destino.width >= 1080);
});

test('Equipe 5: diretor virtual evita repetir camera e numera cenas globalmente', () => {
  const dir = planejarDirecaoCenas([
    { name: 'C1', action: 'correr', dialogue: 'Oi' },
    { name: 'C2', action: 'correr', dialogue: '' }
  ]);
  assert.equal(dir[0].sceneNumber, 1);
  assert.equal(dir[0].totalScenes, 2);
  assert.notEqual(dir[0].camera, dir[1].camera);
});

test('Equipe 6: ducking reduz musica durante janelas de fala', () => {
  const janelas = extrairJanelasVozDasCenas([{ dialogue: 'Oi' }, { dialogue: '' }], [5, 5]);
  assert.equal(janelas.length, 1);
  const vFala = calcularVolumeMusicaComDucking({ tempoSegundos: 2.0, janelasVoz: janelas });
  const vSil = calcularVolumeMusicaComDucking({ tempoSegundos: 8.0, janelasVoz: janelas });
  assert.ok(vFala < vSil);
});

test('Equipe 7: timeline suporta split, velocidade e undo/redo imutavel', () => {
  let h = criarHistoricoTimeline({ clips: [{ id: 'k1', start: 0, duration: 10 }] });
  const cortados = dividirClipeNoTempo(h.presente.clips, 'k1', 4);
  assert.equal(cortados.length, 2);
  assert.equal(cortados[0].duration, 4);
  assert.equal(cortados[1].duration, 6);
  const acelerados = ajustarVelocidadeClipe(cortados, 'k1-b', 2);
  assert.equal(acelerados[1].duration, 3);
  h = aplicarAcaoTimeline(h, { clips: acelerados });
  assert.equal(desfazerTimeline(h).presente.clips.length, 1);
  assert.equal(refazerTimeline(desfazerTimeline(h)).presente.clips.length, 2);
});

test('Equipe 8: filtros de cor e particulas deterministicas', () => {
  assert.match(obterFiltroCor('noir_dramatico').cssFilter, /grayscale/);
  const p1 = gerarParticulasDeterministicas({ tipo: 'chuva', quantidade: 10, frame: 12 });
  const p2 = gerarParticulasDeterministicas({ tipo: 'chuva', quantidade: 10, frame: 12 });
  assert.deepEqual(p1, p2);
});

test('Equipe 9: segmentPlanner divide cenas longas e ativa swangle apenas em 3D', () => {
  const plano = planejarSegmentosRender({
    scenes: [{ motor: 'rig_2d' }, { motor: 'rig_3d' }],
    sceneDurations: [65, 20],
    maxSegundosPorSegmento: 30
  });
  assert.equal(plano.tem3D, true);
  assert.equal(plano.totalSegundos, 85);
  assert.equal(plano.segmentos[0].gl, null);
  assert.equal(plano.segmentos[plano.segmentos.length - 1].gl, 'swangle');
  assert.equal(plano.segmentos[plano.segmentos.length - 1].concurrency, 1);
});

test('Equipe 10: coordenador registra as 12 equipes sem conflito de arquivos', () => {
  assert.equal(EQUIPES_OPERACAO.length, 12);
  assert.deepEqual(detectarConflitosArquivos(), []);
});

test('Equipe 11: autosave versionado e isolado por usuario', () => {
  const map = new Map();
  const fakeStorage = { getItem: k => map.get(k) || null, setItem: (k, v) => map.set(k, v) };
  const r1 = salvarRascunhoLocal(fakeStorage, 'user-a', 'proj-1', { title: 'V1' });
  const r2 = salvarRascunhoLocal(fakeStorage, 'user-a', 'proj-1', { title: 'V2' });
  assert.equal(r1.revision, 1);
  assert.equal(r2.revision, 2);
  assert.equal(carregarRascunhoLocal(fakeStorage, 'user-a', 'proj-1').data.title, 'V2');
  assert.equal(carregarRascunhoLocal(fakeStorage, 'user-b', 'proj-1'), null);
});

import { prepararOpcoesRender } from '../server/mediaPolicy.js';

test('Ciclo 3: mediaPolicy preserva colorGrade valido e descarta valor desconhecido', () => {
  const ok = prepararOpcoesRender({ title: 'T', scenes: [{ id: '1' }], colorGrade: 'noir_dramatico' }, { porta: 3000 });
  assert.equal(ok.colorGrade, 'noir_dramatico');
  const invalido = prepararOpcoesRender({ title: 'T', scenes: [{ id: '1' }], colorGrade: 'hacker_css' }, { porta: 3000 });
  assert.equal(invalido.colorGrade, undefined);
});
