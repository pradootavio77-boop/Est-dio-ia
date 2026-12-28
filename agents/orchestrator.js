// Orquestrador real da equipe dos 12 agentes do Estúdio IA (coordenado pelo Atlas).
// - Seleciona apenas os agentes necessários
// - Executa ondas independentes em paralelo
// - Respeita dependências, timeouts, tentativas (retry) e limite de chamadas de IA
// - Mantém histórico real de execução, erros e consumo de tokens/custo

import crypto from 'node:crypto';
import {
  AGENTES_MAP,
  listarAgentesPublico,
  selecionarAgentesNecessarios,
  montarOndasExecucao
} from './registry.js';
import { gerarLegendasDasCenas } from './subtitles.js';

const ACOES_PERMITIDAS = [
  'parado',
  'conversar',
  'reagir',
  'apontar',
  'andar',
  'correr',
  'comemorar'
];

const TRANSICOES_PERMITIDAS = ['fade', 'corte', 'zoom'];
const MOVIMENTOS_CAMERA = ['zoom_in', 'zoom_out', 'pan_esquerda', 'pan_direita', 'estatico'];

const PALETAS_POR_GENERO = {
  Aventura: ['#172554', '#1e3a8a', '#164e63', '#0f766e', '#14532d'],
  Fantasia: ['#312e81', '#4c1d95', '#581c87', '#1e1b4b', '#0f766e'],
  'Comédia': ['#1d4ed8', '#0369a1', '#0f766e', '#854d0e', '#15803d'],
  Drama: ['#1e293b', '#334155', '#172554', '#3f3f46', '#0f172a'],
  'Ficção científica': ['#082f49', '#164e63', '#1e1b4b', '#0f172a', '#312e81'],
  Terror: ['#18181b', '#450a0a', '#1c1917', '#09090b', '#3b0764'],
  Infantil: ['#1d4ed8', '#0284c7', '#0d9488', '#6d28d9', '#15803d'],
  'Ação': ['#7f1d1d', '#9a3412', '#1e293b', '#172554', '#3f3f46'],
  Documentário: ['#0f172a', '#1e293b', '#164e63', '#334155', '#1f2937'],
  Publicidade: ['#1e1b4b', '#312e81', '#0369a1', '#0f766e', '#14532d'],
  Educativo: ['#1e3a8a', '#0e7490', '#0f766e', '#3730a3', '#166534']
};

const TRILHAS_POR_GENERO = {
  Aventura: 'Épica e inspiradora (cordas + percussão leve)',
  Fantasia: 'Mágica e atmosférica (harpa + sintetizador suave)',
  'Comédia': 'Alegre e saltitante (pizzicato + percussão divertida)',
  Drama: 'Emotiva e minimalista (piano + cordas sutis)',
  'Ficção científica': 'Futurista e eletrônica (ambient synth)',
  Terror: 'Tensa e sombria (drones graves + suspense)',
  Infantil: 'Lúdica e acolhedora (xilofone + violão leve)',
  'Ação': 'Energética e ritmada (batida intensa + graves)',
  Documentário: 'Informativa e neutra (ambient corporativo suave)',
  Publicidade: 'Moderna e confiante (pop instrumental curto)',
  Educativo: 'Leve e focada (lo-fi/acústico calmo)'
};

function dividirTextoParaTTS(texto, limite = 900) {
  const palavras = String(texto || '').trim().split(/\s+/).filter(Boolean);
  const partes = [];
  let atual = '';

  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (tentativa.length > limite && atual) {
      partes.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }
  if (atual) partes.push(atual);
  return partes;
}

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
    throw new Error('A IA não retornou um JSON válido para esta etapa.');
  }
}

function estimarDuracaoFala(texto) {
  const palavras = String(texto || '').trim().split(/\s+/).filter(Boolean).length;
  // Média confortável em português: ~2,4 palavras por segundo + 1s de respiro
  return Math.max(5, Math.ceil(palavras / 2.4 + 1));
}

function sanitizarCenas(cenas = [], genero = 'Aventura') {
  const paleta = PALETAS_POR_GENERO[genero] || PALETAS_POR_GENERO.Aventura;

  return cenas.map((cena, i) => ({
    id: String(cena.id || `atlas-scene-${Date.now()}-${i}`),
    name: String(cena.name || cena.nome || `Cena ${i + 1}`),
    description: String(cena.description || cena.descricao || '').trim(),
    dialogue: String(cena.dialogue || cena.dialogo || '').trim(),
    action: ACOES_PERMITIDAS.includes(cena.action) ? cena.action : 'parado',
    background: /^#[0-9a-fA-F]{6}$/.test(cena.background || '')
      ? cena.background
      : paleta[i % paleta.length],
    transicao: TRANSICOES_PERMITIDAS.includes(cena.transicao) ? cena.transicao : 'fade',
    camera: MOVIMENTOS_CAMERA.includes(cena.camera)
      ? cena.camera
      : MOVIMENTOS_CAMERA[i % MOVIMENTOS_CAMERA.length],
    imageData: typeof cena.imageData === 'string' ? cena.imageData : '',
    imageSource: typeof cena.imageSource === 'string' ? cena.imageSource : '',
    notaAudio: String(cena.notaAudio || '').trim(),
    legendaCustom: String(cena.legendaCustom || '').trim(),
    durationInSeconds: Math.min(
      300,
      Math.max(1, Number(cena.durationInSeconds) || 5)
    )
  }));
}

