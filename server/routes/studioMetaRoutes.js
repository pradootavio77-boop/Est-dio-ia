// Rotas de metadados, planejamento, diagnóstico, templates, recursos, planos e qualidade.
// Extraído de server.js no Ciclo 2 para reduzir acoplamento mantendo 100% da compatibilidade.

import { gerarLegendasDasCenas } from '../../agents/subtitles.js';
import { listarAgentesPublico } from '../../agents/registry.js';
import { planejarExecucaoAtlas } from '../../agents/orchestrator.js';
import {
  EQUIPES_OPERACAO,
  DEPARTAMENTOS_OPERACAO,
  detectarConflitosArquivos,
  resumirDepartamentos
} from '../teamCoordinator.js';
import { coletarDiagnosticoSistema } from '../diagnostics.js';
import { auditarContinuidadeProjeto } from '../../src/modules/quality/continuityChecker.js';
import { listarTemplates } from '../../src/modules/templates/templateCatalog.js';
import { buscarRecursosCatalogo } from '../../src/modules/library/assetCatalog.js';
import { listarStatusRecursosExternos } from '../../src/modules/contracts/externalContracts.js';
import { listarPlanosFuturos } from '../../src/modules/saas/quotaPlans.js';
import { planejarDirecaoCenas } from '../../src/modules/direction/directorEngine.js';
import { construirCenarioPorDescricao } from '../../src/modules/worlds/worldBuilder.js';
import { planejarSegmentosRender } from '../../src/modules/render/segmentPlanner.js';
import { montarProducaoInteligente, regenerarCenaSeletiva, gerarStoryboardProjeto } from '../../src/modules/studio/smartStudioEngine.js';
import { EXPRESSOES_FACIAIS_PRO, BIBLIOTECA_POSES } from '../../src/modules/characters/characterRigSpec.js';
import { buscarMundosBiblioteca } from '../../src/modules/worlds/worldLibrary.js';
import { MOVIMENTOS_CAMERA, PRESETS_LENTE } from '../../src/modules/direction/cinematography.js';
import { TRANSICOES_DISPONIVEIS } from '../../src/modules/vfx/transitions.js';
import { avaliarScoreQualidadeFinal, gerarArcoDramatico, sugerirIluminacaoPorHumor } from '../../src/modules/studio/cinemaPipeline.js';
import { exportarLegendasVtt } from '../../src/modules/editor/proEditorOps.js';
import { calcularSaudeOperacional } from '../../src/modules/saas/platformOps.js';
import { MAPA_ARQUITETURA, resumirMapaArquitetura } from '../../src/modules/studio/systemRegistry.js';
import { avaliarMetaCapacidadeDiaria } from '../capacityEvaluator.js';
import { criarStoreRateLimitDistribuido } from '../middleware/distributedRateLimit.js';
import { diagnosticarProvedoresTts } from '../ttsService.js';
import { PRESETS_EMOCAO_VOZ } from '../../src/modules/audio/audioMixer.js';

const passThrough = (_req, _res, next) => next();

