import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { EdgeTTS } from 'node-edge-tts';
import { createRenderPersistence } from './server/renderPersistence.js';
import { prepararOpcoesRender, resolverMidiasParaRender } from './server/mediaPolicy.js';
import { removerMidiaTemporaria } from './server/tempMedia.js';
import { detectarAmbienteRender } from './server/runtimeDiagnostics.js';
import {
  renderVideo,
  enfileirarRender,
  obterJobRender,
  listarJobsRender,
  obterStatusFila,
  obterDiretorioSaida,
  restaurarJobsRender
} from './render-service.js';
import {
  PROVEDORES_IDS,
  listarCatalogoPublico,
  obterProvedor,
  obterConfigOllama,
  testarConexaoProvedor,
  listarModelosOpenRouter,
  PROVEDORES_GRATUITOS_ORDEM,
  executarTextoComProvedor,
  executarTextoComFallback
} from './server/aiProviders.js';
import { listarAgentesPublico } from './agents/registry.js';
import {
  planejarExecucaoAtlas,
  executarPipelineAgentes,
  listarHistoricoMemoria
} from './agents/orchestrator.js';
import { gerarLegendasDasCenas } from './agents/subtitles.js';
import { listarProvedoresSonic, gerarPacoteSonic } from './server/sonicService.js';
import { gerarNarracaoComFallback } from './server/ttsService.js';
import { EQUIPES_OPERACAO, DEPARTAMENTOS_OPERACAO, detectarConflitosArquivos, resumirDepartamentos } from './server/teamCoordinator.js';
import { coletarDiagnosticoSistema } from './server/diagnostics.js';
import { auditarContinuidadeProjeto } from './src/modules/quality/continuityChecker.js';
import { listarTemplates } from './src/modules/templates/templateCatalog.js';
import { buscarRecursosCatalogo } from './src/modules/library/assetCatalog.js';
import { listarStatusRecursosExternos } from './src/modules/contracts/externalContracts.js';
import { listarPlanosFuturos } from './src/modules/saas/quotaPlans.js';
import { planejarDirecaoCenas } from './src/modules/direction/directorEngine.js';
import { construirCenarioPorDescricao } from './src/modules/worlds/worldBuilder.js';
import { planejarSegmentosRender } from './src/modules/render/segmentPlanner.js';
import { estimarCapacidadeDiaria } from './server/queuePolicy.js';
import { createQuotaStore } from './server/quotaStore.js';
import { criarRateLimiter, LIMITES_RATE_PADRAO, lerLimitePositivo } from './server/middleware/rateLimit.js';

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = obterDiretorioSaida();

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(item => item.trim())
  .filter(Boolean);

const VIDEO_BUCKET = process.env.SUPABASE_VIDEO_BUCKET || 'videos-finais';
const RENDER_WORKER_ID = process.env.RENDER_WORKER_ID || crypto.randomUUID();
const RENDER_LEASE_MS = Math.max(
  30 * 60 * 1000,
  (Math.max(30000, Number(process.env.MAX_RENDER_TIMEOUT_MS) || 600000)) + 20 * 60 * 1000
);
const temporaryMediaOwners = new Map();
const TEMP_MAX_AGE_MS = Math.max(
  60 * 1000,
  Number(process.env.TEMP_MAX_AGE_MS) || 2 * 60 * 60 * 1000
);
const VIDEO_MAX_AGE_MS = Math.max(
  TEMP_MAX_AGE_MS,
  Number(process.env.VIDEO_MAX_AGE_MS) || 7 * 24 * 60 * 60 * 1000
);

app.use(
  cors(
    ALLOWED_ORIGINS.length
      ? {
          origin(origin, callback) {
            if (!origin || ALLOWED_ORIGINS.includes(origin)) {
              return callback(null, true);
            }
            return callback(new Error('Origem não autorizada pelo CORS.'));
          }
        }
      : undefined
  )
);
app.use(express.json({ limit: '20mb' }));

// RATE LIMITERS POR ROTA (proteção contra abuso sem dependências externas)
const RATE_WINDOW_MS = lerLimitePositivo(process.env.RATE_LIMIT_WINDOW_MS, 60_000);
const limiterDirecao = criarRateLimiter({
  nome: 'direcao_planejar',
  max: lerLimitePositivo(process.env.RATE_LIMIT_DIRECAO_MAX, LIMITES_RATE_PADRAO.direcao.max),
  windowMs: RATE_WINDOW_MS
});
const limiterQualidade = criarRateLimiter({
  nome: 'qualidade_auditar',
  max: lerLimitePositivo(process.env.RATE_LIMIT_QUALIDADE_MAX, LIMITES_RATE_PADRAO.qualidade.max),
  windowMs: RATE_WINDOW_MS
});
const limiterLegendas = criarRateLimiter({
  nome: 'legendas',
  max: lerLimitePositivo(process.env.RATE_LIMIT_LEGENDAS_MAX, LIMITES_RATE_PADRAO.legendas.max),
  windowMs: RATE_WINDOW_MS
});
const limiterPlanoAgentes = criarRateLimiter({
  nome: 'agentes_plano',
  max: lerLimitePositivo(process.env.RATE_LIMIT_PLANOS_MAX, LIMITES_RATE_PADRAO.planoAgentes.max),
  windowMs: RATE_WINDOW_MS
});
const limiterRenderJobs = criarRateLimiter({
  nome: 'render_jobs',
  max: lerLimitePositivo(process.env.RATE_LIMIT_RENDER_MAX, LIMITES_RATE_PADRAO.renderJobs.max),
  windowMs: RATE_WINDOW_MS
});
const limiterRenderSync = criarRateLimiter({
  nome: 'render_sync',
  max: lerLimitePositivo(process.env.RATE_LIMIT_RENDER_SYNC_MAX, LIMITES_RATE_PADRAO.renderSync.max),
  windowMs: RATE_WINDOW_MS
});
const limiterAgentesExec = criarRateLimiter({
  nome: 'agentes_executar',
  max: lerLimitePositivo(process.env.RATE_LIMIT_AGENTES_MAX, LIMITES_RATE_PADRAO.agentesExec.max),
  windowMs: RATE_WINDOW_MS
});
const limiterVoz = criarRateLimiter({
  nome: 'voz',
  max: lerLimitePositivo(process.env.RATE_LIMIT_VOZ_MAX, LIMITES_RATE_PADRAO.voz.max),
  windowMs: RATE_WINDOW_MS
});
const limiterSonic = criarRateLimiter({
  nome: 'sonic_gerar',
  max: lerLimitePositivo(process.env.RATE_LIMIT_SONIC_MAX, LIMITES_RATE_PADRAO.sonic.max),
  windowMs: RATE_WINDOW_MS
});

// SUPABASE ADMINISTRATIVO
const supabaseAdmin =
  process.env.SUPABASE_URL &&
  process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false
          }
        }
      )
    : null;

const {
  persistirJobRender,
  claimRenderJob,
  finalizarRenderPersistente
} = createRenderPersistence({
  supabase: supabaseAdmin,
  supabaseUrl: process.env.SUPABASE_URL || '',
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  videoBucket: VIDEO_BUCKET,
  outputDir: OUTPUT_DIR,
  workerId: RENDER_WORKER_ID,
  leaseMs: RENDER_LEASE_MS
});

