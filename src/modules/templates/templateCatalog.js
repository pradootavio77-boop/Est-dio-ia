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
