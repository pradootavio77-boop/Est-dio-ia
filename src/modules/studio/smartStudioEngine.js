// Motor unificado do Estúdio Inteligente (Ciclo 3).
// Compõe os módulos puros existentes sem duplicar regras nem exigir APIs pagas:
// ideia/roteiro -> gênero/público -> estrutura 3 atos -> direção -> cenários -> legendas -> continuidade -> revisão pré-exportação.

import { planejarDirecaoCenas } from '../direction/directorEngine.js';
import { construirCenarioPorDescricao } from '../worlds/worldBuilder.js';
import { planejarSegmentosRender } from '../render/segmentPlanner.js';
import { gerarBlocosLegenda, validarVelocidadeLeitura } from '../subtitles/subtitleEngine.js';
import { auditarContinuidadeProjeto } from '../quality/continuityChecker.js';

const REGRAS_GENERO = [
  {
    genero: 'infantil',
    palavras: ['crianca', 'criança', 'menino', 'menina', 'bichinho', 'dragao', 'dragão', 'fabula', 'fábula', 'escola', 'brinquedo'],
    publicoAlvo: 'Infantil e família',
    estilo: 'animado',
    videoType: 'animacao_2d',
    aspectRatio: '16:9',
    trilhaSugerida: 'alegre_leve'
  },
  {
    genero: 'educativo',
    palavras: ['aula', 'aprenda', 'explica', 'ciencia', 'ciência', 'historia', 'história', 'matematica', 'tutorial', 'como funciona'],
    publicoAlvo: 'Estudantes e curiosos',
    estilo: 'educativo',
    videoType: 'educativo',
    aspectRatio: '16:9',
    trilhaSugerida: 'foco_instrumental'
  },
  {
    genero: 'publicidade',
    palavras: ['promocao', 'promoção', 'desconto', 'compre', 'lancamento', 'lançamento', 'produto', 'oferta', 'marca', 'anuncio', 'anúncio'],
    publicoAlvo: 'Consumidores e clientes',
    estilo: 'dinamico',
    videoType: 'vertical_social',
    aspectRatio: '9:16',
    trilhaSugerida: 'energetica_moderna'
  },
  {
    genero: 'documentario',
    palavras: ['documentario', 'documentário', 'investigacao', 'investigação', 'entrevista', 'biografia', 'real', 'arquivo', 'natureza'],
    publicoAlvo: 'Público geral adulto',
    estilo: 'cinematografico',
    videoType: 'documentario',
    aspectRatio: '16:9',
    trilhaSugerida: 'atmosferica_sobria'
  },
  {
    genero: 'tecnologia',
    palavras: ['ia', 'inteligencia artificial', 'inteligência artificial', 'robo', 'robô', 'futuro', 'software', 'app', 'espaco', 'espaço', 'cyber'],
    publicoAlvo: 'Entusiastas de tecnologia',
    estilo: 'cinematografico',
    videoType: 'animacao_3d',
    aspectRatio: '16:9',
    trilhaSugerida: 'synth_futurista'
  },
  {
    genero: 'aventura',
    palavras: ['aventura', 'viagem', 'floresta', 'tesouro', 'heroi', 'herói', 'missao', 'missão', 'castelo', 'montanha', 'batalha'],
    publicoAlvo: 'Jovens e público geral',
    estilo: 'cinematografico',
    videoType: 'animacao_3d',
    aspectRatio: '16:9',
    trilhaSugerida: 'epica_orquestral'
  }
];

export function identificarGeneroEPublico(texto = '') {
  const normalizado = String(texto || '').toLowerCase();
  if (!normalizado.trim()) {
    return {
      genero: 'geral',
      publicoAlvo: 'Público geral',
      estilo: 'cinematografico',
      videoType: 'animacao_2d',
      aspectRatio: '16:9',
      trilhaSugerida: 'cinematografica_suave'
    };
  }

  let melhor = null;
  let maiorScore = 0;

  for (const regra of REGRAS_GENERO) {
    const score = regra.palavras.reduce((acc, p) => (normalizado.includes(p) ? acc + 1 : acc), 0);
    if (score > maiorScore) {
      maiorScore = score;
      melhor = regra;
    }
  }

  if (!melhor) {
    return {
      genero: 'geral',
      publicoAlvo: 'Público geral',
      estilo: 'cinematografico',
      videoType: 'animacao_2d',
      aspectRatio: '16:9',
      trilhaSugerida: 'cinematografica_suave'
    };
  }

  return {
    genero: melhor.genero,
    publicoAlvo: melhor.publicoAlvo,
    estilo: melhor.estilo,
    videoType: melhor.videoType,
    aspectRatio: melhor.aspectRatio,
    trilhaSugerida: melhor.trilhaSugerida
  };
}

