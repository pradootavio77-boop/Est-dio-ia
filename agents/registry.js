// Registro central da equipe dos 12 agentes do Estúdio IA.
// Cada agente declara dependências reais, modo de execução e nível real de
// implementação para nunca simular capacidades inexistentes.

export const AGENTES = [
  {
    id: 'atlas',
    nome: 'Atlas',
    papel: 'Coordenador central',
    descricao:
      'Planeja o fluxo, seleciona apenas os agentes necessários para cada projeto, ordena dependências em ondas paralelas e acompanha falhas, tentativas e limites de custo.',
    modoExecucao: 'local_deterministico',
    statusImplementacao: 'ativo_local',
    requerIA: false,
    podeRodarEmParalelo: false,
    dependencias: [],
    saidasEsperadas: ['agentesSelecionados', 'agentesIgnorados', 'ondasParalelas', 'resumoOndas'],
    systemPrompt: ''
  },
  {
    id: 'script',
    nome: 'Script',
    papel: 'Roteiros, diálogos e estrutura narrativa',
    descricao:
      'Interpreta ideia ou roteiro, organiza início/desenvolvimento/conclusão, divide em cenas e separa narração visual de falas.',
    modoExecucao: 'ia_texto_ou_estruturador_local',
    statusImplementacao: 'ativo_hibrido',
    requerIA: true,
    podeRodarEmParalelo: false,
    dependencias: ['atlas'],
    saidasEsperadas: ['title', 'genero', 'scenes'],
    systemPrompt:
      'Você é Script, roteirista profissional do Estúdio IA. Escreva em português brasileiro, preserve a intenção original e responda somente JSON válido.'
  },
  {
    id: 'avatar',
    nome: 'Avatar',
    papel: 'Criação e consistência dos personagens',
    descricao:
      'Analisa os personagens fornecidos, verifica presença nos diálogos e produz diretrizes de consistência visual (paleta, roupas, traços e expressões).',
    modoExecucao: 'ia_texto_ou_local',
    statusImplementacao: 'ativo_hibrido',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['script'],
    saidasEsperadas: ['fichasConsistencia', 'elencoPorCena'],
    systemPrompt:
      'Você é Avatar, diretor de personagens do Estúdio IA. Gere diretrizes curtas e consistentes em português brasileiro em JSON válido.'
  },
  {
    id: 'mundo',
    nome: 'Mundo',
    papel: 'Criação dos cenários e ambientes',
    descricao:
      'Define ambientes, paleta de cores de fundo, elementos de cena e coerência espacial entre cenas consecutivas.',
    modoExecucao: 'ia_texto_ou_local',
    statusImplementacao: 'ativo_hibrido',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['script'],
    saidasEsperadas: ['cenariosPorCena', 'paletaAmbientes'],
    systemPrompt:
      'Você é Mundo, diretor de cenários e arte do Estúdio IA. Defina ambientes claros e coerentes em JSON válido em português brasileiro.'
  },
  {
    id: 'cinema',
    nome: 'Cinema',
    papel: 'Direção cinematográfica e storyboard',
    descricao:
      'Transforma cada cena em storyboard com tipo de plano, ângulo de câmera, foco emocional e transição recomendada.',
    modoExecucao: 'ia_texto_ou_local',
    statusImplementacao: 'ativo_hibrido',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['script'],
    saidasEsperadas: ['storyboard'],
    systemPrompt:
      'Você é Cinema, diretor cinematográfico do Estúdio IA. Retorne somente JSON válido com storyboard objetivo em português brasileiro.'
  },
  {
    id: 'vision',
    nome: 'Vision',
    papel: 'Identidade visual, fotografia, iluminação e enquadramento',
    descricao:
      'Consolida direção de fotografia, contraste, iluminação, estilo visual (2D, 3D, realista, documentário) e prompts prontos para geração de imagens.',
    modoExecucao: 'ia_texto_ou_local',
    statusImplementacao: 'ativo_hibrido',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['avatar', 'mundo', 'cinema'],
    saidasEsperadas: ['guiaVisual', 'promptsImagemPorCena'],
    systemPrompt:
      'Você é Vision, diretor de fotografia do Estúdio IA. Defina iluminação, enquadramento e prompts de imagem em JSON válido em português brasileiro.'
  },
  {
    id: 'voice',
    nome: 'Voice',
    papel: 'Vozes, diálogos e narração',
    descricao:
      'Planeja e divide a narração em trechos prontos para o EdgeTTS (limite de 900 caracteres, vozes pt-BR-FranciscaNeural / pt-BR-AntonioNeural) e estima a duração; a síntese do áudio acontece em POST /api/voz.',
    modoExecucao: 'local_planejamento_tts',
    statusImplementacao: 'ativo_local',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['script', 'avatar'],
    saidasEsperadas: ['planoVoz', 'trechosTTS', 'duracaoEstimadaSegundos'],
    systemPrompt: ''
  },
  {
    id: 'sonic',
    nome: 'Sonic',
    papel: 'Músicas e efeitos sonoros',
    descricao:
      'Gera arquivos WAV reais (trilha musical instrumental procedural livre de royalties + SFX básicos por cena) com fades e volume de mixagem via /api/sonic/gerar; suporta Freesound opcional. Não gera música vocal de estúdio.',
    modoExecucao: 'sintese_local_ou_externo',
    statusImplementacao: 'ativo_local',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['cinema', 'voice'],
    saidasEsperadas: ['trilhaSugerida', 'cuesSFX', 'limitacaoAudioExterno'],
    systemPrompt: ''
  },
  {
    id: 'motion',
    nome: 'Motion',
    papel: 'Animações e movimentos',
    descricao:
      'Define ações corporais permitidas (parado, conversar, reagir, apontar, andar, correr, comemorar), movimento de câmera e ritmo de animação compatíveis com o Remotion.',
    modoExecucao: 'local_deterministico',
    statusImplementacao: 'ativo_local',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['cinema', 'vision'],
    saidasEsperadas: ['diretrizesMovimento'],
    systemPrompt: ''
  },
  {
    id: 'legenda',
    nome: 'Legenda',
    papel: 'Legendas, sincronização e acessibilidade',
    descricao:
      'Gera legendas reais sincronizadas em SRT, WebVTT e JSON com quebra de linha legível e verificação de velocidade de leitura (caracteres por segundo).',
    modoExecucao: 'local_deterministico',
    statusImplementacao: 'ativo_local',
    requerIA: false,
    podeRodarEmParalelo: true,
    dependencias: ['voice'],
    saidasEsperadas: ['srt', 'vtt', 'blocos', 'alertasAcessibilidade'],
    systemPrompt: ''
  },
  {
    id: 'editor',
    nome: 'Editor',
    papel: 'Montagem, composição e renderização',
    descricao:
      'Consolida cenas, durações, transições, movimentos de câmera, notas de áudio e legendas em um pacote pronto para o VideoComposition/Remotion e fila de renderização MP4.',
    modoExecucao: 'local_deterministico',
    statusImplementacao: 'ativo_local',
    requerIA: false,
    podeRodarEmParalelo: false,
    dependencias: ['vision', 'sonic', 'motion', 'legenda'],
    saidasEsperadas: ['projetoMontado', 'duracaoTotalSegundos', 'prontoParaRender'],
    systemPrompt: ''
  },
  {
    id: 'guardiao',
    nome: 'Guardião',
    papel: 'Revisão, qualidade e detecção de erros',
    descricao:
      'Executa auditoria objetiva do projeto final: cenas vazias, durações fora do limite, personagens ausentes, excesso de texto em legendas, falta de áudio/imagem e riscos de custo.',
    modoExecucao: 'local_deterministico',
    statusImplementacao: 'ativo_local',
    requerIA: false,
    podeRodarEmParalelo: false,
    dependencias: ['editor'],
    saidasEsperadas: ['pontuacao', 'aprovado', 'erros', 'avisos', 'recomendacoes'],
    systemPrompt: ''
  }
];