function dividirRoteiroLocal(roteiro, quantidadeCenas = 5, genero = 'Aventura') {
  const paleta = PALETAS_POR_GENERO[genero] || PALETAS_POR_GENERO.Aventura;
  const paragrafos = String(roteiro || '')
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean);

  const base = paragrafos.length
    ? paragrafos
    : String(roteiro || '')
        .split(/(?<=[.!?])\s+/)
        .map(p => p.trim())
        .filter(Boolean);

  const total = Math.min(20, Math.max(1, Number(quantidadeCenas) || base.length || 5));
  const cenas = [];

  if (!base.length) {
    return [];
  }

  for (let i = 0; i < total; i++) {
    const inicio = Math.floor((i * base.length) / total);
    const fim = Math.max(inicio + 1, Math.floor(((i + 1) * base.length) / total));
    const trecho = base.slice(inicio, fim).join(' ');

    const linhas = trecho.split('\n').map(l => l.trim()).filter(Boolean);
    const linhaDialogo = linhas.find(l => /^[^:]{1,35}:\s+.+/.test(l)) || '';
    const descricao = linhas.filter(l => l !== linhaDialogo).join(' ') || trecho;
    const textoLower = `${descricao} ${linhaDialogo}`.toLowerCase();

    let action = 'parado';
    if (/correr|correndo|foge|fugindo/.test(textoLower)) action = 'correr';
    else if (/andar|andando|caminha/.test(textoLower)) action = 'andar';
    else if (/comemor|vitória|venceu|feliz|alegria/.test(textoLower)) action = 'comemorar';
    else if (/aponta|mostra|olha/.test(textoLower)) action = 'apontar';
    else if (/surpres|susto|reage|choque/.test(textoLower)) action = 'reagir';
    else if (linhaDialogo) action = 'conversar';

    cenas.push({
      id: `local-scene-${Date.now()}-${i}`,
      name: `Cena ${i + 1}`,
      description: descricao,
      dialogue: linhaDialogo,
      action,
      background: paleta[i % paleta.length],
      durationInSeconds: estimarDuracaoFala(`${descricao} ${linhaDialogo}`)
    });
  }

  return sanitizarCenas(cenas, genero);
}

