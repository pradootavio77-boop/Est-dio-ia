import test from 'node:test';
import assert from 'node:assert/strict';
import { executarPipelineAgentes } from '../agents/orchestrator.js';
import { AGENTES } from '../agents/registry.js';

function criarRespostasIA() {
  return {
    script: {
      title: 'Título IA',
      scenes: [
        {
          name: 'Cena IA 1',
          description: 'Lia corre pela floresta ao amanhecer.',
          dialogue: 'Lia: Vamos encontrar a luz!',
          action: 'correr',
          background: '#112233',
          durationInSeconds: 4
        },
        {
          name: 'Cena IA 2',
          description: 'Lia comemora ao encontrar a luz.',
          dialogue: '',
          action: 'comemorar',
          background: '#445566',
          durationInSeconds: 6
        }
      ]
    },
    avatar: {
      fichas: [
        { nome: 'Lia', tracosFixos: 'cabelo azul, casaco amarelo', expressaoPadrao: 'determinada' }
      ]
    },
    mundo: {
      cenarios: [
        { cena: 1, nome: 'Floresta IA', corFundo: '#0a1b2c', ambienteSugerido: 'Floresta densa ao amanhecer' },
        { cena: 2, nome: 'Clareira IA', corFundo: '#102030', ambienteSugerido: 'Clareira iluminada' }
      ]
    },
    cinema: {
      storyboard: [
        { cena: 1, plano: 'Plano geral IA', camera: 'pan_direita', transicao: 'corte', foco: 'Corrida' },
        { cena: 2, plano: 'Close-up IA', camera: 'zoom_in', transicao: 'fade', foco: 'Alegria' }
      ]
    },
    vision: {
      guiaVisual: { iluminacao: 'Luz dourada IA', paleta: 'Azul e dourado', enquadramento: 'Planos amplos' },
      promptsImagemPorCena: [
        { cena: 1, prompt: 'Prompt IA 1' },
        { cena: 2, prompt: 'Prompt IA 2' }
      ]
    }
  };
}

function criarEntradaIA(extras = {}) {
  return {
    title: 'Projeto IA',
    roteiro: 'Lia corre pela floresta e encontra uma luz. Ela comemora.',
    genero: 'Aventura',
    estiloVisual: '3D',
    quantidadeCenas: 2,
    usarIA: true,
    personagens: [
      { id: 'p1', name: 'Lia', description: 'Exploradora', style: '3D', hair: 'azul', outfit: 'casaco amarelo' }
    ],
    ...extras
  };
}

test('pipeline local conclui os 12 agentes sem deixar timers ativos', async () => {
  const resultado = await executarPipelineAgentes({
    userId: 'usuario-teste-local',
    entrada: {
      title: 'Teste local dos agentes',
      roteiro: 'A personagem corre pela floresta. Ela encontra uma luz e comemora.',
      genero: 'Aventura',
      estiloVisual: '2D animado',
      quantidadeCenas: 2,
      usarIA: false
    },
    limites: { timeoutMs: 1000, maxRetries: 0 }
  });

  assert.equal(resultado.status, 'concluido');
  assert.equal(resultado.plano.totalAgentesCatalogo, 12);
  assert.equal(resultado.plano.totalAgentesAtivosNoPlano, 12);
  assert.equal(resultado.etapas.length, 12);
  assert.ok(resultado.etapas.every(etapa => etapa.status === 'concluido'));
  assert.ok(resultado.etapas.every(etapa => etapa.modo === 'local'));
  assert.equal(resultado.saidas.sonic.cuesSFX.length, 2);
  assert.match(resultado.saidas.sonic.limitacaoAudioExterno, /não está integrada/i);
  assert.equal(resultado.saidas.editor.prontoParaRender, true);

  // Cada agente entregou todas as saídas que declara no registro público.
  for (const agente of AGENTES) {
    const saida = resultado.saidas[agente.id];
    assert.ok(saida, `Saída ausente para o agente ${agente.id}`);
    for (const chave of agente.saidasEsperadas) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(saida, chave),
        `Agente ${agente.id} declarou "${chave}", mas a saída não a contém.`
      );
    }
  }
});