export const AGENTES_MAP = Object.fromEntries(
  AGENTES.map(agente => [agente.id, agente])
);

export const AGENTES_IDS = AGENTES.map(agente => agente.id);

export function obterAgente(id) {
  return AGENTES_MAP[id] || null;
}

export function listarAgentesPublico() {
  return AGENTES.map(({ systemPrompt: _omit, ...publico }) => ({
    ...publico,
    dependencias: [...publico.dependencias],
    saidasEsperadas: [...publico.saidasEsperadas]
  }));
}

/**
 * Seleciona apenas os agentes necessários para o pedido (regra do Atlas).
 */
export function selecionarAgentesNecessarios({
  temRoteiro = false,
  temCenasProntas = false,
  temPersonagens = false,
  incluirAudio = true,
  incluirLegendas = true,
  incluirDirecaoVisual = true,
  incluirRevisao = true,
  agentesSolicitados = null
} = {}) {
  const selecionados = new Set(['atlas']);

  if (Array.isArray(agentesSolicitados) && agentesSolicitados.length) {
    for (const id of agentesSolicitados) {
      if (AGENTES_MAP[id]) selecionados.add(id);
    }
  } else {
    if (temRoteiro || !temCenasProntas) {
      selecionados.add('script');
    }

    if (incluirDirecaoVisual) {
      selecionados.add('cinema');
      selecionados.add('mundo');
      selecionados.add('vision');
      selecionados.add('motion');
    }

    if (temPersonagens || incluirDirecaoVisual) {
      selecionados.add('avatar');
    }

    if (incluirAudio) {
      selecionados.add('voice');
      selecionados.add('sonic');
    }

    if (incluirLegendas) {
      selecionados.add('legenda');
    }

    selecionados.add('editor');

    if (incluirRevisao) {
      selecionados.add('guardiao');
    }
  }

  // Garante fechamento transitivo de dependências necessárias para o grafo
  // apenas quando o agente-pai faz parte do pipeline ou está no modo padrão.
  if (selecionados.has('guardiao') && !selecionados.has('editor')) {
    selecionados.add('editor');
  }
  if (selecionados.has('legenda') && !selecionados.has('voice')) {
    selecionados.add('voice');
  }

  const idsOrdenados = AGENTES_IDS.filter(id => selecionados.has(id));
  const ignorados = AGENTES_IDS.filter(id => !selecionados.has(id));

  return {
    selecionados: idsOrdenados,
    ignorados
  };
}

/**
 * Organiza os agentes selecionados em ondas topológicas para execução paralela.
 */
export function montarOndasExecucao(idsSelecionados) {
  const conjunto = new Set(idsSelecionados);
  const concluido = new Set();
  const restante = new Set(idsSelecionados);
  const ondas = [];

  while (restante.size > 0) {
    const onda = [];

    for (const id of restante) {
      const agente = AGENTES_MAP[id];
      const depsRelevantes = (agente?.dependencias || []).filter(dep => conjunto.has(dep));
      const pronto = depsRelevantes.every(dep => concluido.has(dep));

      if (pronto) {
        onda.push(id);
      }
    }

    if (!onda.length) {
      throw new Error(
        `Ciclo de dependências detectado entre os agentes: ${Array.from(restante).join(', ')}`
      );
    }

    ondas.push(onda);
    for (const id of onda) {
      restante.delete(id);
      concluido.add(id);
    }
  }

  return ondas;
}
