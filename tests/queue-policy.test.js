import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularPrioridadeJob,
  ordenarFilaJusta,
  criarControladorCotaDiaria,
  estimarCapacidadeDiaria
} from '../server/queuePolicy.js';

test('ordenarFilaJusta prioriza 2D/vertical curtos antes de 3D longos preservando ordem FIFO', () => {
  const jobs = [
    { id: '3d-longo', videoType: 'animacao_3d', durationInSeconds: 90, criadoEm: 1 },
    { id: '2d-medio', videoType: 'animacao_2d', durationInSeconds: 60, criadoEm: 2 },
    { id: 'reels-curto', videoType: 'vertical_social', durationInSeconds: 15, criadoEm: 3 },
    { id: '3d-curto', videoType: 'animacao_3d', durationInSeconds: 20, criadoEm: 4 },
    { id: '2d-curto', videoType: 'animacao_2d', durationInSeconds: 25, criadoEm: 5 }
  ];

  assert.equal(calcularPrioridadeJob(jobs[2]), 1);
  assert.equal(calcularPrioridadeJob(jobs[0]), 4);

  const ordenados = ordenarFilaJusta(jobs).map(j => j.id);
  assert.deepEqual(ordenados, ['reels-curto', '2d-curto', '2d-medio', '3d-curto', '3d-longo']);
});

test('criarControladorCotaDiaria isola usuários e bloqueia excesso de 3D sem bloquear outra conta', () => {
  const ctrl = criarControladorCotaDiaria({ limiteDiarioTotal: 3, limiteDiario3D: 1, limiteSegundos3DPorDia: 60 });
  const dia = new Date('2026-12-28T12:00:00Z');

  assert.equal(ctrl.verificar({ userId: 'u1', videoType: 'animacao_3d', durationInSeconds: 30 }, dia).permitido, true);
  ctrl.registrar({ userId: 'u1', videoType: 'animacao_3d', durationInSeconds: 30 }, dia);

  // u1 bloqueado no 2º 3D
  const bloqueio3D = ctrl.verificar({ userId: 'u1', videoType: 'animacao_3d', durationInSeconds: 15 }, dia);
  assert.equal(bloqueio3D.permitido, false);
  assert.match(bloqueio3D.motivo, /3D/);

  // u2 segue totalmente liberado
  assert.equal(ctrl.verificar({ userId: 'u2', videoType: 'animacao_3d', durationInSeconds: 30 }, dia).permitido, true);

  // u1 ainda pode renderizar 2D até bater o total diário
  assert.equal(ctrl.verificar({ userId: 'u1', videoType: 'animacao_2d', durationInSeconds: 20 }, dia).permitido, true);
});

test('estimarCapacidadeDiaria confirma meta de 60 vídeos/dia com base no benchmark real', () => {
  const w1 = estimarCapacidadeDiaria({ workers: 1, duracaoMediaSegundos: 60 });
  const w2 = estimarCapacidadeDiaria({ workers: 2, duracaoMediaSegundos: 60 });

  assert.equal(w1.atingeMeta60_2d, true);
  assert.equal(w2.atingeMeta60_2d, true);
  assert.ok(w2.videos2dPorDia > w1.videos2dPorDia);
  assert.ok(w2.videos3dPorDia >= 60);
});
