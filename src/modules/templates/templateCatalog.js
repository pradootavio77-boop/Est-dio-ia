// Departamento 20 — Templates Editáveis
// Catálogo local de templates prontos para publicidade, educação, documentário, histórias e Shorts.

export const TEMPLATES_PRODUCAO = [
  {
    id: 'shorts_impacto',
    nome: 'Short / Reels de Impacto (9:16)',
    videoType: 'social_vertical',
    aspectRatio: '9:16',
    colorGrade: 'pb_estudio',
    cenas: [
      { name: 'Gancho', description: 'Abertura direta em até 3 segundos', dialogue: 'Você sabia que dá para produzir um vídeo inteiro em poucos minutos?', action: 'apontar', expression: 'Surpreso', camera: 'zoom_in', transicao: 'corte', durationInSeconds: 5 },
      { name: 'Desenvolvimento', description: 'Ideia principal com contraste visual', dialogue: 'Com direção automática e legendas prontas, cada cena mantém ritmo.', action: 'conversar', expression: 'Feliz', camera: 'pan_direita', transicao: 'fade', durationInSeconds: 6 },
      { name: 'Chamada', description: 'Encerramento claro', dialogue: 'Teste agora no seu próximo roteiro.', action: 'comemorar', expression: 'Feliz', camera: 'zoom_out', transicao: 'fade', durationInSeconds: 5 }
    ]
  },
  {
    id: 'educativo_yt',
    nome: 'Aula Rápida YouTube (16:9)',
    videoType: 'educativo',
    aspectRatio: '16:9',
    colorGrade: 'limpo',
    cenas: [
      { name: 'Introdução ao Tema', description: 'Objetivo da aula • Conceitos-chave • Aplicação prática', dialogue: 'Hoje vamos entender este conceito de forma direta e prática.', action: 'conversar', expression: 'Feliz', camera: 'estatico', transicao: 'corte', durationInSeconds: 6 },
      { name: 'Ponto Principal', description: 'Exemplo real • Passo a passo • Erro comum a evitar', dialogue: 'O segredo está em organizar cada etapa antes de executar.', action: 'apontar', expression: 'Neutro', camera: 'zoom_in', transicao: 'fade', durationInSeconds: 7 },
      { name: 'Resumo Final', description: 'Revisão rápida • Próximo passo', dialogue: 'Com esses dois pontos em mente, você já pode aplicar hoje mesmo.', action: 'comemorar', expression: 'Feliz', camera: 'zoom_out', transicao: 'fade', durationInSeconds: 5 }
    ]
  },
  {
    id: 'documentario_noir',
    nome: 'Documentário Noir (16:9)',
    videoType: 'cinematografico',
    aspectRatio: '16:9',
    colorGrade: 'noir_dramatico',
    cenas: [
      { name: 'Abertura Atmosférica', description: 'Cidade à noite sob chuva leve', dialogue: 'Toda grande história começa no silêncio antes da decisão.', action: 'andar', expression: 'Neutro', camera: 'pan_direita', transicao: 'corte', durationInSeconds: 6 },
      { name: 'O Conflito', description: 'Luz lateral e contraste marcante', dialogue: 'Quando ninguém acreditava, um único detalhe mudou tudo.', action: 'conversar', expression: 'Serio', camera: 'drama_push', transicao: 'fade', durationInSeconds: 7 }
    ]
  }
  ,{
    id: 'comedia',
    nome: 'Comédia Curta (9:16)',
    videoType: 'entretenimento',
    aspectRatio: '9:16',
    colorGrade: 'limpo',
    cenas: [
      { name: 'Situação Inesperada', description: 'Abertura engraçada na sala de casa', dialogue: 'Eu juro que só ia provar um pedacinho!', action: 'rir', expression: 'Feliz', camera: 'plano_medio', cenarioDetalhado: 'casa', efeitoCodigo: 'onomatopeias', durationInSeconds: 5 },
      { name: 'Reação Exagerada', description: 'Close com surpresa e suor', dialogue: 'Cadê o resto do bolo?!', action: 'assustar', expression: 'Surpresa', camera: 'close', cenarioDetalhado: 'casa', efeitoCodigo: 'suor', durationInSeconds: 5 }
    ]
  },
  {
    id: 'terror_leve',
    nome: 'Terror Leve / Suspense (9:16)',
    videoType: 'historia',
    aspectRatio: '9:16',
    colorGrade: 'noir_dramatico',
    cenas: [
      { name: 'Barulho na Noite', description: 'Caverna escura com vento e raios', dialogue: 'Você ouviu esse barulho vindo da porta?', action: 'assustar', expression: 'Medo', camera: 'zoom_suave', cenarioDetalhado: 'caverna', periodoDia: 'noite', efeitoCodigo: 'raios', durationInSeconds: 6 },
      { name: 'Revelação', description: 'Era só um gato escondido', dialogue: 'Ufa... era só o gatinho procurando abrigo!', action: 'rir', expression: 'Alivio', camera: 'plano_medio', cenarioDetalhado: 'casa', periodoDia: 'noite', efeitoCodigo: 'estrelas', durationInSeconds: 5 }
    ]
  },
  {
    id: 'aventura',
    nome: 'Aventura Épica (9:16)',
    videoType: 'historia',
    aspectRatio: '9:16',
    colorGrade: 'cinema_quente',
    cenas: [
      { name: 'A Jornada Começa', description: 'Floresta rumo ao castelo', dialogue: 'Hoje vamos descobrir o segredo do castelo antigo!', action: 'correr', expression: 'Feliz', camera: 'travelling', cenarioDetalhado: 'floresta', efeitoCodigo: 'folhas', durationInSeconds: 6 },
      { name: 'O Portal Mágico', description: 'Castelo iluminado por magia', dialogue: 'Olha aquele brilho! Conseguimos chegar!', action: 'comemorar', expression: 'Surpresa', camera: 'zoom_suave', cenarioDetalhado: 'castelo', efeitoCodigo: 'magia', durationInSeconds: 6 }
    ]
  },
  {
    id: 'escola',
    nome: 'História na Escola (9:16)',
    videoType: 'educativo',
    aspectRatio: '9:16',
    colorGrade: 'limpo',
    cenas: [
      { name: 'Começo da Aula', description: 'Sala de aula iluminada', dialogue: 'Bom dia turma! Hoje a aula é sobre trabalho em equipe.', action: 'conversar', expression: 'Feliz', camera: 'plano_medio', cenarioDetalhado: 'escola', durationInSeconds: 5 },
      { name: 'Descoberta', description: 'Alunos comemoram a resposta', dialogue: 'Juntos a gente resolve qualquer desafio!', action: 'comemorar', expression: 'Feliz', camera: 'close', cenarioDetalhado: 'escola', efeitoCodigo: 'confete', durationInSeconds: 5 }
    ]
  },
  {
    id: 'fazenda',
    nome: 'Dia na Fazenda (9:16)',
    videoType: 'historia',
    aspectRatio: '9:16',
    colorGrade: 'cinema_quente',
    cenas: [
      { name: 'Amanhecer', description: 'Fazenda ensolarada com animais', dialogue: 'Bom dia, fazenda! Hora de cuidar dos animais.', action: 'andar', expression: 'Feliz', camera: 'zoom_suave', cenarioDetalhado: 'fazenda', efeitoCodigo: 'arco_iris', durationInSeconds: 6 },
      { name: 'Colheita', description: 'Celebrando o trabalho no campo', dialogue: 'Com cuidado e paciência, tudo cresce forte.', action: 'bater_palma', expression: 'Orgulho', camera: 'plano_medio', cenarioDetalhado: 'fazenda', efeitoCodigo: 'brilho', durationInSeconds: 5 }
    ]
  },
  {
    id: 'familia',
    nome: 'Momento em Família (9:16)',
    videoType: 'historia',
    aspectRatio: '9:16',
    colorGrade: 'cinema_quente',
    cenas: [
      { name: 'Em Casa', description: 'Sala aconchegante', dialogue: 'Nada melhor do que estar perto de quem a gente ama.', action: 'abracar', expression: 'Feliz', camera: 'plano_medio', cenarioDetalhado: 'casa', efeitoCodigo: 'coracoes', durationInSeconds: 6 }
    ]
  },
  {
    id: 'licao_moral',
    nome: 'Lição de Moral (9:16)',
    videoType: 'educativo',
    aspectRatio: '9:16',
    colorGrade: 'cinema_quente',
    cenas: [
      { name: 'A Escolha', description: 'Um erro traz aprendizado', dialogue: 'Nem sempre o caminho mais rápido é o mais justo.', action: 'conversar', expression: 'Triste', camera: 'close', cenarioDetalhado: 'parque', efeitoCodigo: 'chuva', durationInSeconds: 6 },
      { name: 'A Virada', description: 'Fazer o certo ilumina tudo', dialogue: 'Ajudar quem precisa transforma o dia de todo mundo.', action: 'abracar', expression: 'Feliz', camera: 'zoom_suave', cenarioDetalhado: 'parque', efeitoCodigo: 'arco_iris', durationInSeconds: 6 }
    ]
  },
  {
    id: 'curiosidades',
    nome: 'Curiosidades Rápidas (9:16)',
    videoType: 'educativo',
    aspectRatio: '9:16',
    colorGrade: 'frio_scifi',
    cenas: [
      { name: 'Você Sabia?', description: 'Fundo do mar ou espaço', dialogue: 'Você sabia que existe um oceano gigante com criaturas que brilham no escuro?', action: 'apontar', expression: 'Surpresa', camera: 'zoom_suave', cenarioDetalhado: 'fundo_mar', efeitoCodigo: 'brilho', durationInSeconds: 6 },
      { name: 'No Espaço', description: 'Estação espacial', dialogue: 'E no espaço, um único dia pode durar muito mais que na Terra!', action: 'conversar', expression: 'Curiosidade', camera: 'giro', cenarioDetalhado: 'espaco', efeitoCodigo: 'estrelas', durationInSeconds: 6 }
    ]
  },
  {
    id: 'documentario_sem_personagem',
    nome: 'Documentário Sem Personagem (16:9)',
    videoType: 'documentario',
    aspectRatio: '16:9',
    colorGrade: 'cinema_quente',
    semPersonagem: true,
    cenas: [
      { name: 'Natureza Selvagem', description: 'Montanha e vento forte sem personagem', dialogue: 'No alto das montanhas, o silêncio conta histórias de milhões de anos.', action: 'parado', expression: 'Neutro', camera: 'travelling', cenarioDetalhado: 'montanha', efeitoCodigo: 'vento', characterIds: [], durationInSeconds: 7 },
      { name: 'Horizonte', description: 'Deserto ao entardecer', dialogue: 'Cada paisagem guarda um equilíbrio único entre clima e tempo.', action: 'parado', expression: 'Neutro', camera: 'zoom_suave', cenarioDetalhado: 'deserto', efeitoCodigo: 'poeira', characterIds: [], durationInSeconds: 7 }
    ]
  }
];