// PROVEDORES PERMITIDOS (FONTE ÚNICA EM server/aiProviders.js)
const PROVEDORES_IA = PROVEDORES_IDS;

// AUTENTICAÇÃO DO USUÁRIO
async function exigirUsuario(req, res, next) {
  try {
    if (!supabaseAdmin) {
      return res.status(503).json({
        sucesso: false,
        mensagem: 'Servidor sem configuração do Supabase.'
      });
    }

    const autorizacao = req.headers.authorization || '';
    const token = autorizacao.startsWith('Bearer ')
      ? autorizacao.slice(7)
      : '';

    if (!token) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Faça login para continuar.'
      });
    }

    const { data, error } =
      await supabaseAdmin.auth.getUser(token);

    if (error || !data?.user?.id) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Sessão inválida. Entre novamente.'
      });
    }

    req.usuarioId = data.user.id;
    next();

  } catch (erro) {
    console.error('Erro na autenticação:', erro);

    return res.status(401).json({
      sucesso: false,
      mensagem: 'Não foi possível validar sua sessão.'
    });
  }
}

// Autenticação obrigatória para voz, jobs e mídia privada.
function exigirUsuarioMidia(req, res, next) {
  return exigirUsuario(req, res, next);
}

// Valida o payload de renderização contra URLs externas/internas e só deixa
// o Chromium receber data: URIs ou mídia local pertencente ao usuário.
async function prepararOpcoesRenderSeguras(corpo, req) {
  const validado = prepararOpcoesRender(corpo || {}, { porta: PORT });
  return resolverMidiasParaRender(validado, {
    userId: req.usuarioId || null,
    outputDir: OUTPUT_DIR,
    temporaryMediaOwners
  });
}

// EXTRAIR JSON DE FORMA SEGURA DA RESPOSTA DA IA
function extrairJsonSeguro(textoBruto) {
  const limpo = String(textoBruto || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    return JSON.parse(limpo);
  } catch {
    const inicio = limpo.indexOf('{');
    const fim = limpo.lastIndexOf('}');

    if (inicio !== -1 && fim > inicio) {
      return JSON.parse(limpo.slice(inicio, fim + 1));
    }

    throw new Error('A inteligência artificial não retornou um JSON válido.');
  }
}

// LIMPEZA AUTOMÁTICA SEGURA EM out/ (separa áudios temporários de vídeos finais)
async function limparArquivosAntigos() {
  try {
    const entradas = await fs.readdir(OUTPUT_DIR);
    const agora = Date.now();

    for (const nome of entradas) {
      const ehTempAudio = nome.endsWith('.mp3');
      const ehVideoFinal = nome.endsWith('.mp4');
      if (!ehTempAudio && !ehVideoFinal) continue;

      const maxIdade = ehTempAudio ? TEMP_MAX_AGE_MS : VIDEO_MAX_AGE_MS;
      const caminho = path.join(OUTPUT_DIR, nome);
      try {
        const info = await fs.stat(caminho);
        if (info.isFile() && agora - info.mtimeMs > maxIdade) {
          await fs.unlink(caminho);
          if (ehTempAudio) temporaryMediaOwners.delete(nome);
        }
      } catch {
        // Ignora arquivo removido concorrentemente
      }
    }
  } catch {
    // Diretório out/ ainda não criado
  }
}

// PERSISTÊNCIA OPCIONAL DE HISTÓRICO DE AGENTES NO SUPABASE
async function persistirExecucaoAgente(registro) {
  if (!supabaseAdmin || !registro?.user_id) return;
  const { error } = await supabaseAdmin.from('agent_runs').upsert(registro);
  if (error) {
    console.warn('agent_runs ainda não disponível no Supabase:', error.message);
  }
}

// HELPER: BUSCAR CHAVE DE IA DO CLIENTE OU AUTORIZAR OLLAMA DO SERVIDOR
async function resolverChaveProvedor(userId, provedor) {
  const info = obterProvedor(provedor);
  if (!info) {
    const err = new Error('Provedor de IA não permitido.');
    err.status = 400;
    throw err;
  }

  if (info.exigeChaveCliente === false) {
    const cfg = obterConfigOllama();
    if (!cfg.configurado) {
      const err = new Error(
        'O servidor Ollama não está configurado neste ambiente (OLLAMA_BASE_URL ausente).'
      );
      err.status = 503;
      throw err;
    }
    return '';
  }

  const { data: conexao, error: erroConexao } = await supabaseAdmin
    .from('ai_connections')
    .select('provider, encrypted_key, encryption_iv, encryption_tag')
    .eq('user_id', userId)
    .eq('provider', provedor)
    .maybeSingle();

  if (erroConexao) throw erroConexao;

  if (!conexao) {
    const err = new Error(
      `Conecte sua conta do ${info.nome} na Central de conexões antes de continuar.`
    );
    err.status = 400;
    throw err;
  }

  return descriptografar(conexao);
}

// CHAVE MESTRA DE CRIPTOGRAFIA
function obterChaveMestra() {
  const valor = process.env.AI_ENCRYPTION || '';

  if (!/^[a-fA-F0-9]{64}$/.test(valor)) {
    throw new Error(
      'A chave de criptografia não está configurada corretamente.'
    );
  }

  return Buffer.from(valor, 'hex');
}

// CRIPTOGRAFAR CHAVES DOS CLIENTES
function criptografar(valor) {
  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv(
    'aes-256-gcm',
    obterChaveMestra(),
    iv
  );

  const criptografado = Buffer.concat([
    cipher.update(valor, 'utf8'),
    cipher.final()
  ]);

  return {
    encrypted_key: criptografado.toString('hex'),
    encryption_iv: iv.toString('hex'),
    encryption_tag: cipher.getAuthTag().toString('hex')
  };
}

// DESCRIPTOGRAFAR CHAVES DOS CLIENTES
function descriptografar(registro) {
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    obterChaveMestra(),
    Buffer.from(registro.encryption_iv, 'hex')
  );

  decipher.setAuthTag(
    Buffer.from(registro.encryption_tag, 'hex')
  );

  const resultado = Buffer.concat([
    decipher.update(
      Buffer.from(registro.encrypted_key, 'hex')
    ),
    decipher.final()
  ]);

  return resultado.toString('utf8');
}

// STATUS DO SERVIDOR
const AMBIENTE_RENDER = detectarAmbienteRender();

app.get('/api/status', (req, res) => {
  const ollama = obterConfigOllama();
  res.json({
    sucesso: true,
    mensagem: 'Servidor do Estúdio IA funcionando!',
    versao: '2.1.0',
    supabaseConfigurado: Boolean(supabaseAdmin),
    cofreConfigurado: Boolean(
      supabaseAdmin &&
      /^[a-fA-F0-9]{64}$/.test(
        process.env.AI_ENCRYPTION || ''
      )
    ),
    corsRestrito: ALLOWED_ORIGINS.length > 0,
    authVozRenderAtiva: true,
    ollamaConfigurado: ollama.configurado,
    ollamaModeloPadrao: ollama.configurado ? ollama.modeloPadrao : null,
    totalAgentes: listarAgentesPublico().length,
    filaRender: obterStatusFila(),
    runtime: AMBIENTE_RENDER
  });
});

