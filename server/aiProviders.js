// Catálogo central e adaptadores modulares dos provedores de IA do Estúdio IA.
// Cada provedor declara apenas capacidades reais verificáveis.

export const CATALOGO_PROVEDORES = [
  {
    id: 'gemini',
    nome: 'Google Gemini',
    detalhe: 'Google AI Studio',
    tipo: 'gemini',
    modeloPadrao: 'gemini-3.5-flash-lite',
    modeloImagemPadrao: 'gemini-3.1-flash-image',
    capacidades: {
      texto: true,
      imagem: true,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: true,
    observacaoCusto:
      'Possui faixa gratuita com limites no Google AI Studio; geração de imagens e uso acima do limite podem gerar cobrança na sua conta.'
  },
  {
    id: 'openrouter',
    nome: 'OpenRouter',
    detalhe: 'Acesso a vários modelos',
    tipo: 'openrouter',
    modeloPadrao: 'openrouter/free',
    baseUrl: 'https://openrouter.ai/api/v1',
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: true,
    observacaoCusto:
      'Oferece modelos gratuitos (openrouter/free e :free) com limite de requisições. Modelos pagos debitam créditos da sua conta OpenRouter.'
  },
  {
    id: 'anthropic',
    nome: 'Anthropic',
    detalhe: 'Claude',
    tipo: 'anthropic',
    modeloPadrao: 'claude-sonnet-4-20250514',
    baseUrl: 'https://api.anthropic.com/v1',
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: false,
    observacaoCusto:
      'API paga por uso de tokens na sua conta Anthropic. Sempre confirme antes de executar chamadas.'
  },
  {
    id: 'openai',
    nome: 'OpenAI',
    detalhe: 'GPT',
    tipo: 'openai_compat',
    modeloPadrao: 'gpt-4o-mini',
    baseUrl: 'https://api.openai.com/v1',
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: false,
    observacaoCusto:
      'API paga por uso de tokens na sua conta OpenAI.'
  },
  {
    id: 'groq',
    nome: 'Groq',
    detalhe: 'Modelos rápidos',
    tipo: 'openai_compat',
    modeloPadrao: 'llama-3.3-70b-versatile',
    baseUrl: 'https://api.groq.com/openai/v1',
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: true,
    observacaoCusto:
      'Possui faixa gratuita com limites de taxa; acima do limite há cobrança conforme plano da sua conta Groq.'
  },
  {
    id: 'mistral',
    nome: 'Mistral AI',
    detalhe: 'Mistral',
    tipo: 'openai_compat',
    modeloPadrao: 'mistral-small-latest',
    baseUrl: 'https://api.mistral.ai/v1',
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: false,
    observacaoCusto:
      'Consulte a cota e cobrança da sua conta Mistral AI antes de usar em volume.'
  },
  {
    id: 'deepseek',
    nome: 'DeepSeek',
    detalhe: 'DeepSeek',
    tipo: 'openai_compat',
    modeloPadrao: 'deepseek-chat',
    baseUrl: 'https://api.deepseek.com/v1',
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: false,
    observacaoCusto:
      'API paga por uso de tokens na sua conta DeepSeek.'
  },
  {
    id: 'xai',
    nome: 'xAI',
    detalhe: 'Grok',
    tipo: 'openai_compat',
    modeloPadrao: 'grok-2-latest',
    baseUrl: 'https://api.x.ai/v1',
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: false,
    observacaoCusto:
      'API paga por uso de tokens na sua conta xAI.'
  },
  {
    id: 'ollama',
    nome: 'Ollama',
    detalhe: 'Servidor próprio (ex.: Qwen)',
    tipo: 'ollama',
    modeloPadrao: process.env.OLLAMA_DEFAULT_MODEL || 'qwen2.5:7b',
    baseUrl: (process.env.OLLAMA_BASE_URL || '').replace(/\/$/, ''),
    capacidades: {
      texto: true,
      imagem: false,
      video: false,
      listaModelos: true
    },
    gratuitoDisponivel: true,
    exigeChaveCliente: false,
    observacaoCusto:
      'Executa modelos abertos (ex.: Qwen) em servidor próprio via OLLAMA_BASE_URL, sem exigir chave do cliente. Não gera vídeo completo; use motores especializados para imagem e vídeo.'
  }
];

export const PROVEDORES_MAP = Object.fromEntries(
  CATALOGO_PROVEDORES.map(item => [item.id, item])
);

export const PROVEDORES_IDS = CATALOGO_PROVEDORES.map(item => item.id);

export function obterConfigOllama() {
  const baseUrl = (process.env.OLLAMA_BASE_URL || '').trim().replace(/\/$/, '');
  return {
    configurado: Boolean(baseUrl),
    baseUrl,
    modeloPadrao: (process.env.OLLAMA_DEFAULT_MODEL || 'qwen2.5:7b').trim(),
    apiKey: (process.env.OLLAMA_API_KEY || '').trim()
  };
}

export function obterProvedor(id) {
  return PROVEDORES_MAP[id] || null;
}

export function listarCatalogoPublico() {
  const ollama = obterConfigOllama();
  return CATALOGO_PROVEDORES.map(p => ({
    id: p.id,
    nome: p.nome,
    detalhe: p.detalhe,
    modeloPadrao: p.id === 'ollama' ? ollama.modeloPadrao : p.modeloPadrao,
    modeloImagemPadrao: p.modeloImagemPadrao || null,
    capacidades: { ...p.capacidades },
    gratuitoDisponivel: Boolean(p.gratuitoDisponivel),
    exigeChaveCliente: p.exigeChaveCliente !== false,
    configuradoNoServidor: p.id === 'ollama' ? ollama.configurado : null,
    observacaoCusto: p.observacaoCusto
  }));
}

function sanitizarModelo(modelo, fallback) {
  const limpo = String(modelo || '').trim();
  if (!limpo) return fallback;
  if (limpo.length > 120 || !/^[a-zA-Z0-9._:/-]+$/.test(limpo)) {
    throw new Error('Identificador de modelo inválido.');
  }
  return limpo;
}

function numeroOuNull(valor) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

async function lerJsonResposta(resposta) {
  const texto = await resposta.text();
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch {
    return { message: texto.slice(0, 300) };
  }
}

export async function listarModelosOpenRouter(apiKey) {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const resposta = await fetch('https://openrouter.ai/api/v1/models', {
    method: 'GET',
    headers
  });

  const dados = await lerJsonResposta(resposta);

  if (!resposta.ok) {
    throw new Error(
      dados.error?.message ||
      dados.message ||
      'Não foi possível consultar os modelos do OpenRouter.'
    );
  }

  const lista = Array.isArray(dados.data) ? dados.data : [];

  const modelos = lista
    .map(item => {
      const precoEntradaToken = numeroOuNull(item.pricing?.prompt);
      const precoSaidaToken = numeroOuNull(item.pricing?.completion);
      const gratuito =
        String(item.id || '').endsWith(':free') ||
        (precoEntradaToken === 0 && precoSaidaToken === 0);

      return {
        id: String(item.id || ''),
        nome: String(item.name || item.id || ''),
        contexto: numeroOuNull(item.context_length),
        gratuito,
        precoEntradaPorMilhaoUsd:
          precoEntradaToken !== null ? Number((precoEntradaToken * 1_000_000).toFixed(4)) : null,
        precoSaidaPorMilhaoUsd:
          precoSaidaToken !== null ? Number((precoSaidaToken * 1_000_000).toFixed(4)) : null
      };
    })
    .filter(item => item.id)
    .sort((a, b) => {
      if (a.gratuito !== b.gratuito) return a.gratuito ? -1 : 1;
      return a.nome.localeCompare(b.nome);
    });

  return {
    total: modelos.length,
    totalGratuitos: modelos.filter(m => m.gratuito).length,
    modelos
  };
}

// Testa a conexão real sem executar geração paga de texto/imagem.
export async function testarConexaoProvedor({ provedor, apiKey }) {
  const info = obterProvedor(provedor);
  if (!info) {
    throw new Error('Provedor de IA não encontrado.');
  }

  if (info.tipo === 'gemini') {
    const resposta = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models',
      {
        method: 'GET',
        headers: { 'x-goog-api-key': apiKey }
      }
    );

    const dados = await lerJsonResposta(resposta);

    if (!resposta.ok) {
      throw new Error(
        dados.error?.message ||
        'A chave Gemini não pôde ser validada.'
      );
    }

    const total = Array.isArray(dados.models) ? dados.models.length : 0;

    return {
      provedor: info.id,
      valido: true,
      custoDoTeste: 'Gratuito (consulta de modelos)',
      mensagem: `Conexão Gemini válida! ${total} modelo(s) visíveis na sua conta.`,
      totalModelos: total,
      limites: null
    };
  }

  if (info.tipo === 'openrouter') {
    const [respChave, respModelos] = await Promise.all([
      fetch('https://openrouter.ai/api/v1/auth/key', {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey}` }
      }),
      fetch('https://openrouter.ai/api/v1/models', {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey}` }
      })
    ]);

    const dadosChave = await lerJsonResposta(respChave);

    if (!respChave.ok) {
      throw new Error(
        dadosChave.error?.message ||
        'A chave OpenRouter não pôde ser validada.'
      );
    }

    const dadosModelos = respModelos.ok
      ? await lerJsonResposta(respModelos)
      : { data: [] };

    const lista = Array.isArray(dadosModelos.data) ? dadosModelos.data : [];
    const totalGratuitos = lista.filter(
      item =>
        String(item.id || '').endsWith(':free') ||
        (Number(item.pricing?.prompt) === 0 && Number(item.pricing?.completion) === 0)
    ).length;

    const d = dadosChave.data || {};
    const limites = {
      usoUsd: numeroOuNull(d.usage),
      limiteUsd: numeroOuNull(d.limit),
      limiteRestanteUsd: numeroOuNull(d.limit_remaining),
      planoGratuito: typeof d.is_free_tier === 'boolean' ? d.is_free_tier : null
    };

    return {
      provedor: info.id,
      valido: true,
      custoDoTeste: 'Gratuito (consulta de chave e modelos)',
      mensagem: `Conexão OpenRouter válida! ${lista.length} modelo(s) disponíveis (${totalGratuitos} gratuito(s)).`,
      totalModelos: lista.length,
      totalGratuitos,
      limites
    };
  }

  if (info.tipo === 'anthropic') {
    const resposta = await fetch(`${info.baseUrl}/models`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      }
    });

    const dados = await lerJsonResposta(resposta);

    if (!resposta.ok) {
      throw new Error(
        dados.error?.message ||
        'A chave Anthropic (Claude) não pôde ser validada.'
      );
    }

    const total = Array.isArray(dados.data) ? dados.data.length : 0;

    return {
      provedor: info.id,
      valido: true,
      custoDoTeste: 'Gratuito (consulta de modelos)',
      mensagem: `Conexão Anthropic válida! ${total} modelo(s) Claude disponíveis.`,
      totalModelos: total,
      limites: null
    };
  }

  if (info.tipo === 'ollama') {
    const cfg = obterConfigOllama();
    if (!cfg.configurado) {
      throw new Error(
        'Servidor Ollama não configurado. Defina OLLAMA_BASE_URL nas variáveis de ambiente do servidor.'
      );
    }

    const headers = cfg.apiKey
      ? { Authorization: `Bearer ${cfg.apiKey}` }
      : {};

    const resposta = await fetch(`${cfg.baseUrl}/api/tags`, {
      method: 'GET',
      headers
    });

    const dados = await lerJsonResposta(resposta);

    if (!resposta.ok) {
      throw new Error(
        dados.error ||
        dados.message ||
        'Não foi possível conectar ao servidor Ollama configurado.'
      );
    }

    const lista = Array.isArray(dados.models) ? dados.models : [];

    return {
      provedor: info.id,
      valido: true,
      custoDoTeste: 'Gratuito (servidor próprio Ollama)',
      mensagem: `Ollama conectado! ${lista.length} modelo(s) instalado(s) no servidor.`,
      totalModelos: lista.length,
      modelos: lista.map(m => ({
        id: String(m.name || m.model || ''),
        nome: String(m.name || m.model || ''),
        tamanhoBytes: numeroOuNull(m.size)
      })).filter(m => m.id),
      limites: null
    };
  }

  // Provedores compatíveis com OpenAI
  const resposta = await fetch(`${info.baseUrl}/models`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${apiKey}` }
  });

  const dados = await lerJsonResposta(resposta);

  if (!resposta.ok) {
    throw new Error(
      dados.error?.message ||
      dados.message ||
      `A chave ${info.nome} não pôde ser validada.`
    );
  }

  const total = Array.isArray(dados.data) ? dados.data.length : 0;

  return {
    provedor: info.id,
    valido: true,
    custoDoTeste: 'Gratuito (consulta de modelos)',
    mensagem: `Conexão ${info.nome} válida! ${total} modelo(s) disponíveis.`,
    totalModelos: total,
    limites: null
  };
}

export async function executarTextoComProvedor({
  provedor,
  apiKey,
  modelo,
  instrucao,
  systemPrompt = '',
  formatoJson = true
}) {
  const info = obterProvedor(provedor);
  if (!info || !info.capacidades.texto) {
    throw new Error('Provedor de texto não suportado.');
  }

  const modeloFinal = sanitizarModelo(modelo, info.modeloPadrao);

  // GEMINI
  if (info.tipo === 'gemini') {
    const corpo = {
      contents: [{ parts: [{ text: instrucao }] }],
      generationConfig: formatoJson
        ? { responseMimeType: 'application/json' }
        : {}
    };

    if (systemPrompt) {
      corpo.systemInstruction = {
        parts: [{ text: systemPrompt }]
      };
    }

    const resposta = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modeloFinal)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(corpo)
      }
    );

    const dados = await lerJsonResposta(resposta);

    if (!resposta.ok) {
      const err = new Error(
        dados.error?.message || 'O Gemini não conseguiu processar a solicitação.'
      );
      err.status = 502;
      err.detalhes = dados;
      throw err;
    }

    const texto = dados.candidates?.[0]?.content?.parts
      ?.map(parte => parte.text || '')
      .join('')
      .trim();

    const meta = dados.usageMetadata || {};

    return {
      texto,
      provedor: info.id,
      modelo: modeloFinal,
      uso: {
        tokensEntrada: numeroOuNull(meta.promptTokenCount),
        tokensSaida: numeroOuNull(meta.candidatesTokenCount),
        tokensTotal: numeroOuNull(meta.totalTokenCount),
        custoUsd: null
      }
    };
  }

  // ANTHROPIC (CLAUDE)
  if (info.tipo === 'anthropic') {
    const corpo = {
      model: modeloFinal,
      max_tokens: 4096,
      messages: [{ role: 'user', content: instrucao }]
    };

    if (systemPrompt) {
      corpo.system = systemPrompt;
    }

    const resposta = await fetch(`${info.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(corpo)
    });

    const dados = await lerJsonResposta(resposta);

    if (!resposta.ok) {
      const err = new Error(
        dados.error?.message || 'A Anthropic (Claude) não conseguiu processar a solicitação.'
      );
      err.status = 502;
      err.detalhes = dados;
      throw err;
    }

    const texto = Array.isArray(dados.content)
      ? dados.content
          .filter(bloco => bloco.type === 'text')
          .map(bloco => bloco.text || '')
          .join('')
          .trim()
      : '';

    const usage = dados.usage || {};
    const entrada = numeroOuNull(usage.input_tokens);
    const saida = numeroOuNull(usage.output_tokens);

    return {
      texto,
      provedor: info.id,
      modelo: dados.model || modeloFinal,
      uso: {
        tokensEntrada: entrada,
        tokensSaida: saida,
        tokensTotal:
          entrada !== null && saida !== null ? entrada + saida : null,
        custoUsd: null
      }
    };
  }

  // OLLAMA (SERVIDOR PRÓPRIO — SOMENTE TEXTO/ESTRUTURA, NÃO GERA VÍDEO)
  if (info.tipo === 'ollama') {
    const cfg = obterConfigOllama();
    if (!cfg.configurado) {
      const err = new Error(
        'Servidor Ollama não configurado. Defina OLLAMA_BASE_URL no servidor.'
      );
      err.status = 503;
      throw err;
    }

    const modeloOllama = sanitizarModelo(modelo, cfg.modeloPadrao);
    const messages = [];
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: instrucao });

    const headers = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) {
      headers.Authorization = `Bearer ${cfg.apiKey}`;
    }

    const corpo = {
      model: modeloOllama,
      messages,
      stream: false
    };

    if (formatoJson) {
      corpo.format = 'json';
    }

    const resposta = await fetch(`${cfg.baseUrl}/api/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify(corpo)
    });

    const dados = await lerJsonResposta(resposta);

    if (!resposta.ok) {
      const err = new Error(
        dados.error ||
        dados.message ||
        'O servidor Ollama não conseguiu processar a solicitação.'
      );
      err.status = 502;
      err.detalhes = dados;
      throw err;
    }

    const texto = dados.message?.content?.trim() || '';
    const entrada = numeroOuNull(dados.prompt_eval_count);
    const saida = numeroOuNull(dados.eval_count);

    return {
      texto,
      provedor: info.id,
      modelo: dados.model || modeloOllama,
      uso: {
        tokensEntrada: entrada,
        tokensSaida: saida,
        tokensTotal: entrada !== null && saida !== null ? entrada + saida : null,
        custoUsd: 0
      }
    };
  }

  // OPENROUTER E COMPATÍVEIS COM OPENAI
  const messages = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: instrucao });

  const corpo = {
    model: modeloFinal,
    messages
  };

  if (formatoJson && (info.tipo === 'openrouter' || info.id === 'openai' || info.id === 'mistral' || info.id === 'deepseek' || info.id === 'groq')) {
    corpo.response_format = { type: 'json_object' };
  }

  const resposta = await fetch(`${info.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(corpo)
  });

  const dados = await lerJsonResposta(resposta);

  if (!resposta.ok) {
    const err = new Error(
      dados.error?.message ||
      dados.message ||
      `O ${info.nome} não conseguiu processar a solicitação.`
    );
    err.status = 502;
    err.detalhes = dados;
    throw err;
  }

  const texto = dados.choices?.[0]?.message?.content?.trim() || '';
  const usage = dados.usage || {};

  return {
    texto,
    provedor: info.id,
    modelo: dados.model || modeloFinal,
    uso: {
      tokensEntrada: numeroOuNull(usage.prompt_tokens),
      tokensSaida: numeroOuNull(usage.completion_tokens),
      tokensTotal: numeroOuNull(usage.total_tokens),
      custoUsd: numeroOuNull(usage.cost)
    }
  };
}