export function listarTemplates() {
  return TEMPLATES_PRODUCAO.map(({ id, nome, videoType, aspectRatio, colorGrade, cenas }) => ({
    id,
    nome,
    videoType,
    aspectRatio,
    colorGrade,
    totalCenas: cenas.length
  }));
}

export function aplicarTemplate(templateId, personagens = []) {
  const tpl = TEMPLATES_PRODUCAO.find(t => t.id === templateId) || TEMPLATES_PRODUCAO[0];
  const ids = (Array.isArray(personagens) ? personagens : []).map(p => p.id);
  const oradorPadrao = ids[0] || '';
  const cenas = tpl.cenas.map((c, idx) => ({
    ...c,
    id: `tpl-${tpl.id}-${idx + 1}-${Date.now()}`,
    speakerId: oradorPadrao,
    characterIds: ids,
    characterRenderMode: 'rig_2d',
    colorGrade: tpl.colorGrade,
    props: [],
    background: '#111114',
    sceneNumber: idx + 1,
    totalScenes: tpl.cenas.length
  }));

  return {
    templateId: tpl.id,
    nome: tpl.nome,
    videoType: tpl.videoType,
    aspectRatio: tpl.aspectRatio,
    colorGrade: tpl.colorGrade,
    scenes: cenas,
    sceneDurations: cenas.map(c => c.durationInSeconds)
  };
}