async function executarComTimeoutERetry(fn, { timeoutMs = 90000, maxRetries = 2 } = {}) {
  let ultimaFalha = null;

  for (let tentativa = 1; tentativa <= maxRetries + 1; tentativa++) {
    let timerId = null;
    try {
      const timeout = new Promise((_, reject) => {
        timerId = setTimeout(
          () => reject(new Error(`Tempo limite excedido (${Math.round(timeoutMs / 1000)}s).`)),
          timeoutMs
        );
      });
      const resultado = await Promise.race([
        fn(tentativa),
        timeout
      ]);
      return { resultado, tentativas: tentativa };
    } catch (erro) {
      ultimaFalha = erro;
      const erroNaoRecuperavel =
        erro?.status === 400 ||
        erro?.status === 401 ||
        erro?.status === 403 ||
        /limite de chamadas|JSON inválido/i.test(erro?.message || '');

      if (tentativa > maxRetries || erroNaoRecuperavel) {
        const errFinal = new Error(erro?.message || 'Falha na execução do agente.');
        errFinal.tentativas = tentativa;
        throw errFinal;
      }

      await new Promise(resolve => setTimeout(resolve, 400 * tentativa));
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  throw ultimaFalha;
}

export function planejarExecucaoAtlas(entrada = {}) {
  const temRoteiro = Boolean(String(entrada.roteiro || entrada.ideia || '').trim());
  const temCenasProntas = Array.isArray(entrada.scenes) && entrada.scenes.length > 0;
  const temPersonagens = Array.isArray(entrada.personagens) && entrada.personagens.length > 0;

  const selecao = selecionarAgentesNecessarios({
    temRoteiro,
    temCenasProntas,
    temPersonagens,
    incluirAudio: entrada.incluirAudio !== false,
    incluirLegendas: entrada.incluirLegendas !== false,
    incluirDirecaoVisual: entrada.incluirDirecaoVisual !== false,
    incluirRevisao: entrada.incluirRevisao !== false,
    agentesSolicitados: entrada.agentesSolicitados || null
  });

  const ondas = montarOndasExecucao(selecao.selecionados);

  return {
    agentesSelecionados: selecao.selecionados,
    agentesIgnorados: selecao.ignorados,
    ondasParalelas: ondas,
    totalAgentesCatalogo: listarAgentesPublico().length,
    totalAgentesAtivosNoPlano: selecao.selecionados.length,
    resumoOndas: ondas.map((onda, idx) => ({
      onda: idx + 1,
      paralelo: onda.length > 1,
      agentes: onda.map(id => ({
        id,
        nome: AGENTES_MAP[id]?.nome || id,
        papel: AGENTES_MAP[id]?.papel || ''
      }))
    }))
  };
}

// Histórico em memória como fallback quando Supabase/agent_runs não estiver configurado
const historicoMemoria = [];
const MAX_HISTORICO_MEMORIA = 50;

export function listarHistoricoMemoria(userId) {
  return historicoMemoria
    .filter(item => !userId || item.user_id === userId)
    .slice(0, 20);
}

/**
 * Executa o pipeline real dos 12 agentes coordenado pelo Atlas.
 */
export async function executarPipelineAgentes({
  userId = null,
  entrada = {},
  chamarIA = null, // async ({ systemPrompt, instrucao, formatoJson, agenteId }) => { texto, provedor, modelo, uso }
  limites = {},
  persistirExecucao = null
}) {
  const runId = crypto.randomUUID();
  const inicioGeral = Date.now();
  const maxChamadasIA = Math.max(0, Number(limites.maxChamadasIA ?? process.env.MAX_AGENT_AI_CALLS ?? 8));
  const timeoutMs = Math.max(1000, Number(limites.timeoutMs ?? process.env.AGENT_TIMEOUT_MS ?? 90000));
  const maxRetries = Math.max(0, Math.min(3, Number(limites.maxRetries ?? process.env.AGENT_MAX_RETRIES ?? 2)));
  const usarIA = Boolean(chamarIA && entrada.usarIA !== false);

  const plano = planejarExecucaoAtlas(entrada);
  const genero = String(entrada.genero || 'Aventura');
  const estiloVisual = String(entrada.estiloVisual || '2D animado');
  const quantidadeCenas = Math.min(20, Math.max(1, Number(entrada.quantidadeCenas) || 5));
  const personagens = Array.isArray(entrada.personagens) ? entrada.personagens : [];

  const contexto = {
    title: String(entrada.title || 'Meu vídeo'),
    genero,
    estiloVisual,
    roteiroOriginal: String(entrada.roteiro || entrada.ideia || '').trim(),
    personagens: personagens.map(p => ({
      id: p.id || '',
      name: p.name || 'Personagem',
      description: p.description || '',
      style: p.style || '',
      hair: p.hair || '',
      outfit: p.outfit || '',
      expression: p.expression || '',
      temImagemReal: Boolean(p.image)
    })),
    scenes: Array.isArray(entrada.scenes) ? sanitizarCenas(entrada.scenes, genero) : [],
    sceneDurations: Array.isArray(entrada.sceneDurations) ? [...entrada.sceneDurations] : [],
    outputs: {}
  };

  const etapas = [];
  const erros = [];
  const metricas = {
    chamadasIA: 0,
    maxChamadasIA,
    tokensEntrada: 0,
    tokensSaida: 0,
    tokensTotal: 0,
    custoUsd: 0,
    custoUsdInformado: false,
    tempoTotalMs: 0,
    provedorUtilizado: null,
    modeloUtilizado: null
  };

  async function invocarIA(agenteId, systemPrompt, instrucao) {
    if (!usarIA) {
      return null;
    }

    if (metricas.chamadasIA >= maxChamadasIA) {
      throw new Error(`Limite de chamadas de IA atingido (${maxChamadasIA}).`);
    }

    metricas.chamadasIA += 1;
    const resposta = await chamarIA({
      agenteId,
      systemPrompt,
      instrucao,
      formatoJson: true
    });

    if (resposta?.provedor) metricas.provedorUtilizado = resposta.provedor;
    if (resposta?.modelo) metricas.modeloUtilizado = resposta.modelo;
    if (resposta?.uso) {
      metricas.tokensEntrada += Number(resposta.uso.tokensEntrada || 0);
      metricas.tokensSaida += Number(resposta.uso.tokensSaida || 0);
      metricas.tokensTotal += Number(resposta.uso.tokensTotal || 0);
      if (resposta.uso.custoUsd !== null && resposta.uso.custoUsd !== undefined) {
        metricas.custoUsd += Number(resposta.uso.custoUsd);
        metricas.custoUsdInformado = true;
      }
    }

    return resposta;
  }

  const handlers = {
    async atlas() {
      contexto.outputs.atlas = plano;
      return {
        modo: 'local',
        resumo: `Plano criado com ${plano.agentesSelecionados.length} agente(s) em ${plano.ondasParalelas.length} onda(s). ${plano.agentesIgnorados.length} ignorado(s) por não serem necessários.`
      };
    },

    async script() {
      if (contexto.scenes.length && !entrada.reorganizarRoteiro) {
        contexto.outputs.script = {
          origem: 'cenas_existentes',
          title: contexto.title,
          genero: contexto.genero,
          totalCenas: contexto.scenes.length,
          scenes: contexto.scenes
        };
        return {
          modo: 'local',
          resumo: `Reutilizadas ${contexto.scenes.length} cena(s) já existentes no projeto.`
        };
      }

      if (usarIA && contexto.roteiroOriginal) {
        const instrucao = `
Organize o roteiro abaixo em exatamente ${quantidadeCenas} cenas cinematográficas preservando a história.
GÊNERO: ${genero}
ESTILO VISUAL: ${estiloVisual}
PERSONAGENS: ${JSON.stringify(contexto.personagens)}
ROTEIRO:
${contexto.roteiroOriginal}

Responda SOMENTE JSON válido:
{
  "title": "Título curto",
  "scenes": [
    {
      "name": "Nome da cena",
      "description": "Descrição visual clara",
      "dialogue": "Personagem: fala (ou vazio)",
      "action": "parado|conversar|reagir|apontar|andar|correr|comemorar",
      "background": "#172554",
      "durationInSeconds": 5
    }
  ]
}`;
        const resposta = await invocarIA('script', AGENTES_MAP.script.systemPrompt, instrucao);
        const json = extrairJsonSeguro(resposta.texto);

        if (!Array.isArray(json.scenes) || !json.scenes.length) {
          throw new Error('O agente Script não retornou cenas válidas.');
        }

        contexto.title = String(json.title || contexto.title);
        contexto.scenes = sanitizarCenas(json.scenes, genero);
        contexto.sceneDurations = contexto.scenes.map(c => c.durationInSeconds);
        contexto.outputs.script = {
          origem: `ia:${resposta.provedor}`,
          modelo: resposta.modelo,
          title: contexto.title,
          genero: contexto.genero,
          totalCenas: contexto.scenes.length,
          scenes: contexto.scenes
        };

        return {
          modo: 'ia',
          resumo: `IA (${resposta.provedor}) estruturou ${contexto.scenes.length} cena(s).`
        };
      }

      const cenasLocais = dividirRoteiroLocal(contexto.roteiroOriginal, quantidadeCenas, genero);
      if (cenasLocais.length) {
        contexto.scenes = cenasLocais;
        contexto.sceneDurations = cenasLocais.map(c => c.durationInSeconds);
      }

      contexto.outputs.script = {
        origem: 'estruturador_local',
        title: contexto.title,
        genero: contexto.genero,
        totalCenas: contexto.scenes.length,
        scenes: contexto.scenes
      };

      return {
        modo: 'local',
        resumo: cenasLocais.length
          ? `Estruturador local dividiu o roteiro em ${cenasLocais.length} cena(s) (sem gastar IA).`
          : 'Nenhum roteiro novo informado; mantendo cenas atuais.'
      };
    },

    async avatar() {
      const fichasBase = contexto.personagens.map(p => ({
        nome: p.name,
        estilo: p.style || estiloVisual,
        tracosFixos: [p.description, p.hair ? `Cabelo ${p.hair}` : '', p.outfit ? `Roupa ${p.outfit}` : '']
          .filter(Boolean)
          .join(' • '),
        temImagemReal: p.temImagemReal
      }));

      const elencoPorCena = contexto.scenes.map((cena, i) => {
        const texto = `${cena.name} ${cena.description} ${cena.dialogue}`.toLowerCase();
        const presentes = contexto.personagens
          .filter(p => p.name && texto.includes(p.name.toLowerCase()))
          .map(p => p.name);

        return {
          cena: i + 1,
          personagensPresentes: presentes.length ? presentes : contexto.personagens.map(p => p.name)
        };
      });

      if (usarIA && fichasBase.length) {
        const instrucao = `
Refine as fichas de consistência visual dos personagens abaixo para o estilo "${estiloVisual}" e gênero "${genero}".
Mantenha exatamente os nomes informados.
Personagens:
${JSON.stringify(fichasBase.map(f => ({ nome: f.nome, estilo: f.estilo, tracosFixos: f.tracosFixos })))}

Responda SOMENTE JSON válido:
{
  "fichas": [
    { "nome": "Nome exato do personagem", "tracosFixos": "Traços visuais fixos em até 220 caracteres", "expressaoPadrao": "Expressão padrão curta" }
  ]
}`;
        const resposta = await invocarIA('avatar', AGENTES_MAP.avatar.systemPrompt, instrucao);
        const json = extrairJsonSeguro(resposta.texto);

        if (!Array.isArray(json.fichas) || !json.fichas.length) {
          throw new Error('O agente Avatar não retornou fichas válidas.');
        }

        const porNome = new Map();
        for (const item of json.fichas) {
          if (item && typeof item.nome === 'string' && item.nome.trim()) {
            porNome.set(item.nome.trim().toLowerCase(), item);
          }
        }

        let atualizadas = 0;
        const fichasComIA = fichasBase.map(ficha => {
          const item = porNome.get(ficha.nome.trim().toLowerCase());
          if (!item) return ficha;
          atualizadas += 1;
          const tracosIA = typeof item.tracosFixos === 'string' ? item.tracosFixos.trim().slice(0, 400) : '';
          const expressao = typeof item.expressaoPadrao === 'string' ? item.expressaoPadrao.trim().slice(0, 160) : '';
          return {
            ...ficha,
            tracosFixos: tracosIA || ficha.tracosFixos,
            ...(expressao ? { expressaoPadrao: expressao } : {})
          };
        });

        if (!atualizadas) {
          throw new Error('O agente Avatar não retornou fichas para os personagens do projeto.');
        }

        contexto.outputs.avatar = {
          fichasConsistencia: fichasComIA,
          elencoPorCena,
          origem: `ia:${resposta.provedor}`
        };
        return {
          modo: 'ia',
          resumo: `IA (${resposta.provedor}) refinou ${atualizadas} ficha(s) de consistência em ${elencoPorCena.length} cena(s).`
        };
      }

      contexto.outputs.avatar = { fichasConsistencia: fichasBase, elencoPorCena, origem: 'local' };
      return {
        modo: 'local',
        resumo: `${fichasBase.length} ficha(s) de consistência mapeada(s) em ${elencoPorCena.length} cena(s).`
      };
    },

    async mundo() {
      const paleta = PALETAS_POR_GENERO[genero] || PALETAS_POR_GENERO.Aventura;
      const cenariosLocais = contexto.scenes.map((cena, i) => ({
        cena: i + 1,
        nome: cena.name,
        corFundo: cena.background || paleta[i % paleta.length],
        ambienteSugerido: cena.description
          ? cena.description.slice(0, 140)
          : `Cenário ${genero.toLowerCase()} da cena ${i + 1}`
      }));

      if (usarIA && cenariosLocais.length) {
        const instrucao = `
Defina cenários coerentes para as cenas abaixo (gênero ${genero}, estilo visual ${estiloVisual}).
Personagens: ${JSON.stringify(contexto.personagens.map(p => p.name))}
Cenas:
${JSON.stringify(cenariosLocais.map((c, i) => ({ cena: i + 1, nome: c.nome, descricao: c.ambienteSugerido })))}

Responda SOMENTE JSON válido:
{
  "cenarios": [
    { "cena": 1, "nome": "Nome curto do ambiente", "corFundo": "#172554", "ambienteSugerido": "Descrição objetiva do ambiente em até 180 caracteres" }
  ]
}`;
        const resposta = await invocarIA('mundo', AGENTES_MAP.mundo.systemPrompt, instrucao);
        const json = extrairJsonSeguro(resposta.texto);

        if (!Array.isArray(json.cenarios) || !json.cenarios.length) {
          throw new Error('O agente Mundo não retornou cenários válidos.');
        }

        const porCena = new Map();
        json.cenarios.forEach((item, idx) => {
          if (!item || typeof item !== 'object') return;
          const numero = Number(item.cena);
          const chave = Number.isInteger(numero) && numero >= 1 ? numero : idx + 1;
          if (!porCena.has(chave)) porCena.set(chave, item);
        });

        let atualizados = 0;
        const cenariosPorCena = cenariosLocais.map((local, i) => {
          const item = porCena.get(i + 1);
          if (!item) return local;
          atualizados += 1;
          const nome = typeof item.nome === 'string' && item.nome.trim()
            ? item.nome.trim().slice(0, 120)
            : local.nome;
          const corFundo = typeof item.corFundo === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.corFundo)
            ? item.corFundo.toLowerCase()
            : local.corFundo;
          const ambienteSugerido = typeof item.ambienteSugerido === 'string' && item.ambienteSugerido.trim()
            ? item.ambienteSugerido.trim().slice(0, 280)
            : local.ambienteSugerido;
          return { cena: i + 1, nome, corFundo, ambienteSugerido };
        });

        if (!atualizados) {
          throw new Error('O agente Mundo não retornou cenários correspondentes às cenas.');
        }

        contexto.outputs.mundo = {
          cenariosPorCena,
          paletaAmbientes: paleta,
          origem: `ia:${resposta.provedor}`
        };
        return {
          modo: 'ia',
          resumo: `IA (${resposta.provedor}) definiu ${atualizados} de ${cenariosLocais.length} ambiente(s) com paleta ${genero}.`
        };
      }

      contexto.outputs.mundo = {
        cenariosPorCena: cenariosLocais,
        paletaAmbientes: paleta,
        origem: 'local'
      };
      return {
        modo: 'local',
        resumo: `${cenariosLocais.length} ambiente(s) coerente(s) com paleta ${genero}.`
      };
    },

    async cinema() {
      const storyboardLocal = contexto.scenes.map((cena, i) => {
        const ehInicio = i === 0;
        const ehFim = i === contexto.scenes.length - 1;
        const temFala = Boolean(cena.dialogue);

        return {
          cena: i + 1,
          plano: ehInicio ? 'Plano geral (abertura)' : temFala ? 'Plano médio / Close-up' : 'Plano aberto',
          camera: ehInicio ? 'zoom_in' : ehFim ? 'zoom_out' : i % 2 === 0 ? 'pan_direita' : 'pan_esquerda',
          transicao: ehInicio ? 'fade' : cena.action === 'correr' ? 'corte' : 'fade',
          foco: ehInicio
            ? 'Apresentação do ambiente e personagens'
            : ehFim
              ? 'Encerramento e conclusão visual'
              : temFala
                ? 'Expressão e diálogo'
                : 'Ação e continuidade'
        };
      });

      if (usarIA && contexto.scenes.length) {
        const instrucao = `
Crie um storyboard conciso para estas cenas (gênero ${genero}, estilo visual ${estiloVisual}):
${JSON.stringify(contexto.scenes.map((c, i) => ({ cena: i + 1, name: c.name, description: c.description, dialogue: c.dialogue })))}

Responda SOMENTE JSON válido:
{
  "storyboard": [
    {
      "cena": 1,
      "plano": "Plano geral | Plano médio | Close-up",
      "camera": "zoom_in | zoom_out | pan_esquerda | pan_direita | estatico",
      "transicao": "fade | corte | zoom",
      "foco": "Resumo do foco dramático"
    }
  ]
}`;
        const resposta = await invocarIA('cinema', AGENTES_MAP.cinema.systemPrompt, instrucao);
        const json = extrairJsonSeguro(resposta.texto);

        if (!Array.isArray(json.storyboard) || !json.storyboard.length) {
          throw new Error('O agente Cinema não retornou um storyboard válido.');
        }

        const storyboard = storyboardLocal.map((local, i) => {
          const item = json.storyboard[i];
          if (!item || typeof item !== 'object') return local;
          return {
            cena: i + 1,
            plano: typeof item.plano === 'string' && item.plano.trim()
              ? item.plano.trim().slice(0, 120)
              : local.plano,
            camera: MOVIMENTOS_CAMERA.includes(item.camera) ? item.camera : local.camera,
            transicao: TRANSICOES_PERMITIDAS.includes(item.transicao) ? item.transicao : local.transicao,
            foco: typeof item.foco === 'string' && item.foco.trim()
              ? item.foco.trim().slice(0, 300)
              : local.foco
          };
        });

        contexto.outputs.cinema = { storyboard, origem: `ia:${resposta.provedor}` };
        return {
          modo: 'ia',
          resumo: `Storyboard criado pela IA (${storyboard.length} plano(s)).`
        };
      }

      contexto.outputs.cinema = { storyboard: storyboardLocal, origem: 'local' };
      return {
        modo: 'local',
        resumo: `Storyboard local gerado com ${storyboardLocal.length} plano(s).`
      };
    },

    async vision() {
      const personagensTexto = contexto.personagens
        .map(p => `${p.name} (${[p.hair, p.outfit, p.style].filter(Boolean).join(', ') || 'personagem principal'})`)
        .join('; ');

      const promptsLocais = contexto.scenes.map((cena, i) => {
        const plano = contexto.outputs.cinema?.storyboard?.[i]?.plano || 'Plano médio';

        return {
          cena: i + 1,
          prompt: [
            `Estilo: ${estiloVisual}`,
            `Gênero: ${genero}`,
            `Enquadramento: ${plano}`,
            `Cena: ${cena.description || cena.name}`,
            personagensTexto ? `Personagens consistentes: ${personagensTexto}` : '',
            'Iluminação cinematográfica, composição 16:9, sem texto ou marcas d’água.'
          ]
            .filter(Boolean)
            .join('. ')
        };
      });

      const guiaVisualLocal = {
        estiloVisual,
        genero,
        proporcao: '16:9 (1920x1080)',
        iluminacao: genero === 'Terror' ? 'Baixa chave / contraste alto' : 'Cinematográfica equilibrada'
      };

      if (usarIA && promptsLocais.length) {
        const instrucao = `
Crie um guia de fotografia e prompts de imagem para as cenas abaixo.
Estilo visual: ${estiloVisual}
Gênero: ${genero}
Personagens: ${personagensTexto || 'nenhum informado'}
Cenas:
${JSON.stringify(promptsLocais.map((p, i) => ({ cena: i + 1, cenaTexto: contexto.scenes[i]?.description || contexto.scenes[i]?.name, promptBase: p.prompt })))}

Responda SOMENTE JSON válido:
{
  "guiaVisual": { "iluminacao": "Resumo curto", "paleta": "Paleta de cores", "enquadramento": "Estratégia de enquadramento" },
  "promptsImagemPorCena": [
    { "cena": 1, "prompt": "Prompt visual completo em até 500 caracteres" }
  ]
}`;
        const resposta = await invocarIA('vision', AGENTES_MAP.vision.systemPrompt, instrucao);
        const json = extrairJsonSeguro(resposta.texto);

        if (!Array.isArray(json.promptsImagemPorCena) || !json.promptsImagemPorCena.length) {
          throw new Error('O agente Vision não retornou prompts de imagem válidos.');
        }

        const porCena = new Map();
        json.promptsImagemPorCena.forEach((item, idx) => {
          if (!item || typeof item !== 'object') return;
          const numero = Number(item.cena);
          const chave = Number.isInteger(numero) && numero >= 1 ? numero : idx + 1;
          if (!porCena.has(chave)) porCena.set(chave, item);
        });

        let atualizados = 0;
        const promptsImagemPorCena = promptsLocais.map((local, i) => {
          const item = porCena.get(i + 1);
          if (!item) return local;
          const promptIA = typeof item.prompt === 'string' ? item.prompt.trim().slice(0, 800) : '';
          if (!promptIA) return local;
          atualizados += 1;
          return { cena: i + 1, prompt: promptIA };
        });

        if (!atualizados) {
          throw new Error('O agente Vision não retornou prompts correspondentes às cenas.');
        }

        const guiaIA = json.guiaVisual && typeof json.guiaVisual === 'object' ? json.guiaVisual : {};
        const textoOu = (valor, padrao) =>
          typeof valor === 'string' && valor.trim() ? valor.trim().slice(0, 240) : padrao;
        const guiaVisual = {
          ...guiaVisualLocal,
          iluminacao: textoOu(guiaIA.iluminacao, guiaVisualLocal.iluminacao),
          ...(typeof guiaIA.paleta === 'string' && guiaIA.paleta.trim()
            ? { paleta: guiaIA.paleta.trim().slice(0, 240) }
            : {}),
          ...(typeof guiaIA.enquadramento === 'string' && guiaIA.enquadramento.trim()
            ? { enquadramento: guiaIA.enquadramento.trim().slice(0, 240) }
            : {})
        };

        contexto.outputs.vision = {
          guiaVisual,
          promptsImagemPorCena,
          origem: `ia:${resposta.provedor}`
        };

        return {
          modo: 'ia',
          resumo: `IA (${resposta.provedor}) gerou ${atualizados} prompt(s) de imagem e guia visual para ${estiloVisual}.`
        };
      }

      contexto.outputs.vision = {
        guiaVisual: guiaVisualLocal,
        promptsImagemPorCena: promptsLocais,
        origem: 'local'
      };

      return {
        modo: 'local',
        resumo: `${promptsLocais.length} prompt(s) de fotografia/enquadramento pronto(s).`
      };
    },

    async voice() {
      const trechosTTS = [];
      const duracoes = [];
      const vozPadrao = entrada.voz || 'pt-BR-FranciscaNeural';

      contexto.scenes.forEach((cena, i) => {
        const falaLimpa = String(cena.dialogue || '').replace(/^[^:\n]{1,40}:\s*/, '').trim();
        const textoNarracao = [cena.description, falaLimpa].filter(Boolean).join('. ').trim();
        const partes = dividirTextoParaTTS(textoNarracao, 900);
        const duracaoEst = contexto.sceneDurations[i]
          ? Math.max(1, Number(contexto.sceneDurations[i]))
          : estimarDuracaoFala(textoNarracao);

        duracoes.push(duracaoEst);
        partes.forEach((parte, pIdx) => {
          trechosTTS.push({
            cena: i + 1,
            parte: pIdx + 1,
            voz: vozPadrao,
            caracteres: parte.length,
            texto: parte
          });
        });
      });

      const duracaoTotalEstimada = duracoes.reduce((acc, d) => acc + d, 0);
      contexto.sceneDurations = duracoes;
      contexto.outputs.voice = {
        planoVoz: {
          vozPadrao,
          totalTrechos: trechosTTS.length,
          duracaoEstimadaSegundos: duracaoTotalEstimada,
          duracoesPorCena: duracoes
        },
        vozPadrao,
        totalTrechos: trechosTTS.length,
        duracaoEstimadaSegundos: duracaoTotalEstimada,
        duracoesPorCena: duracoes,
        trechosTTS
      };

      return {
        modo: 'local',
        resumo: `${trechosTTS.length} trecho(s) prontos para EdgeTTS (${duracaoTotalEstimada}s estimados).`
      };
    },

    async sonic() {
      const cuesSFX = contexto.scenes.map((cena, i) => {
        let sfx = 'Ambiente sutil';
        if (cena.action === 'correr') sfx = 'Passos rápidos / vento';
        else if (cena.action === 'comemorar') sfx = 'Aplausos / acorde positivo';
        else if (cena.action === 'reagir') sfx = 'Impacto suave / stinger';
        else if (cena.action === 'andar') sfx = 'Passos leves';
        return {
          cena: i + 1,
          efeitoSugerido: sfx,
          volumeSugerido: 0.25
        };
      });

      contexto.outputs.sonic = {
        trilhaSugerida: TRILHAS_POR_GENERO[genero] || TRILHAS_POR_GENERO.Aventura,
        volumeMusicaSugerido: 0.18,
        cuesSFX,
        limitacaoAudioExterno:
          'Planejamento sonoro gerado localmente; geração automática de arquivos de música/SFX ainda não está integrada a um motor externo.'
      };

      return {
        modo: 'local',
        resumo: `Direção de trilha (${genero}) e ${cuesSFX.length} cue(s) de SFX planejados (sem síntese musical externa).`
      };
    },

    async motion() {
      const storyboard = contexto.outputs.cinema?.storyboard || [];
      const diretrizesMovimento = contexto.scenes.map((cena, i) => {
        const sb = storyboard[i] || {};
        return {
          cena: i + 1,
          acao: cena.action,
          camera: sb.camera || cena.camera || 'zoom_in',
          transicao: sb.transicao || cena.transicao || 'fade'
        };
      });

      contexto.outputs.motion = { diretrizesMovimento };
      return {
        modo: 'local',
        resumo: `${diretrizesMovimento.length} diretriz(es) de movimento e câmera definidas.`
      };
    },

    async legenda() {
      const legendas = gerarLegendasDasCenas(contexto.scenes, contexto.sceneDurations);
      contexto.outputs.legenda = legendas;
      return {
        modo: 'local',
        resumo: `${legendas.blocos.length} bloco(s) SRT/VTT sincronizado(s); ${legendas.alertasAcessibilidade.length} alerta(s) de leitura.`
      };
    },

    async editor() {
      const movimentos = contexto.outputs.motion?.diretrizesMovimento || [];
      const cuesSFX = contexto.outputs.sonic?.cuesSFX || [];
      const duracoes = contexto.sceneDurations.length === contexto.scenes.length
        ? contexto.sceneDurations
        : contexto.scenes.map(c => Math.max(1, Number(c.durationInSeconds) || 5));

      const cenasConsolidadas = contexto.scenes.map((cena, i) => {
        const mov = movimentos[i] || {};
        const sfx = cuesSFX[i] || {};
        return {
          ...cena,
          action: mov.acao || cena.action || 'parado',
          camera: mov.camera || cena.camera || 'zoom_in',
          transicao: mov.transicao || cena.transicao || 'fade',
          notaAudio: cena.notaAudio || sfx.efeitoSugerido || '',
          durationInSeconds: duracoes[i]
        };
      });

      const duracaoTotalSegundos = duracoes.reduce((a, b) => a + b, 0);
      contexto.scenes = cenasConsolidadas;
      contexto.sceneDurations = duracoes;

      contexto.outputs.editor = {
        title: contexto.title,
        scenes: cenasConsolidadas,
        sceneDurations: duracoes,
        duracaoTotalSegundos,
        prontoParaRender: cenasConsolidadas.length > 0 && duracaoTotalSegundos <= 1800,
        projetoMontado: {
          title: contexto.title,
          scenes: cenasConsolidadas,
          sceneDurations: duracoes,
          duracaoTotalSegundos,
          legendas: contexto.outputs.legenda || null
        }
      };

      return {
        modo: 'local',
        resumo: `Timeline consolidada: ${cenasConsolidadas.length} cena(s), ${duracaoTotalSegundos}s totais.`
      };
    },

    async guardiao() {
      const listaErros = [];
      const avisos = [];
      const recomendacoes = [];

      if (!contexto.scenes.length) {
        listaErros.push('O projeto não possui nenhuma cena.');
      }

      contexto.scenes.forEach((cena, i) => {
        const n = i + 1;
        if (!cena.description && !cena.dialogue) {
          listaErros.push(`Cena ${n} está sem descrição e sem diálogo.`);
        }
        if (!cena.imageData) {
          avisos.push(`Cena ${n} ainda não possui imagem própria (usará fundo gradiente).`);
        }
        const dur = Number(contexto.sceneDurations[i] ?? cena.durationInSeconds) || 0;
        if (dur < 1 || dur > 300) {
          listaErros.push(`Cena ${n} está com duração inválida (${dur}s).`);
        }
      });

      if (!contexto.personagens.length) {
        avisos.push('Nenhum personagem selecionado para o projeto.');
        recomendacoes.push('Selecione ou crie personagens para melhorar a consistência visual.');
      }

      const duracaoTotal = contexto.sceneDurations.reduce((a, b) => a + (Number(b) || 0), 0);
      if (duracaoTotal > 1800) {
        listaErros.push(`Duração total (${duracaoTotal}s) excede o limite técnico do renderizador (1800s).`);
      } else if (duracaoTotal > 180) {
        avisos.push(`Vídeo longo (${duracaoTotal}s): use a fila assíncrona de renderização e verifique memória do servidor.`);
      }

      const alertasLegenda = contexto.outputs.legenda?.alertasAcessibilidade || [];
      alertasLegenda.forEach(a => avisos.push(a.mensagem));

      if (!contexto.outputs.sonic?.limitacaoAudioExterno) {
        // noop
      } else {
        recomendacoes.push('Trilha musical e SFX são planejados, mas ainda não há síntese automática de música.');
      }

      if (usarIA) {
        recomendacoes.push(`Orçamento usado nesta execução: ${metricas.chamadasIA}/${maxChamadasIA} chamada(s) de IA.`);
      }

      const penalidade = listaErros.length * 25 + Math.min(40, avisos.length * 5);
      const pontuacao = Math.max(0, 100 - penalidade);

      contexto.outputs.guardiao = {
        pontuacao,
        aprovado: listaErros.length === 0,
        erros: listaErros,
        avisos,
        recomendacoes
      };

      return {
        modo: 'local',
        resumo: `Nota ${pontuacao}/100 • ${listaErros.length} erro(s) • ${avisos.length} aviso(s).`
      };
    }
  };

  for (const onda of plano.ondasParalelas) {
    const resultadosOnda = await Promise.allSettled(
      onda.map(async id => {
        const inicio = Date.now();
        const agente = AGENTES_MAP[id];
        try {
          const { resultado, tentativas } = await executarComTimeoutERetry(
            () => handlers[id](),
            { timeoutMs, maxRetries }
          );

          return {
            agenteId: id,
            nome: agente.nome,
            papel: agente.papel,
            status: 'concluido',
            modo: resultado.modo,
            tentativas,
            duracaoMs: Date.now() - inicio,
            resumo: resultado.resumo,
            erro: null
          };
        } catch (erro) {
          return {
            agenteId: id,
            nome: agente.nome,
            papel: agente.papel,
            status: 'erro',
            modo: usarIA ? 'ia' : 'local',
            tentativas: erro.tentativas || 1,
            duracaoMs: Date.now() - inicio,
            resumo: 'Falha ao executar este agente.',
            erro: erro.message || 'Erro desconhecido.'
          };
        }
      })
    );

    for (const item of resultadosOnda) {
      if (item.status === 'fulfilled') {
        etapas.push(item.value);
        if (item.value.status === 'erro') {
          erros.push({ agente: item.value.agenteId, mensagem: item.value.erro });
        }
      }
    }
  }

  metricas.tempoTotalMs = Date.now() - inicioGeral;
  const statusFinal =
    erros.length === 0
      ? 'concluido'
      : erros.length < etapas.length
        ? 'parcial'
        : 'erro';

  const registro = {
    id: runId,
    user_id: userId,
    titulo: contexto.title,
    status: statusFinal,
    modo: usarIA ? 'hibrido' : 'local',
    provedor: metricas.provedorUtilizado || (usarIA ? entrada.provedor || null : null),
    modelo: metricas.modeloUtilizado || null,
    plano,
    etapas,
    erros,
    metricas,
    criado_em: new Date(inicioGeral).toISOString(),
    concluido_em: new Date().toISOString()
  };

  historicoMemoria.unshift(registro);
  if (historicoMemoria.length > MAX_HISTORICO_MEMORIA) {
    historicoMemoria.length = MAX_HISTORICO_MEMORIA;
  }

  if (typeof persistirExecucao === 'function') {
    try {
      await persistirExecucao(registro);
    } catch (erroPersist) {
      console.warn('Não foi possível persistir histórico do agente no Supabase:', erroPersist.message);
    }
  }

  return {
    id: runId,
    status: statusFinal,
    modo: registro.modo,
    title: contexto.title,
    scenes: contexto.scenes,
    sceneDurations: contexto.sceneDurations,
    plano,
    etapas,
    erros,
    metricas,
    saidas: contexto.outputs
  };
}
