import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FORMATOS_VIDEO,
  TIPOS_VIDEO,
  resolverFormatoVideo,
  resolverTipoVideo,
  planejarProducaoPorRoteiro
} from '../src/videoTemplates.js';

test('videoTemplates expõe formatos 16:9, 9:16 e 1:1 com suporte a 1080p e 4K', () => {
  assert.equal(Object.keys(FORMATOS_VIDEO).length, 3);
  assert.deepEqual(
    { w: resolverFormatoVideo('16:9').width, h: resolverFormatoVideo('16:9').height },
    { w: 1920, h: 1080 }
  );
  assert.deepEqual(
    { w: resolverFormatoVideo('9:16').width, h: resolverFormatoVideo('9:16').height },
    { w: 1080, h: 1920 }
  );
  assert.deepEqual(
    { w: resolverFormatoVideo('1:1').width, h: resolverFormatoVideo('1:1').height },
    { w: 1080, h: 1080 }
  );
  assert.equal(resolverFormatoVideo('16:9', '4k').width, 3840);
  assert.equal(resolverFormatoVideo('9:16', '4k').height, 3840);
});

test('videoTemplates cataloga os 13 tipos de vídeo com fallback seguro', () => {
  assert.equal(Object.keys(TIPOS_VIDEO).length, 13);
  assert.equal(resolverTipoVideo('animacao_3d').motor, 'rig_3d');
  assert.equal(resolverTipoVideo('realista').requerIAExterna, true);
  assert.equal(resolverTipoVideo('inexistente').id, 'animacao_2d');
});

test('planejarProducaoPorRoteiro escolhe motor, formato e câmera pelo roteiro', () => {
  const p3d = planejarProducaoPorRoteiro({ roteiro: 'Cena em 3D com Three.js e robô' });
  assert.equal(p3d.tipoVideo, 'animacao_3d');
  assert.equal(p3d.motor, 'rig_3d');
  assert.equal(p3d.formato, '16:9');

  const pVert = planejarProducaoPorRoteiro({ roteiro: 'Dica rápida para Reels e TikTok' });
  assert.equal(pVert.tipoVideo, 'vertical_social');
  assert.equal(pVert.formato, '9:16');
  assert.equal(pVert.width, 1080);
  assert.equal(pVert.height, 1920);

  const pEdu = planejarProducaoPorRoteiro({ roteiro: 'Aula educativa passo a passo' });
  assert.equal(pEdu.motor, 'educativo');
  assert.equal(pEdu.cameraPadrao, 'estatico');

  const pCine = planejarProducaoPorRoteiro({ roteiro: 'Documentário narrativo em cinema' });
  assert.equal(pCine.motor, 'cinematografico');
  assert.equal(pCine.cameraPadrao, 'drama_push');
});

import { prepararOpcoesRender } from '../server/mediaPolicy.js';
import { precisaRender3D } from '../render-service.js';

test('prepararOpcoesRender preserva videoType, aspectRatio, motor e numeração global', () => {
  const opcoes = prepararOpcoesRender({
    title: 'Teste Fase 1',
    videoType: 'animacao_3d',
    aspectRatio: '9:16',
    motor: 'rig_3d',
    estiloVisual: 'P&B Cinema',
    resolution: '1080p',
    sceneNumber: 3,
    totalScenes: 7,
    scenes: [{ name: 'Cena 3', motor: 'rig_3d' }]
  }, { porta: 3001 });

  assert.equal(opcoes.videoType, 'animacao_3d');
  assert.equal(opcoes.aspectRatio, '9:16');
  assert.equal(opcoes.motor, 'rig_3d');
  assert.equal(opcoes.estiloVisual, 'P&B Cinema');
  assert.equal(opcoes.resolution, '1080p');
  assert.equal(opcoes.sceneNumber, 3);
  assert.equal(opcoes.totalScenes, 7);

  const invalido = prepararOpcoesRender({
    videoType: 'hack',
    aspectRatio: '99:99',
    motor: 'desconhecido'
  }, { porta: 3001 });
  assert.equal(invalido.videoType, undefined);
  assert.equal(invalido.aspectRatio, undefined);
  assert.equal(invalido.motor, undefined);
});

test('precisaRender3D detecta cenas e projetos 3D sem afetar 2D', () => {
  assert.equal(precisaRender3D({ videoType: 'animacao_2d', scenes: [{ motor: 'rig_2d' }] }), false);
  assert.equal(precisaRender3D({ videoType: 'animacao_3d' }), true);
  assert.equal(precisaRender3D({ motor: 'rig_3d' }), true);
  assert.equal(precisaRender3D({ scenes: [{ characterRenderMode: 'rig_3d' }] }), true);
  assert.equal(precisaRender3D({ scenes: [{ motor: 'rig_3d' }] }), true);
});