test('modo com IA usa os 5 agentes híbridos de verdade e mantém os demais locais', async () => {
  const respostas = criarRespostasIA();
  const chamadas = [];

  const resultado = await executarPipelineAgentes({
    userId: 'usuario-teste-ia',
    entrada: criarEntradaIA(),
    chamarIA: async ({ agenteId, systemPrompt, instrucao, formatoJson }) => {
      chamadas.push(agenteId);
      assert.ok(systemPrompt, `systemPrompt ausente para ${agenteId}`);
      assert.ok(instrucao, `instrucao ausente para ${agenteId}`);
      assert.equal(formatoJson, true);
      const dados = respostas[agenteId];
      if (!dados) throw new Error(`Chamada de IA inesperada para ${agenteId}`);
      return {
        texto: JSON.stringify(dados),
        provedor: 'fake',
        modelo: 'fake-1',
        uso: { tokensEntrada: 100, tokensSaida: 50, tokensTotal: 150, custoUsd: 0.002 }
      };
    },
    limites: { timeoutMs: 1000, maxRetries: 0, maxChamadasIA: 8 }
  });

  assert.equal(resultado.status, 'concluido');
  assert.equal(resultado.metricas.chamadasIA, 5);
  assert.equal(resultado.metricas.tokensTotal, 750);
  assert.ok(Math.abs(resultado.metricas.custoUsd - 0.01) < 1e-9);
  assert.equal(resultado.metricas.provedorUtilizado, 'fake');
  assert.deepEqual(
    [...chamadas].sort(),
    ['avatar', 'cinema', 'mundo', 'script', 'vision']
  );

  const modosPorAgente = Object.fromEntries(resultado.etapas.map(etapa => [etapa.agenteId, etapa.modo]));
  for (const id of ['script', 'avatar', 'mundo', 'cinema', 'vision']) {
    assert.equal(modosPorAgente[id], 'ia', `${id} deveria ter usado IA`);
  }
  for (const id of ['atlas', 'voice', 'sonic', 'motion', 'legenda', 'editor', 'guardiao']) {
    assert.equal(modosPorAgente[id], 'local', `${id} deveria continuar local`);
  }

  assert.equal(resultado.title, 'Título IA');
  assert.equal(resultado.scenes.length, 2);
  assert.equal(resultado.scenes[0].background, '#112233');
  assert.equal(resultado.saidas.script.origem, 'ia:fake');
  assert.equal(resultado.saidas.script.genero, 'Aventura');
  assert.equal(resultado.saidas.avatar.origem, 'ia:fake');
  assert.equal(resultado.saidas.avatar.fichasConsistencia[0].tracosFixos, 'cabelo azul, casaco amarelo');
  assert.equal(resultado.saidas.avatar.fichasConsistencia[0].expressaoPadrao, 'determinada');
  assert.equal(resultado.saidas.mundo.cenariosPorCena[0].nome, 'Floresta IA');
  assert.equal(resultado.saidas.mundo.cenariosPorCena[1].corFundo, '#102030');
  assert.equal(resultado.saidas.cinema.storyboard[0].camera, 'pan_direita');
  assert.equal(resultado.saidas.cinema.storyboard[1].plano, 'Close-up IA');
  assert.equal(resultado.saidas.vision.guiaVisual.iluminacao, 'Luz dourada IA');
  assert.equal(resultado.saidas.vision.guiaVisual.estiloVisual, '3D');
  assert.equal(resultado.saidas.vision.promptsImagemPorCena[1].prompt, 'Prompt IA 2');
  assert.equal(resultado.saidas.editor.duracaoTotalSegundos, 10);
  assert.ok(resultado.saidas.editor.projetoMontado.legendas.srt.includes('Vamos encontrar a luz'));
});

test('falha de IA em um agente gera status parcial sem derrubar o restante da equipe', async () => {
  const respostas = criarRespostasIA();

  const resultado = await executarPipelineAgentes({
    userId: 'usuario-teste-parcial',
    entrada: criarEntradaIA(),
    chamarIA: async ({ agenteId }) => ({
      texto: agenteId === 'vision' ? 'isto não é json' : JSON.stringify(respostas[agenteId]),
      provedor: 'fake'
    }),
    limites: { timeoutMs: 1000, maxRetries: 0, maxChamadasIA: 8 }
  });

  assert.equal(resultado.status, 'parcial');
  assert.equal(resultado.etapas.length, 12);
  const visao = resultado.etapas.find(etapa => etapa.agenteId === 'vision');
  assert.equal(visao.status, 'erro');
  assert.match(visao.erro, /JSON válido/i);
  assert.equal(resultado.erros.length, 1);
  assert.equal(resultado.erros[0].agente, 'vision');
  assert.equal(resultado.saidas.vision, undefined);
  assert.equal(resultado.saidas.avatar.origem, 'ia:fake');
  assert.equal(resultado.saidas.editor.prontoParaRender, true);
});

test('limite de chamadas de IA é respeitado e informado nos erros', async () => {
  const respostas = criarRespostasIA();
  const chamadas = [];

  const resultado = await executarPipelineAgentes({
    userId: 'usuario-teste-limite',
    entrada: criarEntradaIA(),
    chamarIA: async ({ agenteId }) => {
      chamadas.push(agenteId);
      return { texto: JSON.stringify(respostas[agenteId]), provedor: 'fake' };
    },
    limites: { timeoutMs: 1000, maxRetries: 0, maxChamadasIA: 2 }
  });

  assert.equal(resultado.status, 'parcial');
  assert.equal(resultado.metricas.chamadasIA, 2);
  assert.equal(chamadas.length, 2);
  assert.ok(resultado.erros.some(erro => /Limite de chamadas de IA atingido \(2\)/.test(erro.mensagem)));
  assert.equal(resultado.saidas.editor.prontoParaRender, true);
});
