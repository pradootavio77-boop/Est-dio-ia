import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { EdgeTTS } from 'node-edge-tts';
import { renderVideo } from './render-service.js';

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.join(__dirname, 'out');

app.use(cors());
app.use(express.json({ limit: '20mb' }));

// SUPABASE ADMINISTRATIVO — SOMENTE NO SERVIDOR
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

// PROVEDORES PERMITIDOS
const PROVEDORES_IA = [
  'openai',
  'anthropic',
  'gemini',
  'xai',
  'deepseek',
  'mistral',
  'groq',
  'openrouter'
];

// AUTENTICAÇÃO PELO TOKEN DO SUPABASE
async function exigirUsuario(req, res, next) {
  try {
    if (!supabaseAdmin) {
      return res.status(503).json({
        sucesso: false,
        mensagem: 'O servidor ainda não está configurado para conexões.'
      });
    }

    const autorizacao = req.headers.authorization || '';
    const token = autorizacao.startsWith('Bearer ')
      ? autorizacao.slice(7)
      : '';

    if (!token) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Faça login para acessar suas conexões.'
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

// CRIPTOGRAFIA AES-256-GCM
function obterChaveMestra() {
  const valor = process.env.AI_ENCRYPTION_KEY || '';

  if (!/^[a-fA-F0-9]{64}$/.test(valor)) {
    throw new Error(
      'A chave mestra de criptografia não está configurada corretamente.'
    );
  }

  return Buffer.from(valor, 'hex');
}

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

  const tag = cipher.getAuthTag();

  return {
    encrypted_key: criptografado.toString('hex'),
    encryption_iv: iv.toString('hex'),
    encryption_tag: tag.toString('hex')
  };
}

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
    geminiConfigurado: Boolean(process.env.GEMINI_API_KEY),
    cofreConfigurado: Boolean(
      supabaseAdmin &&
      /^[a-fA-F0-9]{64}$/.test(
        process.env.AI_ENCRYPTION_KEY || ''
      )
    )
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

      res.json({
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

      res.status(500).json({
        sucesso: false,
        mensagem: 'Não foi possível consultar suas conexões.'
      });
    }
  }
);

// SALVAR OU ATUALIZAR UMA CONEXÃO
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

      res.json({
        sucesso: true,
        mensagem: 'Conexão salva com segurança.',
        provider
      });

    } catch (erro) {
      console.error('Erro ao salvar conexão:', erro);

      res.status(500).json({
        sucesso: false,
        mensagem: 'Não foi possível salvar a conexão.'
      });
    }
  }
);