function classificarAto(indice, total) {
  if (total <= 1) return 'comeco';
  if (indice === 0) return 'comeco';
  if (indice === total - 1) return 'conclusao';
  return 'desenvolvimento';
}

export function estruturarHistoriaPorIdeia(ideia = '', { maxCenas = 6 } = {}) {
  const limpo = String(ideia || '').trim();
  if (!limpo) return [];

  const limite = Math.max(3, Math.min(12, Math.floor(Number(maxCenas) || 6)));
  const frases = limpo
    .split(/(?<=[.!?])\s+|\n+/)
    .map(f => f.trim())
    .filter(Boolean);

  if (frases.length >= 3) {
    const selecionadas = frases.slice(0, limite);
    return selecionadas.map((frase, idx) => ({
      name: `Cena ${idx + 1}`,
      description: frase,
      dialogue: frase,
      durationInSeconds: Math.max(4, Math.min(12, Math.ceil(frase.split(/\s+/).length / 2.2) + 2)),
      ato: classificarAto(idx, selecionadas.length)
    }));
  }

  // Estrutura automática em 3 atos quando o usuário informa apenas uma frase curta.
  const base = limpo.replace(/[.!?]+$/, '');
  return [
    {
      name: 'Cena 1 — Abertura',
      description: `Introdução visual e contexto: ${base}.`,
      dialogue: `${base}.`,
      durationInSeconds: 6,
      ato: 'comeco'
    },
    {
      name: 'Cena 2 — Desenvolvimento',
      description: `Conflito, exploração e evolução da história sobre ${base}.`,
      dialogue: `Acompanhe o momento decisivo dessa jornada.`,
      durationInSeconds: 7,
      ato: 'desenvolvimento'
    },
    {
      name: 'Cena 3 — Conclusão',
      description: `Desfecho memorável e fechamento visual de ${base}.`,
      dialogue: `Assim termina mais uma história criada no Motion Studio.`,
      durationInSeconds: 6,
      ato: 'conclusao'
    }
  ];
}

