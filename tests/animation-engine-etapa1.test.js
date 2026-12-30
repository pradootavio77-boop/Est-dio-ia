import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularPoseCorporal, calcularPiscada } from '../src/modules/animation/motionEngine.js';
import {
  EMOCOES_COMPLETAS,
  interpolarEmocaoCena,
  calcularOlharEContatoVisual,
  calcularSquashStretch,
  aplicarPrincipiosAnimacao,
  selecionarGestoPorIntencao
} from '../src/modules/animation/actingEngine.js';
import {
  BIBLIOTECA_MOVIMENTOS_PRO,
  calcularSimulacaoFisicaSimples,
  calcularCicloAnimal,
  calcularMovimentoVeiculo,
  gerarDistribuicaoMultidao
} from '../src/modules/animation/extendedKinematics.js';
import {
  CENARIOS_TESTE_ANIMACAO,
  avaliarQualidadeAnimacaoCena
} from '../src/modules/quality/animationSceneEvaluator.js';

test('Etapa 1 (Módulos 2-3): 14 emoções, evolução suave, contato visual e gesto por intenção', () => {
  assert.equal(Object.keys(EMOCOES_COMPLETAS).length, 14);
  const inicio = interpolarEmocaoCena('surpresa', 'alivio', 0);
  const meio = interpolarEmocaoCena('surpresa', 'alivio', 0.5);
  const fim = interpolarEmocaoCena('surpresa', 'alivio', 1);
  assert.ok(inicio.browLift > meio.browLift && meio.browLift > fim.browLift);

  const olhar = calcularOlharEContatoVisual({ origem: { x: 0, y: 0 }, alvo: { x: 3, y: 0 }, frame: 10, fps: 30 });
  assert.equal(olhar.contatoVisual, true);
  assert.ok(olhar.gazeX > 0.8);

  assert.equal(selecionarGestoPorIntencao('Olá, bom dia!'), 'acenar');
  assert.equal(selecionarGestoPorIntencao('Olha ali na janela'), 'apontar');
  assert.equal(selecionarGestoPorIntencao('Conseguimos! Parabéns!'), 'comemorar');
});

test('Etapa 1 (Módulo 4): princípios clássicos, squash/stretch preservando volume e piscada real', () => {
  const sq = calcularSquashStretch(8, 0.25);
  assert.ok(sq.scaleY > 1);
  assert.ok(Math.abs(sq.volumePreservado - 1) <= 0.01);

  const ant = aplicarPrincipiosAnimacao({ frame: 2, duracaoFrames: 60, antecipacaoFrames: 8, followThroughFrames: 10 });
  const acao = aplicarPrincipiosAnimacao({ frame: 30, duracaoFrames: 60, antecipacaoFrames: 8, followThroughFrames: 10 });
  const ft = aplicarPrincipiosAnimacao({ frame: 55, duracaoFrames: 60, antecipacaoFrames: 8, followThroughFrames: 10 });
  assert.equal(ant.fase, 'antecipacao');
  assert.equal(acao.fase, 'acao');
  assert.equal(ft.fase, 'follow_through');

  // Piscada varia ao longo de 4s
  const valores = Array.from({ length: 120 }, (_, f) => calcularPiscada(f, 30, 0));
  assert.ok(Math.max(...valores) > 0.5 && Math.min(...valores) === 0);
  assert.ok(BIBLIOTECA_MOVIMENTOS_PRO.length >= 16);
});

test('Etapa 1 (Módulos 5, 6, 13, 14): física sem atravessar chão, animais, veículos e multidão sem colisão', () => {
  const queda = calcularSimulacaoFisicaSimples({ y0: 2, vy0: 0, tempoSeg: 1.5, chaoY: 0, restituicao: 0.45 });
  assert.ok(queda.y >= 0);
  assert.equal(queda.quicou, true);

  const cao0 = calcularCicloAnimal({ especie: 'cao', frame: 0, fps: 30 });
  const cao10 = calcularCicloAnimal({ especie: 'cao', frame: 10, fps: 30 });
  assert.notEqual(cao0.pataDiantEsq, cao10.pataDiantEsq);
  const ave = calcularCicloAnimal({ especie: 'passaro', frame: 5, fps: 30 });
  assert.ok('asaEsq' in ave && 'asaDir' in ave);

  const v1 = calcularMovimentoVeiculo({ tipo: 'carro', frame: 15, fps: 30, velocidadeMs: 8 });
  const v2 = calcularMovimentoVeiculo({ tipo: 'carro', frame: 30, fps: 30, velocidadeMs: 8 });
  assert.ok(v2.rotacaoRodaRad > v1.rotacaoRodaRad);

  const crowd = gerarDistribuicaoMultidao({ quantidade: 10, larguraM: 12, profundidadeM: 6, espacamentoMinM: 1.2 });
  assert.equal(crowd.length, 10);
  for (let i = 0; i < crowd.length; i++) {
    for (let j = i + 1; j < crowd.length; j++) {
      const dist = Math.hypot(crowd[i].x - crowd[j].x, crowd[i].z - crowd[j].z);
      assert.ok(dist >= 0.9, `Colisão detectada entre ${crowd[i].id} e ${crowd[j].id}`);
    }
  }
});

test('Etapa 1 (Módulos 20 e 23): 10 cenários obrigatórios e avaliador de qualidade não destrutivo', () => {
  assert.equal(CENARIOS_TESTE_ANIMACAO.length, 10);
  // Verifica que poses realmente mudam entre frames
  const p0 = calcularPoseCorporal({ action: 'correr', frame: 0, fps: 30 });
  const p8 = calcularPoseCorporal({ action: 'correr', frame: 8, fps: 30 });
  assert.notEqual(p0.armLeft, p8.armLeft);

  const ruim = avaliarQualidadeAnimacaoCena({
    posicaoY: -0.5,
    chaoY: 0,
    temFala: true,
    lipSyncAtivo: false,
    personagens: 2,
    reacaoOuvinte: false,
    roupaAnteriorId: 'a',
    roupaId: 'b'
  });
  assert.equal(ruim.aprovada, false);
  assert.ok(ruim.alertas.length >= 4);
  assert.ok(ruim.sugestoes.length >= 4);

  const boa = avaliarQualidadeAnimacaoCena({
    posicaoY: 0,
    chaoY: 0,
    temFala: true,
    lipSyncAtivo: true,
    personagens: 2,
    reacaoOuvinte: true,
    cenarioId: 'sala-estar',
    roupaAnteriorId: 'a',
    roupaId: 'a'
  });
  assert.equal(boa.aprovada, true);
  assert.equal(boa.score, 100);
});