export function registerStudioMetaRoutes(app, {
  limiterLegendas = passThrough,
  limiterDirecao = passThrough,
  limiterQualidade = passThrough,
  limiterPlanoAgentes = passThrough
} = {}) {
  app.post('/api/legendas', limiterLegendas, (req, res) => {
    const { scenes = [], sceneDurations = [] } = req.body || {};
    if (!Array.isArray(scenes) || !scenes.length) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Envie pelo menos uma cena para gerar legendas.'
      });
    }
    if (scenes.length > 200) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Limite máximo de 200 cenas por requisição.'
      });
    }

    const resultado = gerarLegendasDasCenas(
      scenes,
      Array.isArray(sceneDurations) ? sceneDurations : []
    );

    return res.json({
      sucesso: true,
      ...resultado
    });
  });

  app.post('/api/direcao/planejar', limiterDirecao, (req, res) => {
    const { scenes = [], estilo = 'cinematografico', maxSegundosPorSegmento = 30 } = req.body || {};
    if (!Array.isArray(scenes) || !scenes.length) {
      return res.status(400).json({ sucesso: false, mensagem: 'Informe ao menos uma cena para planejar.' });
    }
    const cenasDirigidas = planejarDirecaoCenas(scenes.slice(0, 50), { estilo }).map(c => ({
      ...c,
      cenario: construirCenarioPorDescricao(`${c.name || ''} ${c.description || ''}`)
    }));
    const planoSegmentos = planejarSegmentosRender({
      scenes: cenasDirigidas,
      sceneDurations: cenasDirigidas.map(c => c.durationInSeconds),
      maxSegundosPorSegmento: Number(maxSegundosPorSegmento) || 30
    });
    return res.json({
      sucesso: true,
      totalCenas: cenasDirigidas.length,
      scenes: cenasDirigidas,
      planoSegmentos
    });
  });

  app.get('/api/equipes', (_req, res) => {
    const conflitos = detectarConflitosArquivos(EQUIPES_OPERACAO);
    return res.json({
      sucesso: true,
      total: EQUIPES_OPERACAO.length,
      conflitos,
      equipes: EQUIPES_OPERACAO
    });
  });

  app.get('/api/departamentos', (_req, res) => {
    return res.json({
      sucesso: true,
      resumo: resumirDepartamentos(DEPARTAMENTOS_OPERACAO),
      departamentos: DEPARTAMENTOS_OPERACAO
    });
  });

  app.get('/api/audio/diagnostico', async (_req, res) => {
    const tts = await diagnosticarProvedoresTts();
    return res.json({
      sucesso: true,
      tts,
      presetsEmocao: Object.values(PRESETS_EMOCAO_VOZ)
    });
  });

  app.get('/api/diagnostico', (_req, res) => {
    return res.json({
      ...coletarDiagnosticoSistema({
        renderWorkers: Number(process.env.RENDER_WORKERS) || 1,
        quotaDiariaTotal: Number(process.env.RENDER_QUOTA_DAILY_TOTAL) || 60,
        quotaDiaria3D: Number(process.env.RENDER_QUOTA_DAILY_3D) || 12
      }),
      byokVaultConfigurado: Boolean(
        (process.env.BYOK_VAULT_SECRET && process.env.BYOK_VAULT_SECRET.length >= 16) ||
        (process.env.AI_ENCRYPTION && process.env.AI_ENCRYPTION.length >= 16)
      ),
      aiEncryptionConfigurado: Boolean(process.env.AI_ENCRYPTION && process.env.AI_ENCRYPTION.length >= 16),
      rateLimitDistribuido: criarStoreRateLimitDistribuido().diagnosticar()
    });
  });

  app.post('/api/qualidade/auditar', limiterQualidade, (req, res) => {
    const { scenes = [], sceneDurations = [], characters = [] } = req.body || {};
    if (!Array.isArray(scenes) || !Array.isArray(sceneDurations) || !Array.isArray(characters)) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Parâmetros inválidos: scenes, sceneDurations e characters devem ser arrays.'
      });
    }
    if (scenes.length > 200) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Limite máximo de 200 cenas por auditoria.'
      });
    }
    return res.json({
      sucesso: true,
      ...auditarContinuidadeProjeto({ scenes, sceneDurations, characters })
    });
  });

  app.get('/api/templates', (_req, res) => {
    return res.json({
      sucesso: true,
      templates: listarTemplates()
    });
  });

  app.get('/api/recursos', (req, res) => {
    const { q = '', categoria = '' } = req.query || {};
    const itens = buscarRecursosCatalogo({ query: String(q), categoria: String(categoria) });
    return res.json({
      sucesso: true,
      total: itens.length,
      recursos: itens
    });
  });

  app.get('/api/planos', (_req, res) => {
    const planos = listarPlanosFuturos();
    return res.json({
      sucesso: true,
      cobrancaAtiva: false,
      total: planos.length,
      planos
    });
  });

  app.get('/api/contratos-externos', (_req, res) => {
    const contratos = listarStatusRecursosExternos();
    return res.json({
      sucesso: true,
      total: contratos.length,
      contratos
    });
  });

  app.get('/api/agentes', (_req, res) => {
    return res.json({
      sucesso: true,
      total: listarAgentesPublico().length,
      agentes: listarAgentesPublico()
    });
  });

  app.post('/api/estudio/montar', limiterDirecao, (req, res) => {
    try {
      const {
        ideia = '',
        scenes = [],
        characters = [],
        estilo = '',
        videoType = '',
        aspectRatio = '',
        maxSegundosPorSegmento = 30
      } = req.body || {};
      if (Array.isArray(scenes) && scenes.length > 100) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Limite máximo de 100 cenas por produção inteligente.'
        });
      }
      if (!String(ideia || '').trim() && (!Array.isArray(scenes) || !scenes.length)) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Informe uma ideia, roteiro ou pelo menos uma cena.'
        });
      }
      const producao = montarProducaoInteligente({
        ideia,
        scenes: Array.isArray(scenes) ? scenes : [],
        characters: Array.isArray(characters) ? characters : [],
        estilo,
        videoType,
        aspectRatio,
        maxSegundosPorSegmento
      });
      return res.json({
        sucesso: true,
        ...producao
      });
    } catch (erro) {
      return res.status(400).json({
        sucesso: false,
        mensagem: erro.message || 'Não foi possível montar a produção inteligente.'
      });
    }
  });

  app.post('/api/estudio/regenerar-cena', limiterDirecao, (req, res) => {
    try {
      const { producao, sceneIndex, ajustes = {} } = req.body || {};
      const atualizada = regenerarCenaSeletiva(producao, Number(sceneIndex), ajustes);
      return res.json({
        sucesso: true,
        storyboard: gerarStoryboardProjeto(atualizada),
        ...atualizada
      });
    } catch (erro) {
      return res.status(400).json({
        sucesso: false,
        mensagem: erro.message || 'Não foi possível regenerar a cena.'
      });
    }
  });

  app.get('/api/personagens/rig-presets', (_req, res) => {
    return res.json({
      sucesso: true,
      expressoes: Object.values(EXPRESSOES_FACIAIS_PRO),
      poses: BIBLIOTECA_POSES
    });
  });

  app.get('/api/mundos', (req, res) => {
    const { categoria = '', ambiente = '', q = '' } = req.query || {};
    const mundos = buscarMundosBiblioteca({
      categoria: String(categoria),
      ambiente: String(ambiente),
      query: String(q)
    });
    return res.json({
      sucesso: true,
      total: mundos.length,
      mundos
    });
  });

  app.get('/api/cinematografia/presets', (_req, res) => {
    return res.json({
      sucesso: true,
      movimentos: Object.values(MOVIMENTOS_CAMERA),
      lentes: Object.values(PRESETS_LENTE)
    });
  });

  app.get('/api/vfx/transicoes', (_req, res) => {
    return res.json({
      sucesso: true,
      transicoes: TRANSICOES_DISPONIVEIS
    });
  });

  app.post('/api/cinema/avaliar', limiterQualidade, (req, res) => {
    const { scenes = [], sceneDurations = [], characters = [], ideia = '', humor = 'epico' } = req.body || {};
    if (!Array.isArray(scenes) || scenes.length > 200) {
      return res.status(400).json({ sucesso: false, mensagem: 'Envie um array válido com até 200 cenas.' });
    }
    const qualidade = avaliarScoreQualidadeFinal({ scenes, sceneDurations, characters });
    const arco = gerarArcoDramatico(ideia, Math.max(3, Math.min(12, scenes.length || 3)));
    const iluminacao = sugerirIluminacaoPorHumor(humor);
    return res.json({ sucesso: true, qualidade, arco, iluminacao });
  });

  app.post('/api/legendas/vtt', limiterLegendas, (req, res) => {
    const { blocos = [] } = req.body || {};
    if (!Array.isArray(blocos) || blocos.length > 500) {
      return res.status(400).json({ sucesso: false, mensagem: 'Envie um array válido com até 500 blocos.' });
    }
    const vtt = exportarLegendasVtt(blocos);
    res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
    return res.send(vtt);
  });

  app.get('/api/saude/operacional', (req, res) => {
    const saude = calcularSaudeOperacional({
      errosRecentes: Number(req.query?.erros) || 0,
      totalJobs: Number(req.query?.total) || 0,
      latenciaMediaMs: Number(req.query?.latenciaMs) || 0
    });
    return res.json({ sucesso: true, ...saude });
  });

  app.get('/api/arquitetura/mapa', (_req, res) => {
    return res.json({
      sucesso: true,
      resumo: resumirMapaArquitetura(),
      dominios: MAPA_ARQUITETURA
    });
  });

  app.get('/api/capacidade/avaliar', (req, res) => {
    const avaliacao = avaliarMetaCapacidadeDiaria({
      workers: Math.max(1, Number(req.query?.workers) || Number(process.env.RENDER_WORKERS) || 1),
      curtosPorDia: Number(req.query?.curtos) || 60,
      longosPorDia: Number(req.query?.longos) || 7
    });
    return res.json({ sucesso: true, ...avaliacao });
  });

  app.post('/api/agentes/plano', limiterPlanoAgentes, (req, res) => {
    try {
      const plano = planejarExecucaoAtlas(req.body || {});
      return res.json({
        sucesso: true,
        plano
      });
    } catch (erro) {
      return res.status(400).json({
        sucesso: false,
        mensagem: erro.message || 'Não foi possível montar o plano do Atlas.'
      });
    }
  });
}