export const PROVEDORES_GRATUITOS_ORDEM = ['gemini', 'groq', 'openrouter', 'ollama'];

const PROVEDORES_PAGO_EXPLICITO = new Set(['anthropic', 'openai', 'mistral', 'deepseek', 'xai']);

export function ehErroRecuperavelFallback(erro) {
  if (!erro) return false;
  const status = Number(erro.status || erro.detalhes?.error?.code || 0);
  if ([408, 429, 500, 502, 503, 504].includes(status)) return true;
  const msg = String(erro.message || '').toLowerCase();
  if (/429|rate.?limit|quota|exhausted|timeout|timed.?out|overload|502|503|504|bad gateway|unavailable|fetch failed|econnrefused/.test(msg)) {
    return true;
  }
  if (erro.name === 'AbortError' || erro.code === 'ETIMEDOUT' || erro.code === 'ECONNREFUSED') {
    return true;
  }
  return false;
}

function modeloGratuitoSeguro(provedorId, modeloSolicitado, permitirPagos) {
  if (provedorId !== 'openrouter') return modeloSolicitado || undefined;
  const m = String(modeloSolicitado || '').trim();
  if (permitirPagos && m) return m;
  if (m && (m === 'openrouter/free' || m.endsWith(':free'))) return m;
  return 'openrouter/free';
}

