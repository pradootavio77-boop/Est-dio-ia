import test from 'node:test';
import assert from 'node:assert/strict';
import {
  planejarSegmentosRender,
  criarCheckpointSegmentos,
  marcarSegmentoConcluido,
  obterSegmentosPendentes,
  gerarListaConcatFFmpeg
} from '../src/modules/render/segmentPlanner.js';

test('video de 10 minutos (600s) é segmentado e retoma apenas segmentos pendentes', () => {
  const scenes = Array.from({ length: 10 }, (_, i) => ({
    name: `Cena ${i + 1}`,
    durationInSeconds: 60,
    motor: i === 0 ? 'rig_3d' : 'rig_2d'
  }));
  const plano = planejarSegmentosRender({ scenes, maxSegundosPorSegmento: 30 });
  assert.equal(plano.totalSegundos, 600);
  assert.equal(plano.totalSegmentos, 20);
  assert.equal(plano.tem3D, true);

  let cp = criarCheckpointSegmentos(plano, {
    0: { outputPath: '/tmp/seg-0.mp4' },
    1: { outputPath: '/tmp/seg-1.mp4' }
  });
  assert.equal(cp.concluidos, 2);
  assert.equal(cp.progressoPct, 10);
  assert.equal(cp.completo, false);
  assert.equal(obterSegmentosPendentes(cp).length, 18);

  assert.throws(() => gerarListaConcatFFmpeg(cp), /segmentos pendentes/);

  for (let i = 2; i < 20; i += 1) {
    cp = marcarSegmentoConcluido(cp, i, `/tmp/seg-${i}.mp4`);
  }
  assert.equal(cp.completo, true);
  assert.equal(cp.progressoPct, 100);

  const lista = gerarListaConcatFFmpeg(cp);
  const linhas = lista.trim().split('\n');
  assert.equal(linhas.length, 20);
  assert.equal(linhas[0], "file '/tmp/seg-0.mp4'");
  assert.equal(linhas[19], "file '/tmp/seg-19.mp4'");
});