// LISTAR CONEXÕES DO CLIENTE
app.get(
  '/api/ia/conexoes',
  exigirUsuario,
  async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('ai_connections')
        .select('provider, updated_at')
        .eq('user_id', req.usuarioId);

      if (error) throw error;

      return res.json({
        sucesso: true,
        conexoes: (data || []).map(item => ({
          provider: item.provider,
          conectado: true,
          chaveMascarada: '••••••••',
          atualizadoEm: item.updated_at
        }))
      });

    } catch (erro) {
      console.error('Erro ao consultar conexões:', erro);

      return res.status(500).json({
        sucesso: false,
        mensagem: 'Não foi possível consultar suas conexões.'
      });
    }
  }
);// SALVAR OU ATUALIZAR CONEXÃO DE IA
app.post(
  '/api/ia/conexoes',
  exigirUsuario,
  async (req, res) => {
    try {
      const { provider, apiKey } = req.body || {};

      if (!PROVEDORES_IA.includes(provider)) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Provedor de IA não permitido.'
        });
      }

      if (
        typeof apiKey !== 'string' ||
        !apiKey.trim() ||
        apiKey.length > 500
      ) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Informe uma chave de API válida.'
        });
      }

      const dadosCriptografados = criptografar(apiKey.trim());

      const { error } = await supabaseAdmin
        .from('ai_connections')
        .upsert(
          {
            user_id: req.usuarioId,
            provider,
            ...dadosCriptografados,
            updated_at: new Date().toISOString()
          },
          {
            onConflict: 'user_id,provider'
          }
        );

      if (error) throw error;

      return res.json({
        sucesso: true,
        mensagem: 'Conexão salva com segurança.',
        provider
      });

    } catch (erro) {
      console.error('Erro ao salvar conexão:', erro);

      return res.status(500).json({
        sucesso: false,
        mensagem: 'Não foi possível salvar a conexão.'
      });
    }
  }
);// EXCLUIR CONEXÃO
app.delete(
  '/api/ia/conexoes/:provider',
  exigirUsuario,
  async (req, res) => {
    try {
      const { provider } = req.params;

      if (!PROVEDORES_IA.includes(provider)) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Provedor de IA não permitido.'
        });
      }

      const { error } = await supabaseAdmin
        .from('ai_connections')
        .delete()
        .eq('user_id', req.usuarioId)
        .eq('provider', provider);

      if (error) throw error;

      return res.json({
        sucesso: true,
        mensagem: 'Conexão removida.',
        provider
      });

    } catch (erro) {
      console.error('Erro ao excluir conexão:', erro);

      return res.status(500).json({
        sucesso: false,
        mensagem: 'Não foi possível excluir a conexão.'
      });
    }
  }
);

// CATÁLOGO PÚBLICO DE PROVEDORES E CAPACIDADES REAIS
app.get('/api/ia/provedores', (req, res) => {
  res.json({
    sucesso: true,
    provedores: listarCatalogoPublico()
  });
});

// TESTAR CONEXÃO DE IA SALVA DO CLIENTE (SEM GASTAR GERAÇÃO)
app.post(
  '/api/ia/testar-conexao',
  exigirUsuario,
  async (req, res) => {
    try {
      const { provider } = req.body || {};

      if (!PROVEDORES_IA.includes(provider)) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Provedor de IA não permitido.'
        });
      }

      const chave = await resolverChaveProvedor(req.usuarioId, provider);
      const resultado = await testarConexaoProvedor({
        provedor: provider,
        apiKey: chave
      });

      return res.json({
        sucesso: true,
        ...resultado
      });
    } catch (erro) {
      console.error('Erro ao testar conexão:', erro);

      return res.status(erro.status || 502).json({
        sucesso: false,
        mensagem: erro.message || 'Não foi possível validar esta conexão.'
      });
    }
  }
);

// LISTAR MODELOS DISPONÍVEIS NO OPENROUTER (SEPARADOS EM GRATUITOS E PAGOS)
app.get(
  '/api/ia/openrouter/modelos',
  exigirUsuario,
  async (req, res) => {
    try {
      const { data: conexao, error: erroConexao } = await supabaseAdmin
        .from('ai_connections')
        .select('provider, encrypted_key, encryption_iv, encryption_tag')
        .eq('user_id', req.usuarioId)
        .eq('provider', 'openrouter')
        .maybeSingle();

      if (erroConexao) throw erroConexao;

      if (!conexao) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Conecte sua conta OpenRouter antes de consultar os modelos.'
        });
      }

      const chave = descriptografar(conexao);
      const resultado = await listarModelosOpenRouter(chave);

      return res.json({
        sucesso: true,
        ...resultado
      });
    } catch (erro) {
      console.error('Erro ao listar modelos OpenRouter:', erro);

      return res.status(502).json({
        sucesso: false,
        mensagem: erro.message || 'Não foi possível listar os modelos do OpenRouter.'
      });
    }
  }
);

// GERAR IMAGEM REAL DO PERSONAGEM COM A CHAVE GEMINI DO CLIENTE
app.post(
  '/api/personagens/gerar-imagem',
  exigirUsuario,
  async (req, res) => {
    try {
      const { descricao, imagemReferencia } = req.body || {};

      if (
        typeof descricao !== 'string' ||
        !descricao.trim() ||
        descricao.length > 5000
      ) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Descreva o personagem em até 5 mil caracteres.'
        });
      }

      let referencia = null;

      if (imagemReferencia) {
        if (
          typeof imagemReferencia.data !== 'string' ||
          typeof imagemReferencia.mimeType !== 'string' ||
          !['image/jpeg', 'image/png', 'image/webp'].includes(imagemReferencia.mimeType) ||
          imagemReferencia.data.length > 3500000 ||
          !/^[A-Za-z0-9+/]+={0,2}$/.test(imagemReferencia.data)
        ) {
          return res.status(400).json({
            sucesso: false,
            mensagem: 'A foto de referência é inválida ou muito grande.'
          });
        }

        referencia = {
          type: 'image',
          mime_type: imagemReferencia.mimeType,
          data: imagemReferencia.data
        };
      }

      // BUSCAR A CHAVE GEMINI SOMENTE DO CLIENTE AUTENTICADO
      const { data: conexao, error: erroConexao } =
        await supabaseAdmin
          .from('ai_connections')
          .select('provider, encrypted_key, encryption_iv, encryption_tag')
          .eq('user_id', req.usuarioId)
          .eq('provider', 'gemini')
          .maybeSingle();

      if (erroConexao) throw erroConexao;

      if (!conexao) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Conecte sua conta Gemini na Central de conexões antes de gerar personagens.'
        });
      }

      const chave = descriptografar(conexao);

      const instrucao = `
Crie uma imagem original de personagem para um estúdio profissional de animação.
A imagem deve mostrar UM ÚNICO personagem, corpo inteiro, centralizado,
da cabeça aos pés, com mãos e pés visíveis, sem cortes.
Fundo simples e limpo, iluminação de estúdio, composição vertical 3:4.
Não inclua letras, palavras, logotipos, molduras, marcas d'água ou outros personagens.
Crie aparência visual rica, acabamento profissional, rosto expressivo,
roupas com materiais e detalhes bem definidos.
Mantenha coerência entre rosto, cabelo, corpo e vestuário.
Descrição e direção artística:
${descricao.trim()}
`;

      const entrada = [
        { type: 'text', text: instrucao }
      ];

      if (referencia) entrada.push(referencia);

      const resposta = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': chave
          },
          body: JSON.stringify({
            model: 'gemini-3.1-flash-image',
            input: entrada,
            response_format: {
              type: 'image',
              mime_type: 'image/png',
              aspect_ratio: '3:4',
              image_size: '1K'
            }
          })
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        console.error('Erro Gemini imagem:', dados);

        return res.status(502).json({
          sucesso: false,
          mensagem:
            dados.error?.message ||
            dados.message ||
            'O Gemini não conseguiu gerar a imagem. Verifique a disponibilidade e os limites da sua conta.'
        });
      }

      let imagem = dados.output_image?.data || '';
      let mimeType = dados.output_image?.mime_type || 'image/png';

      if (!imagem && Array.isArray(dados.steps)) {
        for (const etapa of dados.steps) {
          if (etapa.type !== 'model_output' || !Array.isArray(etapa.content)) {
            continue;
          }

          const bloco = etapa.content.find(item => item.type === 'image' && item.data);

          if (bloco) {
            imagem = bloco.data;
            mimeType = bloco.mime_type || 'image/png';
            break;
          }
        }
      }

      if (!imagem) {
        console.error('Gemini não retornou imagem:', dados);

        return res.status(502).json({
          sucesso: false,
          mensagem: 'O Gemini respondeu, mas não retornou uma imagem. Tente novamente.'
        });
      }

      return res.json({
        sucesso: true,
        imagem,
        mimeType,
        modelo: 'gemini-3.1-flash-image'
      });

    } catch (erro) {
      console.error('Erro ao gerar personagem:', erro);

      return res.status(500).json({
        sucesso: false,
        mensagem:
          erro.message ||
          'Não foi possível gerar a imagem do personagem.'
      });
    }
  }
);