/**
 * Executa geração de texto com rotação automática entre provedores gratuitos/BYOK:
 * Gemini → Groq → OpenRouter (:free) → Ollama → fallback local opcional.
 * Nunca aciona provedores pagos (nem modelos pagos do OpenRouter) sem permitirPagos=true.
 */
export async function executarTextoComFallback({
  provedorPreferido = 'gemini',
  chavesPorProvedor = {},
  modelosPorProvedor = {},
  permitirPagos = false,
  instrucao,
  systemPrompt = '',
  formatoJson = false,
  executor = executarTextoComProvedor,
  fallbackLocal = null
} = {}) {
  const ordemBruta = [
    provedorPreferido,
    ...PROVEDORES_GRATUITOS_ORDEM
  ].filter(Boolean);

  const candidatos = [];
  for (const id of ordemBruta) {
    if (candidatos.includes(id)) continue;
    if (!PROVEDORES_MAP[id]) continue;
    if (PROVEDORES_PAGO_EXPLICITO.has(id) && !permitirPagos) continue;
    const temChave = Boolean(chavesPorProvedor?.[id]);
    const ehOllama = id === 'ollama';
    if (!temChave && !ehOllama) continue;
    candidatos.push(id);
  }

  const tentativas = [];
  for (let i = 0; i < candidatos.length; i += 1) {
    const id = candidatos[i];
    const apiKey = chavesPorProvedor?.[id] || '';
    const modelo = modeloGratuitoSeguro(id, modelosPorProvedor?.[id], permitirPagos);

    try {
      const resultado = await executor({
        provedor: id,
        apiKey,
        modelo,
        instrucao,
        systemPrompt,
        formatoJson
      });
      return {
        ...resultado,
        provedor: resultado.provedor || id,
        fallbackUsado: i > 0 || id !== provedorPreferido,
        tentativas
      };
    } catch (erro) {
      tentativas.push({
        provedor: id,
        modelo: modelo || null,
        status: Number(erro?.status || 0) || null,
        erro: String(erro?.message || erro)
      });
      if (!ehErroRecuperavelFallback(erro)) {
        break;
      }
    }
  }

  if (typeof fallbackLocal === 'function') {
    const local = await fallbackLocal({ instrucao, systemPrompt, formatoJson, tentativas });
    return {
      ...local,
      provedor: local?.provedor || 'local',
      fallbackUsado: true,
      tentativas
    };
  }

  const resumo = tentativas.map(t => `${t.provedor}: ${t.erro}`).join(' | ') || 'nenhum provedor gratuito configurado';
  const erroFinal = new Error(`Todos os provedores de IA falharam (${resumo}).`);
  erroFinal.status = 502;
  erroFinal.tentativas = tentativas;
  throw erroFinal;
}
