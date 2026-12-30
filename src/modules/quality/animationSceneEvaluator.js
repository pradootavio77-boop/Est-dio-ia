// Super Missão — Etapa 1: Avaliador Automático de Qualidade de Animação & 10 Cenários de Teste
// Módulos 20 e 23

export const CENARIOS_TESTE_ANIMACAO = [
  { id: 1, nome: 'Personagem falando e piscando', acao: 'conversar', emocao: 'feliz', temFala: true },
  { id: 2, nome: 'Dois personagens conversando', acao: 'conversar', personagens: 2, temOuvinte: true, temFala: true },
  { id: 3, nome: 'Personagem caminhando e pegando objeto', acao: 'pegar_objeto', deslocamento: true },
  { id: 4, nome: 'Personagem correndo na chuva', acao: 'correr', clima: 'chuva' },
  { id: 5, nome: 'Animal interagindo com personagem', acao: 'acenar', animal: 'cao' },
  { id: 6, nome: 'Cena com multidão', acao: 'andar', multidao: 10 },
  { id: 7, nome: 'Dança com música', acao: 'dancar', temMusica: true },
  { id: 8, nome: 'Cena com mudança de câmera', acao: 'explicar', cameraMovimento: 'travelling' },
  { id: 9, nome: 'Cena com emoções diferentes', acao: 'conversar', emocaoInicio: 'surpresa', emocaoFim: 'alivio' },
  { id: 10, nome: 'Sequência de cenas com continuidade', acao: 'andar', roupaId: 'casual-azul', roupaAnteriorId: 'casual-azul' }
];

export function avaliarQualidadeAnimacaoCena(cena = {}) {
  const alertas = [];
  const sugestoes = [];

  if (Number(cena.posicaoY ?? 0) < Number(cena.chaoY ?? 0)) {
    alertas.push({ codigo: 'ATRAVESSAMENTO_CHAO', gravidade: 'alta', mensagem: 'Personagem/objeto abaixo da superfície do chão.' });
    sugestoes.push('Clampar posicaoY ao mínimo chaoY via calcularSimulacaoFisicaSimples.');
  }

  if (cena.temFala && cena.lipSyncAtivo === false) {
    alertas.push({ codigo: 'LIPSYNC_AUSENTE', gravidade: 'alta', mensagem: 'Cena com fala sem sincronização labial ativa.' });
    sugestoes.push('Ativar visemas/lip-sync para o orador selecionado.');
  }

  if (Number(cena.personagens ?? 1) >= 2 && cena.temFala && cena.reacaoOuvinte === false) {
    alertas.push({ codigo: 'OUVINTE_SEM_REACAO', gravidade: 'media', mensagem: 'Personagem ouvinte está sem reação durante o diálogo.' });
    sugestoes.push('Aplicar olhar/contato visual e microexpressão ao ouvinte.');
  }

  if (cena.roupaAnteriorId && cena.roupaId && cena.roupaAnteriorId !== cena.roupaId && !cena.trocaRoupaJustificada) {
    alertas.push({ codigo: 'QUEBRA_FIGURINO', gravidade: 'alta', mensagem: 'Mudança de roupa não justificada entre cenas consecutivas.' });
    sugestoes.push('Manter o mesmo roupaId ou marcar trocaRoupaJustificada=true.');
  }

  if (!cena.cenarioId && !cena.background && !cena.ambiente) {
    alertas.push({ codigo: 'CENARIO_VAZIO', gravidade: 'media', mensagem: 'Cena sem cenário/ambiente definido.' });
    sugestoes.push('Selecionar um mundo da biblioteca BIBLIOTECA_MUNDOS.');
  }

  const score = Math.max(0, 100 - alertas.reduce((acc, a) => acc + (a.gravidade === 'alta' ? 25 : 10), 0));
  return {
    aprovada: alertas.filter(a => a.gravidade === 'alta').length === 0,
    score,
    alertas,
    sugestoes
  };
}