// ORGANIZAR ROTEIRO COM PROVEDOR MODULAR (GEMINI, OPENROUTER, CLAUDE, ETC.)
app.post(
  '/api/organizar-roteiro',
  exigirUsuario,
  async (req, res) => {
    try {
      const {
        roteiro,
        genero = 'Aventura',
        estiloVisual = '2D animado',
        personagens = [],
        quantidadeCenas = 5,
        provedor = 'gemini',
        modelo = ''
      } = req.body || {};

      const infoProvedor = obterProvedor(provedor);
      if (!infoProvedor || !infoProvedor.capacidades.texto) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Escolha um provedor de IA de texto válido.'
        });
      }

      if (
        !roteiro ||
        typeof roteiro !== 'string' ||
        !roteiro.trim()
      ) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Envie um roteiro para organizar.'
        });
      }

      if (roteiro.length > 30000) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'O roteiro deve ter no máximo 30 mil caracteres.'
        });
      }

      // Coletar chaves gratuitas/BYOK do cliente + Ollama se configurado (sem expor chaves)
      const ehProvedorGratuito = PROVEDORES_GRATUITOS_ORDEM.includes(provedor);
      const chavesPorProvedor = {};
      const modelosPorProvedor = {};
      let chave = '';

      if (ehProvedorGratuito) {
        const ordemColeta = [provedor, ...PROVEDORES_GRATUITOS_ORDEM.filter(id => id !== provedor)];
        for (const id of ordemColeta) {
          if (id === 'ollama') {
            if (obterConfigOllama().configurado) {
              modelosPorProvedor.ollama = id === provedor && modelo ? modelo : '';
            }
            continue;
          }
          try {
            const k = await resolverChaveProvedor(req.usuarioId, id);
            if (k) {
              chavesPorProvedor[id] = k;
              if (id === provedor && modelo) modelosPorProvedor[id] = modelo;
            }
          } catch {
            // Provedor sem chave ou indisponível para este usuário é ignorado no fallback
          }
        }
        const temOllama = obterConfigOllama().configurado;
        if (!Object.keys(chavesPorProvedor).length && !temOllama) {
          const erroSemChave = new Error('Nenhum provedor de IA gratuito configurado (cadastre uma chave Gemini, Groq, OpenRouter ou configure Ollama).');
          erroSemChave.status = 400;
          throw erroSemChave;
        }
      } else {
        chave = await resolverChaveProvedor(req.usuarioId, provedor);
      }

      const quantidade = Math.min(
        20,
        Math.max(1, Number(quantidadeCenas) || 5)
      );

      const nomesPersonagens = Array.isArray(personagens)
        ? personagens.map(p => ({
            nome: p.name || 'Personagem',
            descricao: p.description || '',
            estilo: p.style || '',
            porte: p.bodyType || '',
            rosto: p.face || '',
            cabelo: [p.hair, p.hairDetail].filter(Boolean).join(' — '),
            figurino: [p.outfit, p.outfitDetail].filter(Boolean).join(' — '),
            acessorios: p.accessories || '',
            personalidade: p.personality || '',
            paleta: Array.isArray(p.palette) ? p.palette : []
          }))
        : [];

      const instrucao = `
Você é o roteirista profissional do Estúdio IA.

Transforme o roteiro em cenas cinematográficas,
preservando a história original.

REGRAS:
1. Preserve os acontecimentos e a intenção do roteiro.
2. Não invente mudanças que contradigam a história.
3. Organize os acontecimentos em ${quantidade} cenas.
4. Cada cena deve ter descrição visual clara e detalhada.
5. Identifique corretamente quem fala em cada diálogo.
6. Não misture falas com descrições visuais.
7. Distribua os acontecimentos em começo,
   desenvolvimento e conclusão.
8. Evite repetir descrições e diálogos.
9. Use os personagens fornecidos quando forem adequados.
10. Escreva em português brasileiro.

GÊNERO:
${genero}

ESTILO VISUAL:
${String(estiloVisual || '2D animado').slice(0, 80)}

PERSONAGENS DISPONÍVEIS:
${JSON.stringify(nomesPersonagens)}

ROTEIRO ORIGINAL:
${roteiro}

Responda SOMENTE com JSON válido neste formato:

{
  "title": "Título da história",
  "scenes": [
    {
      "name": "Nome da cena",
      "description": "Descrição visual do que acontece",
      "dialogue": "Nome do personagem: fala",
      "action": "conversar",
      "background": "#172554"
    }
  ]
}

O campo dialogue pode ficar vazio quando não houver fala.

action deve ser:
parado, conversar, reagir, apontar, andar,
correr ou comemorar.

background deve ser uma cor hexadecimal.
`;

      const resultadoIA = ehProvedorGratuito
        ? await executarTextoComFallback({
            provedorPreferido: provedor,
            chavesPorProvedor,
            modelosPorProvedor,
            permitirPagos: false,
            instrucao,
            formatoJson: true
          })
        : await executarTextoComProvedor({
            provedor,
            apiKey: chave,
            modelo,
            instrucao,
            formatoJson: true
          });

      const provedorUsado = resultadoIA.provedor || provedor;
      const infoProvedorUsado = obterProvedor(provedorUsado) || infoProvedor;
      const tentativasSanitizadas = Array.isArray(resultadoIA.tentativas)
        ? resultadoIA.tentativas.map(t => ({
            provedor: t.provedor,
            modelo: t.modelo || null,
            status: t.status || null,
            erro: String(t.erro || '').slice(0, 200)
          }))
        : [];

      const textoGerado = resultadoIA.texto;

      if (!textoGerado) {
        throw new Error(
          'A inteligência artificial não retornou uma história.'
        );
      }

      const historia = extrairJsonSeguro(textoGerado);

      if (
        !Array.isArray(historia.scenes) ||
        !historia.scenes.length
      ) {
        throw new Error(
          'A inteligência artificial não criou cenas válidas.'
        );
      }

      const cenas = historia.scenes.map((cena, indice) => ({
        id: `${provedor}-scene-${Date.now()}-${indice}`,
        name: String(cena.name || `Cena ${indice + 1}`),
        description: String(cena.description || ''),
        dialogue: String(cena.dialogue || ''),
        action: [
          'parado',
          'conversar',
          'reagir',
          'apontar',
          'andar',
          'correr',
          'comemorar'
        ].includes(cena.action)
          ? cena.action
          : 'parado',
        background: /^#[0-9a-fA-F]{6}$/.test(
          cena.background || ''
        )
          ? cena.background
          : '#172554',
        durationInSeconds: 5
      }));

      return res.json({
        sucesso: true,
        mensagem: resultadoIA.fallbackUsado
          ? `Roteiro organizado pelo ${infoProvedorUsado.nome} (fallback automático).`
          : `Roteiro organizado pelo ${infoProvedorUsado.nome}!`,
        provedorUtilizado: provedorUsado,
        modeloUtilizado: resultadoIA.modelo,
        fallbackUsado: Boolean(resultadoIA.fallbackUsado),
        tentativas: tentativasSanitizadas,
        uso: resultadoIA.uso,
        title: String(historia.title || 'Minha história'),
        scenes: cenas
      });

    } catch (erro) {
      console.error('Erro ao organizar roteiro:', erro);

      return res.status(erro.status || 500).json({
        sucesso: false,
        mensagem:
          erro.message ||
          'Não foi possível organizar o roteiro.',
        ...(Array.isArray(erro.tentativas) ? {
          tentativas: erro.tentativas.map(t => ({
            provedor: t.provedor,
            modelo: t.modelo || null,
            status: t.status || null,
            erro: String(t.erro || '').slice(0, 200)
          }))
        } : {})
      });
    }
  }
);