export function montarProducaoInteligente({
  ideia = '',
  scenes = [],
  characters = [],
  estilo = '',
  videoType = '',
  aspectRatio = '',
  maxSegundosPorSegmento = 30
} = {}) {
  const textoBase = [
    String(ideia || '').trim(),
    ...((Array.isArray(scenes) ? scenes : []).map(c => `${c?.name || ''} ${c?.description || ''} ${c?.dialogue || ''}`))
  ].join(' ').trim();

  const perfil = identificarGeneroEPublico(textoBase);
  const cenasEntrada = Array.isArray(scenes) && scenes.length > 0
    ? scenes.slice(0, 100)
    : estruturarHistoriaPorIdeia(ideia);

  if (!cenasEntrada.length) {
    throw new Error('Informe uma ideia, roteiro ou pelo menos uma cena para montar a produção.');
  }

  const estiloFinal = estilo || perfil.estilo;
  const videoTypeFinal = videoType || perfil.videoType;
  const aspectRatioFinal = aspectRatio || perfil.aspectRatio;

  const cenasDirigidas = planejarDirecaoCenas(cenasEntrada, { estilo: estiloFinal }).map((cena, idx, arr) => ({
    ...cena,
    ato: cena.ato || classificarAto(idx, arr.length),
    cenario: construirCenarioPorDescricao(`${cena.name || ''} ${cena.description || ''}`)
  }));

  const sceneDurations = cenasDirigidas.map(c => Math.max(1, Number(c.durationInSeconds) || 5));
  const duracaoTotalSegundos = sceneDurations.reduce((acc, d) => acc + d, 0);

  const planoSegmentos = planejarSegmentosRender({
    scenes: cenasDirigidas,
    sceneDurations,
    maxSegundosPorSegmento: Math.max(10, Number(maxSegundosPorSegmento) || 30)
  });

  const blocosLegenda = gerarBlocosLegenda({
    scenes: cenasDirigidas,
    sceneDurations
  });
  const avaliacaoLegendas = validarVelocidadeLeitura(blocosLegenda, 20);

  const auditoria = auditarContinuidadeProjeto({
    scenes: cenasDirigidas,
    sceneDurations,
    characters: Array.isArray(characters) ? characters : []
  });

  const alertas = Array.isArray(auditoria?.alertas) ? auditoria.alertas : [];
  const prontoParaExportar = Boolean(
    cenasDirigidas.length > 0 &&
    duracaoTotalSegundos > 0 &&
    avaliacaoLegendas.aprovado !== false &&
    alertas.length === 0
  );

  const etapasEspecialistas = [
    { papel: 'roteirista', status: 'concluido', resumo: `${cenasDirigidas.length} cena(s) organizadas em começo, desenvolvimento e conclusão.` },
    { papel: 'diretor', status: 'concluido', resumo: `Estilo "${estiloFinal}", motor "${videoTypeFinal}" (${aspectRatioFinal}).` },
    { papel: 'cenografo', status: 'concluido', resumo: `${cenasDirigidas.length} cenário(s) definidos automaticamente.` },
    { papel: 'especialista_audio', status: 'planejado', resumo: `Trilha sugerida: ${perfil.trilhaSugerida} (TTS/Sonic executados na etapa de áudio).` },
    { papel: 'especialista_legendas', status: avaliacaoLegendas.aprovado === false ? 'alerta' : 'concluido', resumo: `${blocosLegenda.length} bloco(s) SRT avaliados.` },
    { papel: 'supervisor_continuidade', status: alertas.length ? 'alerta' : 'concluido', resumo: alertas.length ? `${alertas.length} alerta(s) encontrado(s).` : 'Sem alertas de continuidade.' },
    { papel: 'gerente_producao', status: 'concluido', resumo: `${planoSegmentos.totalSegmentos || 1} segmento(s) planejado(s) para ${duracaoTotalSegundos}s.` }
  ];

  const checklistRevisao = [
    { item: 'Roteiro estruturado em atos', ok: cenasDirigidas.length >= 1 },
    { item: 'Câmeras e cenários definidos', ok: cenasDirigidas.every(c => Boolean(c.cenario)) },
    { item: 'Legendas dentro do limite de leitura (CPS)', ok: avaliacaoLegendas.aprovado !== false },
    { item: 'Continuidade audiovisual sem alertas', ok: alertas.length === 0 },
    { item: 'Segmentação de render planejada', ok: (planoSegmentos.totalSegmentos || 1) >= 1 }
  ];

  return {
    genero: perfil.genero,
    publicoAlvo: perfil.publicoAlvo,
    estilo: estiloFinal,
    videoType: videoTypeFinal,
    aspectRatio: aspectRatioFinal,
    trilhaSugerida: perfil.trilhaSugerida,
    totalCenas: cenasDirigidas.length,
    duracaoTotalSegundos,
    scenes: cenasDirigidas,
    sceneDurations,
    planoSegmentos,
    legendas: {
      totalBlocos: blocosLegenda.length,
      ...avaliacaoLegendas
    },
    auditoria,
    etapasEspecialistas,
    checklistRevisao,
    prontoParaExportar
  };
}

/**
 * Ciclo 9 — Regeneração seletiva de uma única cena sem alterar as demais.
 */
export function regenerarCenaSeletiva(producao, sceneIndex, ajustes = {}) {
  if (!producao || !Array.isArray(producao.scenes) || !producao.scenes.length) {
    throw new Error('Produção inválida para regeneração seletiva.');
  }
  const idx = Number(sceneIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= producao.scenes.length) {
    throw new Error('Índice de cena fora do intervalo.');
  }

  const novasCenas = producao.scenes.map((cena, i) => {
    if (i !== idx) return { ...cena };
    const atualizada = { ...cena, ...ajustes };
    return {
      ...atualizada,
      cenario: construirCenarioPorDescricao(`${atualizada.name || ''} ${atualizada.description || ''}`)
    };
  });

  const atualizada = montarProducaoInteligente({
    scenes: novasCenas,
    estilo: producao.estilo,
    videoType: producao.videoType,
    aspectRatio: producao.aspectRatio
  });

  return {
    ...atualizada,
    cenaRegeneradaIndex: idx,
    revisao: (Number(producao.revisao) || 1) + 1
  };
}

export function gerarStoryboardProjeto(producao = {}) {
  const cenas = Array.isArray(producao?.scenes) ? producao.scenes : [];
  return cenas.map((cena, index) => ({
    ordem: index + 1,
    titulo: cena.name || `Cena ${index + 1}`,
    ato: cena.ato || classificarAto(index, cenas.length),
    descricaoVisual: cena.description || '',
    fala: cena.dialogue || '',
    cenario: cena.cenario || null,
    duracaoSegundos: Number(producao.sceneDurations?.[index] ?? cena.durationInSeconds) || 5
  }));
}

export function aprovarProducao(producao = {}, { aprovadoPor = 'usuario', observacoes = '' } = {}) {
  return {
    ...producao,
    aprovacao: {
      aprovado: true,
      aprovadoPor: String(aprovadoPor || 'usuario'),
      observacoes: String(observacoes || ''),
      aprovadoEm: new Date().toISOString()
    }
  };
}
