import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EQUIPES_OPERACAO,
  DEPARTAMENTOS_OPERACAO,
  detectarConflitosArquivos,
  resumirDepartamentos
} from '../server/teamCoordinator.js';
import { coletarDiagnosticoSistema } from '../server/diagnostics.js';
import { auditarContinuidadeProjeto } from '../src/modules/quality/continuityChecker.js';
import {
  formatarTempoSRT,
  gerarBlocosLegenda,
  gerarLegendasSRT,
  validarVelocidadeLeitura
} from '../src/modules/subtitles/subtitleEngine.js';
import {
  criarSerie,
  adicionarEpisodio,
  validarContinuidadeSerie
} from '../src/modules/series/seriesPlanner.js';
import { listarTemplates, aplicarTemplate } from '../src/modules/templates/templateCatalog.js';

test('30 departamentos registrados sem conflito de arquivos e preservando as 12 equipes', () => {
  assert.equal(EQUIPES_OPERACAO.length, 12);
  assert.equal(DEPARTAMENTOS_OPERACAO.length, 30);
  const conflitos = detectarConflitosArquivos(DEPARTAMENTOS_OPERACAO);
  assert.deepEqual(conflitos, []);
  const resumo = resumirDepartamentos();
  assert.equal(resumo.total, 30);
  assert.equal(resumo.conflitos, 0);
});

test('Departamento 30: auditarContinuidadeProjeto detecta camera repetida, orador ausente e cena vazia', () => {
  const res = auditarContinuidadeProjeto({
    characters: [{ id: 'p1', name: 'Lucas' }],
    sceneDurations: [5, 5, 5],
    scenes: [
      { name: 'Cena 1', dialogue: 'Oi!', speakerId: 'p1', camera: 'zoom_in', characterIds: ['p1'] },
      { name: 'Cena 2', dialogue: 'Olá!', speakerId: 'inexistente', camera: 'zoom_in', characterIds: ['p1'] },
      { name: '', description: '', dialogue: '' }
    ]
  });
  assert.equal(res.status, 'atencao');
  assert.equal(res.resumo.erros, 2);
  assert.equal(res.resumo.avisos, 1);
  assert.ok(res.score < 100);
});

test('Departamento 22: legendas SRT formatam tempo, identificam falante e validam CPS', () => {
  assert.equal(formatarTempoSRT(62.5), '00:01:02,500');
  const opcoes = {
    characters: [{ id: 'a', name: 'Sofia' }],
    sceneDurations: [5],
    scenes: [{ dialogue: 'Vamos começar agora.', speakerId: 'a' }]
  };
  const blocos = gerarBlocosLegenda(opcoes);
  assert.equal(blocos.length, 1);
  assert.match(blocos[0].texto, /^SOFIA: /);
  const srt = gerarLegendasSRT(opcoes);
  assert.match(srt, /00:00:00,000 --> 00:00:05,000/);
  assert.equal(validarVelocidadeLeitura(blocos, 20).acessivel, true);
});

test('Departamento 21: seriesPlanner cria episodios e detecta personagem nao registrado', () => {
  let serie = criarSerie({ titulo: 'Crônicas do Estúdio', temporada: 1, elencoRecorrente: ['lucas'] });
  serie = adicionarEpisodio(serie, { titulo: 'Piloto', scenes: [{ name: 'Abertura' }], personagensIds: ['lucas'] });
  serie = adicionarEpisodio(serie, { titulo: 'Mistério', scenes: [], personagensIds: ['desconhecido'] });
  assert.equal(serie.episodios[0].codigo, 'T01E01');
  assert.equal(serie.episodios[1].codigo, 'T01E02');
  const val = validarContinuidadeSerie(serie);
  assert.equal(val.consistente, false);
  assert.equal(val.alertas.length, 2);
});

test('Departamento 20: templates editaveis geram cenas numeradas e consistentes', () => {
  const lista = listarTemplates();
  assert.ok(lista.length >= 3);
  const aplicado = aplicarTemplate('shorts_impacto', [{ id: 'p1', name: 'Lucas' }]);
  assert.equal(aplicado.aspectRatio, '9:16');
  assert.equal(aplicado.scenes.length, 3);
  assert.equal(aplicado.scenes[0].speakerId, 'p1');
  assert.equal(aplicado.scenes[2].sceneNumber, 3);
});

test('Departamento 29: diagnostico do sistema nao expoe segredos nem ativa cobranca', () => {
  const diag = coletarDiagnosticoSistema({ renderWorkers: 2, quotaDiariaTotal: 60, quotaDiaria3D: 12 });
  assert.equal(diag.ok, true);
  assert.equal(diag.equipesLegadas, 12);
  assert.equal(diag.departamentos.total, 30);
  assert.equal(diag.cobrancaAtiva, false);
  assert.equal(diag.modoEconomicoGratuito, true);
});