// TESTE DE VOZ
app.get('/api/testar-voz', exigirUsuarioMidia, async (req, res) => {
  let nomeArquivo = '';
  try {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });

    nomeArquivo = `teste-voz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp3`;
    const caminhoArquivo = path.join(OUTPUT_DIR, nomeArquivo);
    temporaryMediaOwners.set(nomeArquivo, req.usuarioId);

    const tts = new EdgeTTS({
      voice: 'pt-BR-FranciscaNeural',
      lang: 'pt-BR',
      timeout: 60000
    });

    await tts.ttsPromise(
      'Olá! Eu sou a voz do Estúdio IA. Agora nossas histórias poderão ganhar vida!',
      caminhoArquivo
    );

    return res.sendFile(caminhoArquivo);

  } catch (erro) {
    if (nomeArquivo) {
      await removerMidiaTemporaria({
        outputDir: OUTPUT_DIR,
        temporaryMediaOwners,
        nomeArquivo
      });
    }
    console.error('Erro no teste de voz:', erro);

    return res.status(500).send(
      'Não foi possível gerar a voz.'
    );
  }
});

// PERSONAGENS
app.get('/api/personagens', (req, res) => {
  res.json({
    personagens: []
  });
});

// GERAÇÃO DE VOZ
app.post('/api/voz', exigirUsuarioMidia, limiterVoz, async (req, res) => {
  let nomeArquivoUpload = '';
  let nomeArquivoGerado = '';
  try {
    const { texto = '', voz, audioUsuarioBase64 = '', audioUsuarioFormato = 'wav' } = req.body || {};
    const temUploadUsuario = typeof audioUsuarioBase64 === 'string' && audioUsuarioBase64.trim().length > 0;

    if ((!texto || typeof texto !== 'string' || !texto.trim()) && !temUploadUsuario) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Digite um texto para gerar a voz.'
      });
    }

    if (typeof texto === 'string' && texto.length > 1000) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'O texto deve ter até 1000 caracteres por trecho.'
      });
    }

    const vozesPermitidas = [
      'pt-BR-FranciscaNeural',
      'pt-BR-AntonioNeural'
    ];

    const vozEscolhida = vozesPermitidas.includes(voz)
      ? voz
      : 'pt-BR-FranciscaNeural';

    await fs.mkdir(OUTPUT_DIR, { recursive: true });

    const fileBase = `voz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let audioUsuarioPath = '';

    if (temUploadUsuario) {
      const extPermitidas = ['wav', 'mp3'];
      const ext = extPermitidas.includes(String(audioUsuarioFormato).toLowerCase())
        ? String(audioUsuarioFormato).toLowerCase()
        : 'wav';
      const base64Limpo = audioUsuarioBase64.replace(/^data:audio\/[a-z0-9.+-]+;base64,/i, '').trim();
      const bufferAudio = Buffer.from(base64Limpo, 'base64');
      if (!bufferAudio.length || bufferAudio.length > 5 * 1024 * 1024) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Áudio enviado inválido ou acima de 5 MB.'
        });
      }
      nomeArquivoUpload = `${fileBase}-upload.${ext}`;
      audioUsuarioPath = path.join(OUTPUT_DIR, nomeArquivoUpload);
      await fs.writeFile(audioUsuarioPath, bufferAudio);
      temporaryMediaOwners.set(nomeArquivoUpload, req.usuarioId);
    }

    const resultado = await gerarNarracaoComFallback({
      texto: String(texto || '').trim(),
      outputDir: OUTPUT_DIR,
      fileBase,
      voice: vozEscolhida,
      lang: 'pt-BR',
      audioUsuarioPath
    });

    if (!resultado.ok || !resultado.outputPath) {
      if (nomeArquivoUpload) {
        await removerMidiaTemporaria({ outputDir: OUTPUT_DIR, temporaryMediaOwners, nomeArquivo: nomeArquivoUpload });
      }
      await removerMidiaTemporaria({ outputDir: OUTPUT_DIR, temporaryMediaOwners, nomeArquivo: `${fileBase}.mp3` });
      await removerMidiaTemporaria({ outputDir: OUTPUT_DIR, temporaryMediaOwners, nomeArquivo: `${fileBase}-piper.wav` });
      return res.status(503).json({
        sucesso: false,
        provedor: null,
        fallbackUsado: true,
        tentativas: resultado.tentativas || [],
        mensagem: resultado.aviso || 'Narração indisponível no momento.'
      });
    }

    nomeArquivoGerado = path.basename(resultado.outputPath);
    temporaryMediaOwners.set(nomeArquivoGerado, req.usuarioId);
    if (nomeArquivoUpload && nomeArquivoUpload !== nomeArquivoGerado) {
      await removerMidiaTemporaria({ outputDir: OUTPUT_DIR, temporaryMediaOwners, nomeArquivo: nomeArquivoUpload });
    }

    return res.json({
      sucesso: true,
      mensagem: resultado.fallbackUsado
        ? `Áudio gerado via fallback (${resultado.provedor}).`
        : 'Áudio gerado!',
      provedor: resultado.provedor,
      fallbackUsado: Boolean(resultado.fallbackUsado),
      tentativas: resultado.tentativas || [],
      voz: vozEscolhida,
      formato: resultado.formato,
      tamanhoBytes: resultado.tamanhoBytes,
      audioUrl: `/videos/${nomeArquivoGerado}`
    });

  } catch (erro) {
    for (const nome of [nomeArquivoUpload, nomeArquivoGerado].filter(Boolean)) {
      await removerMidiaTemporaria({
        outputDir: OUTPUT_DIR,
        temporaryMediaOwners,
        nomeArquivo: nome
      });
    }
    console.error('Erro ao gerar voz:', erro);

    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível gerar a voz. Tente novamente.'
    });
  }
});// GERAÇÃO DE VÍDEO
app.post('/api/render', exigirUsuarioMidia, limiterRenderSync, async (req, res) => {
  try {
    const opcoes = await prepararOpcoesRenderSeguras(req.body, req);
    const resultado = await renderVideo(opcoes, {
      userId: req.usuarioId || null,
      onUpdate: persistirJobRender,
      onClaim: claimRenderJob,
      onFinalize: finalizarRenderPersistente
    });

    return res.json({
      sucesso: true,
      mensagem: 'Vídeo criado!',
      videoUrl: `/videos/${resultado.fileName}`,
      tamanhoBytes: resultado.tamanhoBytes,
      duracaoSegundos: resultado.duracaoSegundos,
      tempoRenderMs: resultado.tempoRenderMs
    });

  } catch (erro) {
    console.error('Erro ao gerar vídeo:', erro);

    return res.status(erro.status || 500).json({
      sucesso: false,
      mensagem:
        erro.message ||
        'Não foi possível gerar o vídeo.'
    });
  }
});

// === FILA ASSÍNCRONA DE RENDERIZAÇÃO E MÉTRICAS ===
const cotaRenderDiaria = createQuotaStore({
  supabase: supabaseAdmin,
  limites: {
    limiteDiarioTotal: Number(process.env.RENDER_QUOTA_DAILY_TOTAL) || 60,
    limiteDiario3D: Number(process.env.RENDER_QUOTA_DAILY_3D) || 12
  }
});

app.get('/api/cotas/me', exigirUsuario, async (req, res) => {
  const resumo = await cotaRenderDiaria.obterResumo(req.usuarioId);
  return res.json({
    sucesso: true,
    cota: resumo
  });
});

app.post('/api/render/jobs', exigirUsuarioMidia, limiterRenderJobs, async (req, res) => {
  try {
    const opcoes = await prepararOpcoesRenderSeguras(req.body, req);
    const checagemCota = await cotaRenderDiaria.verificar({ userId: req.usuarioId || null, ...opcoes });
    if (!checagemCota.permitido) {
      return res.status(429).json({
        sucesso: false,
        codigo: 'QUOTA_EXCEEDED',
        mensagem: checagemCota.motivo,
        cota: checagemCota
      });
    }
    const { job } = await enfileirarRender(
      opcoes,
      {
        userId: req.usuarioId || null,
        onUpdate: persistirJobRender,
        onClaim: claimRenderJob,
        onFinalize: finalizarRenderPersistente
      }
    );
    const registroCota = await cotaRenderDiaria.registrar({ userId: req.usuarioId || null, ...opcoes });

    return res.status(202).json({
      sucesso: true,
      mensagem: 'Renderização adicionada à fila.',
      job,
      cota: {
        origem: registroCota.origem,
        usadosHoje: registroCota.total,
        usados3DHoje: registroCota.total3D
      }
    });
  } catch (erro) {
    return res.status(erro.status || 500).json({
      sucesso: false,
      mensagem: erro.message || 'Não foi possível enfileirar a renderização.'
    });
  }
});

function mapearJobRenderPersistido(item) {
  return {
    id: item.id,
    userId: item.user_id,
    titulo: item.titulo,
    status: item.status,
    progresso: item.progresso,
    videoUrl: item.video_url,
    fileName: item.arquivo_nome,
    tamanhoBytes: item.tamanho_bytes,
    duracaoSegundos: item.duracao_segundos,
    tempoRenderMs: item.tempo_render_ms,
    erro: item.erro,
    tentativas: item.tentativas || 0,
    maxTentativas: item.max_tentativas || 3,
    metricas: item.metricas || {},
    criadoEm: item.criado_em,
    iniciadoEm: item.iniciado_em,
    concluidoEm: item.concluido_em
  };
}

app.get('/api/render/jobs', exigirUsuarioMidia, async (req, res) => {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.from('render_jobs')
      .select('id,user_id,titulo,status,progresso,video_url,arquivo_nome,tamanho_bytes,duracao_segundos,tempo_render_ms,erro,tentativas,max_tentativas,metricas,criado_em,iniciado_em,concluido_em')
      .eq('user_id', req.usuarioId).order('criado_em', { ascending: false }).limit(30);
    if (!error) return res.json({ sucesso: true, jobs: (data || []).map(mapearJobRenderPersistido) });
  }
  return res.json({ sucesso: true, jobs: listarJobsRender(req.usuarioId || null) });
});

app.get('/api/render/jobs/:id', exigirUsuarioMidia, async (req, res) => {
  let job = obterJobRender(req.params.id, req.usuarioId || null);
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.from('render_jobs')
      .select('id,user_id,titulo,status,progresso,video_url,arquivo_nome,tamanho_bytes,duracao_segundos,tempo_render_ms,erro,tentativas,max_tentativas,metricas,criado_em,iniciado_em,concluido_em')
      .eq('id', req.params.id).eq('user_id', req.usuarioId).maybeSingle();
    if (!error && data) job = mapearJobRenderPersistido(data);
  }
  if (!job) {
    return res.status(404).json({
      sucesso: false,
      mensagem: 'Job de renderização não encontrado.'
    });
  }
  return res.json({
    sucesso: true,
    job
  });
});

app.get('/api/render/metricas', (req, res) => {
  return res.json({
    sucesso: true,
    ...obterStatusFila(),
    capacidadeEstimada: estimarCapacidadeDiaria({ workers: Number(process.env.RENDER_WORKERS) || 2 })
  });
});

// === LEGENDAS REAIS (SRT / WebVTT / JSON) ===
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

// === EQUIPE DOS 12 AGENTES (ATLAS E ORQUESTRADOR) ===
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

app.get('/api/equipes', (req, res) => {
  const conflitos = detectarConflitosArquivos(EQUIPES_OPERACAO);
  return res.json({
    sucesso: true,
    total: EQUIPES_OPERACAO.length,
    conflitos,
    equipes: EQUIPES_OPERACAO
  });
});

app.get('/api/departamentos', (req, res) => {
  return res.json({
    sucesso: true,
    resumo: resumirDepartamentos(DEPARTAMENTOS_OPERACAO),
    departamentos: DEPARTAMENTOS_OPERACAO
  });
});

app.get('/api/diagnostico', (req, res) => {
  return res.json(coletarDiagnosticoSistema({
    renderWorkers: Number(process.env.RENDER_WORKERS) || 1,
    quotaDiariaTotal: Number(process.env.RENDER_QUOTA_DAILY_TOTAL) || 60,
    quotaDiaria3D: Number(process.env.RENDER_QUOTA_DAILY_3D) || 12
  }));
});

app.post('/api/qualidade/auditar', limiterQualidade, (req, res) => {
  const { scenes = [], sceneDurations = [], characters = [] } = req.body || {};
  if (!Array.isArray(scenes) || !Array.isArray(sceneDurations) || !Array.isArray(characters)) {
    return res.status(400).json({ sucesso: false, mensagem: 'Parâmetros inválidos: scenes, sceneDurations e characters devem ser arrays.' });
  }
  if (scenes.length > 200) {
    return res.status(400).json({ sucesso: false, mensagem: 'Limite máximo de 200 cenas por auditoria.' });
  }
  return res.json({
    sucesso: true,
    ...auditarContinuidadeProjeto({ scenes, sceneDurations, characters })
  });
});

app.get('/api/templates', (req, res) => {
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

app.get('/api/planos', (req, res) => {
  const planos = listarPlanosFuturos();
  return res.json({
    sucesso: true,
    cobrancaAtiva: false,
    total: planos.length,
    planos
  });
});

app.get('/api/contratos-externos', (req, res) => {
  const contratos = listarStatusRecursosExternos();
  return res.json({
    sucesso: true,
    total: contratos.length,
    contratos
  });
});

app.get('/api/agentes', (req, res) => {
  return res.json({
    sucesso: true,
    total: listarAgentesPublico().length,
    agentes: listarAgentesPublico()
  });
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

app.post('/api/agentes/executar', exigirUsuario, limiterAgentesExec, async (req, res) => {
  try {
    const body = req.body || {};
    const usarIA = Boolean(body.usarIA);
    const provedor = String(body.provedor || 'gemini');
    const modelo = String(body.modelo || '');

    let chamarIA = null;

    if (usarIA) {
      const infoProvedor = obterProvedor(provedor);
      if (!infoProvedor || !infoProvedor.capacidades.texto) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Escolha um provedor de IA de texto válido.'
        });
      }

      const chave = await resolverChaveProvedor(req.usuarioId, provedor);

      chamarIA = ({ systemPrompt, instrucao, formatoJson }) =>
        executarTextoComProvedor({
          provedor,
          apiKey: chave,
          modelo,
          systemPrompt,
          instrucao,
          formatoJson
        });
    }

    const resultado = await executarPipelineAgentes({
      userId: req.usuarioId,
      entrada: body,
      chamarIA,
      persistirExecucao: persistirExecucaoAgente
    });

    return res.json({
      sucesso: true,
      ...resultado
    });
  } catch (erro) {
    console.error('Erro ao executar equipe de agentes:', erro);
    return res.status(erro.status || 500).json({
      sucesso: false,
      mensagem: erro.message || 'Não foi possível executar os agentes.'
    });
  }
});

app.get('/api/agentes/execucoes', exigirUsuario, async (req, res) => {
  try {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('agent_runs')
        .select('id, titulo, status, modo, provedor, modelo, metricas, erros, criado_em, concluido_em')
        .eq('user_id', req.usuarioId)
        .order('criado_em', { ascending: false })
        .limit(20);

      if (!error && Array.isArray(data)) {
        return res.json({
          sucesso: true,
          origem: 'supabase',
          execucoes: data
        });
      }
    }

    return res.json({
      sucesso: true,
      origem: 'memoria',
      execucoes: listarHistoricoMemoria(req.usuarioId)
    });
  } catch (erro) {
    return res.json({
      sucesso: true,
      origem: 'memoria',
      execucoes: listarHistoricoMemoria(req.usuarioId)
    });
  }
});

// Biblioteca e entrega autenticada: nunca expor OUTPUT_DIR com express.static.
app.get('/api/videos', exigirUsuario, async (req, res) => {
  if (!supabaseAdmin) return res.status(503).json({ sucesso: false, mensagem: 'Biblioteca em nuvem indisponível.' });
  const { data, error } = await supabaseAdmin.from('videos_finais')
    .select('id, titulo, tamanho_bytes, duracao_segundos, formato, criado_em, render_job_id')
    .eq('user_id', req.usuarioId).order('criado_em', { ascending: false }).limit(100);
  if (error) return res.status(500).json({ sucesso: false, mensagem: 'Não foi possível listar seus vídeos.' });
  return res.json({ sucesso: true, videos: data || [] });
});

app.get('/api/videos/by-job/:jobId/content', exigirUsuario, async (req, res) => {
  if (!supabaseAdmin) return res.status(503).json({ sucesso: false, mensagem: 'Armazenamento persistente indisponível.' });
  if (!/^job-[a-zA-Z0-9_-]{1,120}$/.test(req.params.jobId)) return res.status(404).json({ sucesso: false, mensagem: 'Vídeo não encontrado.' });
  const { data: video, error } = await supabaseAdmin.from('videos_finais')
    .select('id,storage_path').eq('user_id', req.usuarioId)
    .eq('render_job_id', req.params.jobId).maybeSingle();
  if (error || !video?.id || typeof video.storage_path !== 'string') return res.status(404).json({ sucesso: false, mensagem: 'Vídeo não encontrado.' });
  // O caminho vem do registro confirmado do próprio usuário e precisa seguir
  // o formato imutável emitido pelo worker; rejeite qualquer caminho adulterado.
  const partesStorage = video.storage_path.split('/');
  const nomeObjeto = partesStorage[2] || '';
  if (partesStorage.length !== 3 || partesStorage[0] !== req.usuarioId || partesStorage[1] !== req.params.jobId || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.mp4$/.test(nomeObjeto)) {
    return res.status(404).json({ sucesso: false, mensagem: 'Vídeo não encontrado.' });
  }
  const storagePath = video.storage_path;
  const storageUrl = `${process.env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${encodeURIComponent(VIDEO_BUCKET)}/${storagePath.split('/').map(encodeURIComponent).join('/')}`;
  const headers = {
    apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
  };
  if (req.headers.range) headers.Range = req.headers.range;
  let upstream;
  try {
    upstream = await fetch(storageUrl, { headers });
  } catch {
    return res.status(502).json({ sucesso: false, mensagem: 'Não foi possível abrir o vídeo.' });
  }
  if ((!upstream.ok && upstream.status !== 416) || (upstream.status !== 416 && !upstream.body)) {
    return res.status(502).json({ sucesso: false, mensagem: 'Não foi possível abrir o vídeo.' });
  }
  res.status(upstream.status);
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Cache-Control', 'private, no-store');
  for (const header of ['content-length', 'content-range', 'accept-ranges']) {
    if (upstream.headers.has(header)) res.setHeader(header, upstream.headers.get(header));
  }
  if (upstream.status === 416) return res.end();
  return Readable.fromWeb(upstream.body).pipe(res);
});

// === SONIC (TRILHA MUSICAL & SFX REAIS WAV PROCEDURAIS / FREESOUND OPCIONAL) ===
app.get('/api/sonic/provedores', (req, res) => {
  return res.json({
    sucesso: true,
    provedores: listarProvedoresSonic()
  });
});

app.post('/api/sonic/gerar', exigirUsuarioMidia, limiterSonic, async (req, res) => {
  try {
    const {
      genero = 'Aventura',
      scenes = [],
      sceneDurations = [],
      incluirMusica = true,
      incluirSfx = true,
      volumeMusica = 0.18,
      volumeSfx = 0.25,
      provedor = 'procedural_local'
    } = req.body || {};

    if (!Array.isArray(scenes) || !scenes.length) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Envie pelo menos uma cena para gerar trilha e efeitos sonoros.'
      });
    }

    const pacote = await gerarPacoteSonic({
      outputDir: OUTPUT_DIR,
      genero,
      scenes,
      sceneDurations,
      incluirMusica: incluirMusica !== false,
      incluirSfx: incluirSfx !== false,
      volumeMusica,
      volumeSfx,
      provedor
    });

    // Registra posse dos arquivos WAV/MP3 gerados para entrega autenticada e validação em mediaPolicy
    if (req.usuarioId) {
      if (pacote.trilha?.fileName) temporaryMediaOwners.set(pacote.trilha.fileName, req.usuarioId);
      for (const sfx of pacote.sfx || []) {
        if (sfx.fileName) temporaryMediaOwners.set(sfx.fileName, req.usuarioId);
      }
    }

    return res.json({
      sucesso: true,
      ...pacote
    });
  } catch (erro) {
    console.error('Erro ao gerar áudio Sonic:', erro);
    return res.status(500).json({
      sucesso: false,
      mensagem: erro.message || 'Não foi possível gerar trilha e efeitos sonoros.'
    });
  }
});

// Renomear vídeo final na biblioteca em nuvem (somente dono)
app.patch('/api/videos/:id', exigirUsuario, async (req, res) => {
  if (!supabaseAdmin) return res.status(503).json({ sucesso: false, mensagem: 'Biblioteca em nuvem indisponível.' });
  const novoTitulo = String(req.body?.titulo || '').trim().slice(0, 200);
  if (!novoTitulo) return res.status(400).json({ sucesso: false, mensagem: 'Informe um título válido.' });
  const { data, error } = await supabaseAdmin.from('videos_finais')
    .update({ titulo: novoTitulo })
    .eq('id', req.params.id).eq('user_id', req.usuarioId)
    .select('id, titulo, atualizado_em').maybeSingle();
  if (error) return res.status(500).json({ sucesso: false, mensagem: 'Não foi possível renomear o vídeo.' });
  if (!data) return res.status(404).json({ sucesso: false, mensagem: 'Vídeo não encontrado.' });
  return res.json({ sucesso: true, video: data });
});

// Excluir vídeo final na biblioteca em nuvem e no Storage (somente dono)
app.delete('/api/videos/:id', exigirUsuario, async (req, res) => {
  if (!supabaseAdmin) return res.status(503).json({ sucesso: false, mensagem: 'Biblioteca em nuvem indisponível.' });
  const { data: video, error } = await supabaseAdmin.from('videos_finais')
    .select('id, storage_path').eq('id', req.params.id).eq('user_id', req.usuarioId).maybeSingle();
  if (error) return res.status(500).json({ sucesso: false, mensagem: 'Erro ao consultar vídeo.' });
  if (!video) return res.status(404).json({ sucesso: false, mensagem: 'Vídeo não encontrado.' });
  if (video.storage_path) {
    const { error: erroStorage } = await supabaseAdmin.storage.from(VIDEO_BUCKET).remove([video.storage_path]);
    if (erroStorage) return res.status(502).json({ sucesso: false, mensagem: 'Não foi possível remover o arquivo do Storage.' });
  }
  const { error: erroDel } = await supabaseAdmin.from('videos_finais')
    .delete().eq('id', req.params.id).eq('user_id', req.usuarioId);
  if (erroDel) return res.status(500).json({ sucesso: false, mensagem: 'Não foi possível excluir o registro do vídeo.' });
  return res.json({ sucesso: true, id: req.params.id });
});

// Compatibilidade para os antigos URLs /videos/<arquivo>: exige token e dono do job.
app.get('/videos/:fileName', exigirUsuario, async (req, res) => {
  const fileName = path.basename(req.params.fileName);
  if ((fileName.endsWith('.mp3') || fileName.endsWith('.wav')) && temporaryMediaOwners.get(fileName) === req.usuarioId) {
    const audioPath = path.join(OUTPUT_DIR, fileName);
    try { await fs.access(audioPath); return res.sendFile(audioPath); }
    catch { temporaryMediaOwners.delete(fileName); return res.status(410).end(); }
  }
  if (!supabaseAdmin) return res.status(404).end();
  const { data, error } = await supabaseAdmin.from('render_jobs').select('id')
    .eq('user_id', req.usuarioId).eq('arquivo_nome', fileName)
    .eq('status', 'concluido').maybeSingle();
  if (error || !data) return res.status(404).end();
  const localPath = path.join(OUTPUT_DIR, fileName);
  try { await fs.access(localPath); return res.sendFile(localPath); }
  catch { return res.status(410).json({ sucesso: false, mensagem: 'Arquivo local expirou; use a biblioteca persistente.' }); }
});

// API desconhecida deve devolver JSON, nunca o HTML da SPA.
app.use('/api', (req, res) => {
  res.status(404).json({
    sucesso: false,
    mensagem: 'Endpoint da API não encontrado.'
  });
});

// ARQUIVOS DO APLICATIVO
app.use(
  express.static(
    path.join(__dirname, 'dist')
  )
);

// ABRIR O APLICATIVO
app.get('*', (req, res) => {
  res.sendFile(
    path.join(__dirname, 'dist', 'index.html'),
    erro => {
      if (erro && !res.headersSent) {
        res.status(503).json({
          sucesso: false,
          mensagem: 'Frontend não compilado ou ausente em dist/. Execute o build com as variáveis VITE_* configuradas.'
        });
      }
    }
  );
});

// Erros de CORS e middleware retornam JSON em vez de HTML padrão do Express.
app.use((erro, req, res, next) => {
  if (res.headersSent) return next(erro);
  const corsNegado = /origem não autorizada/i.test(erro?.message || '');
  return res.status(corsNegado ? 403 : (erro?.status || 500)).json({
    sucesso: false,
    mensagem: corsNegado
      ? 'Origem não autorizada pelo CORS.'
      : 'Erro interno do servidor.'
  });
});

// LIMPEZA PERIÓDICA DE TEMPORÁRIOS
limparArquivosAntigos();
setInterval(limparArquivosAntigos, 30 * 60 * 1000).unref();

// Recupera jobs que ficaram em fila ou renderizando após reinício.
async function recuperarFilaPersistida() {
  if (!supabaseAdmin) return;
  try {
    const { data, error } = await supabaseAdmin.from('render_jobs')
      .select('id,user_id,status,render_data,tentativas,max_tentativas')
      .in('status', ['em_fila', 'renderizando'])
      .order('criado_em', { ascending: true });
    if (error) throw error;
    const ids = await restaurarJobsRender(data || [], {
      onUpdate: persistirJobRender,
      onClaim: claimRenderJob,
      onFinalize: finalizarRenderPersistente
    });
    console.log(`Fila persistida recuperada: ${ids.length} job(s).`);
  } catch (erro) {
    console.error('Falha ao recuperar fila persistida:', erro.message);
  }
}

// O servidor precisa começar a responder (health check /api/status) mesmo se o
// Supabase estiver lento ou indisponível no boot. A recuperação da fila roda em
// segundo plano e tem tempo limite próprio para não prender conexões.
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Estúdio IA funcionando na porta ${PORT}`);
  const timerRecuperacao = setTimeout(() => {
    console.warn('Recuperação da fila persistida ainda em andamento após 15s; servidor já está no ar.');
  }, 15000);
  timerRecuperacao.unref?.();
  recuperarFilaPersistida()
    .catch(erro => console.error('Falha ao recuperar fila persistida:', erro?.message || erro))
    .finally(() => clearTimeout(timerRecuperacao));
});
