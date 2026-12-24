import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { EdgeTTS } from 'node-edge-tts';
import { renderVideo } from './render-service.js';
import {
  PROVEDORES_IDS,
  listarCatalogoPublico,
  obterProvedor,
  testarConexaoProvedor,
  listarModelosOpenRouter,
  executarTextoComProvedor
} from './server/aiProviders.js';

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.join(__dirname, 'out');

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(item => item.trim())
  .filter(Boolean);

const REQUIRE_AUTH_MEDIA = process.env.REQUIRE_AUTH_MEDIA === 'true';
const ARQUIVO_MAX_IDADE_MS = 2 * 60 * 60 * 1000;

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

// AUTENTICAÇÃO OPCIONAL (TRANSICAO) PARA ROTAS DE MÍDIA
function exigirUsuarioMidia(req, res, next) {
  if (!REQUIRE_AUTH_MEDIA) {
    return next();
  }
  return exigirUsuario(req, res, next);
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

// LIMPEZA AUTOMÁTICA DE ARQUIVOS TEMPORÁRIOS ANTIGOS EM out/
async function limparArquivosAntigos() {
  try {
    const entradas = await fs.readdir(OUTPUT_DIR);
    const agora = Date.now();

    for (const nome of entradas) {
      if (!nome.endsWith('.mp3') && !nome.endsWith('.mp4')) continue;

      const caminho = path.join(OUTPUT_DIR, nome);
      try {
        const info = await fs.stat(caminho);
        if (info.isFile() && agora - info.mtimeMs > ARQUIVO_MAX_IDADE_MS) {
          await fs.unlink(caminho);
        }
      } catch {
        // Ignora arquivo removido concorrentemente
      }
    }
  } catch {
    // Diretório out/ ainda não criado
  }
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
app.get('/api/status', (req, res) => {
  res.json({
    sucesso: true,
    mensagem: 'Servidor do Estúdio IA funcionando!',
    versao: '2.0.0',
    supabaseConfigurado: Boolean(supabaseAdmin),
    cofreConfigurado: Boolean(
      supabaseAdmin &&
      /^[a-fA-F0-9]{64}$/.test(
        process.env.AI_ENCRYPTION || ''
      )
    ),
    corsRestrito: ALLOWED_ORIGINS.length > 0,
    authVozRenderAtiva: REQUIRE_AUTH_MEDIA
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

      const { data: conexao, error: erroConexao } = await supabaseAdmin
        .from('ai_connections')
        .select('provider, encrypted_key, encryption_iv, encryption_tag')
        .eq('user_id', req.usuarioId)
        .eq('provider', provider)
        .maybeSingle();

      if (erroConexao) throw erroConexao;

      if (!conexao) {
        return res.status(404).json({
          sucesso: false,
          mensagem: 'Este provedor ainda não está conectado na sua conta.'
        });
      }

      const chave = descriptografar(conexao);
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

      return res.status(502).json({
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

      // BUSCAR SOMENTE A CHAVE DO CLIENTE LOGADO
      const { data: conexao, error: erroConexao } =
        await supabaseAdmin
          .from('ai_connections')
          .select(
            'provider, encrypted_key, encryption_iv, encryption_tag'
          )
          .eq('user_id', req.usuarioId)
          .eq('provider', provedor)
          .maybeSingle();

      if (erroConexao) throw erroConexao;

      if (!conexao) {
        return res.status(400).json({
          sucesso: false,
          mensagem:
            `Conecte sua conta do ${infoProvedor.nome} na Central de conexões antes de continuar.`
        });
      }

      const chave = descriptografar(conexao);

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

      const resultadoIA = await executarTextoComProvedor({
        provedor,
        apiKey: chave,
        modelo,
        instrucao,
        formatoJson: true
      });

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
        mensagem:
          `Roteiro organizado pelo ${infoProvedor.nome}!`,
        provedorUtilizado: provedor,
        modeloUtilizado: resultadoIA.modelo,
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
          'Não foi possível organizar o roteiro.'
      });
    }
  }
);

// TESTE DE VOZ
app.get('/api/testar-voz', exigirUsuarioMidia, async (req, res) => {
  try {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });

    const nomeArquivo = `teste-voz-${Date.now()}.mp3`;
    const caminhoArquivo = path.join(OUTPUT_DIR, nomeArquivo);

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
app.post('/api/voz', exigirUsuarioMidia, async (req, res) => {
  try {
    const { texto, voz } = req.body || {};

    if (
      !texto ||
      typeof texto !== 'string' ||
      !texto.trim()
    ) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Digite um texto para gerar a voz.'
      });
    }

    if (texto.length > 1000) {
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

    const nomeArquivo =
      `voz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp3`;

    const caminhoArquivo = path.join(
      OUTPUT_DIR,
      nomeArquivo
    );

    const tts = new EdgeTTS({
      voice: vozEscolhida,
      lang: 'pt-BR',
      outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
      timeout: 60000
    });

    await tts.ttsPromise(
      texto.trim(),
      caminhoArquivo
    );

    return res.json({
      sucesso: true,
      mensagem: 'Áudio gerado!',
      voz: vozEscolhida,
      audioUrl: `/videos/${nomeArquivo}`
    });

  } catch (erro) {
    console.error('Erro ao gerar voz:', erro);

    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível gerar a voz. Tente novamente.'
    });
  }
});// GERAÇÃO DE VÍDEO
app.post('/api/render', exigirUsuarioMidia, async (req, res) => {
  try {
    const {
      title,
      background,
      durationInSeconds,
      characters,
      scenes,
      sceneDurations,
      audioClips
    } = req.body || {};

    const duracao = Math.min(
      1800,
      Math.max(1, Number(durationInSeconds) || 10)
    );

    const resultado = await renderVideo({
      title: title || 'Meu vídeo',
      background: background || '#101a35',
      durationInSeconds: duracao,
      characters: Array.isArray(characters)
        ? characters
        : [],
      scenes: Array.isArray(scenes)
        ? scenes
        : [],
      sceneDurations: Array.isArray(sceneDurations)
        ? sceneDurations
        : [],
      audioClips: Array.isArray(audioClips)
        ? audioClips
        : []
    });

    return res.json({
      sucesso: true,
      mensagem: 'Vídeo criado!',
      videoUrl: `/videos/${resultado.fileName}`
    });

  } catch (erro) {
    console.error('Erro ao gerar vídeo:', erro);

    return res.status(500).json({
      sucesso: false,
      mensagem:
        erro.message ||
        'Não foi possível gerar o vídeo.'
    });
  }
});

// ARQUIVOS DE VÍDEO
app.use(
  '/videos',
  express.static(OUTPUT_DIR)
);

// ARQUIVOS DO APLICATIVO
app.use(
  express.static(
    path.join(__dirname, 'dist')
  )
);

// ABRIR O APLICATIVO
app.get('*', (req, res) => {
  res.sendFile(
    path.join(__dirname, 'dist', 'index.html')
  );
});

// LIMPEZA PERIÓDICA DE TEMPORÁRIOS
limparArquivosAntigos();
setInterval(limparArquivosAntigos, 30 * 60 * 1000).unref();

// INICIAR SERVIDOR
app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `Estúdio IA funcionando na porta ${PORT}`
  );
});
