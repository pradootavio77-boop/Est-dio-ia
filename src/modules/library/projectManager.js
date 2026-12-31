// Parte F — Gerenciador de Projetos Isolado por Usuário (sem armazenar MP4 em localStorage)

function garantirUsuario(userId) {
  const id = String(userId || '').trim();
  if (!id) throw new Error('userId obrigatório para operação de projeto.');
  return id;
}

export function criarProjetoCliente({ userId, titulo = 'Novo Projeto', dados = {} } = {}) {
  const owner = garantirUsuario(userId);
  const agora = new Date().toISOString();
  const id = `proj-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return {
    id,
    userId: owner,
    titulo: String(titulo || 'Novo Projeto').trim().slice(0, 120),
    criadoEm: agora,
    atualizadoEm: agora,
    versao: 1,
    historico: [],
    dados: { ...dados }
  };
}

export function salvarVersaoProjeto(projeto, userId, novosDados = {}) {
  const owner = garantirUsuario(userId);
  if (!projeto || projeto.userId !== owner) {
    throw new Error('Acesso negado: projeto pertence a outro usuário.');
  }
  const agora = new Date().toISOString();
  const historico = [
    ...((projeto.historico || []).slice(-9)),
    { versao: projeto.versao || 1, salvoEm: projeto.atualizadoEm, dados: projeto.dados }
  ];
  return {
    ...projeto,
    versao: (projeto.versao || 1) + 1,
    atualizadoEm: agora,
    historico,
    dados: { ...novosDados }
  };
}

export function duplicarProjetoCliente(projeto, userId) {
  const owner = garantirUsuario(userId);
  if (!projeto || projeto.userId !== owner) {
    throw new Error('Acesso negado: projeto pertence a outro usuário.');
  }
  return criarProjetoCliente({
    userId: owner,
    titulo: `${projeto.titulo} (Cópia)`,
    dados: { ...(projeto.dados || {}) }
  });
}

export function restaurarVersaoProjeto(projeto, userId, numeroVersao) {
  const owner = garantirUsuario(userId);
  if (!projeto || projeto.userId !== owner) {
    throw new Error('Acesso negado: projeto pertence a outro usuário.');
  }
  const alvo = (projeto.historico || []).find(h => h.versao === Number(numeroVersao));
  if (!alvo) throw new Error('Versão não encontrada.');
  return salvarVersaoProjeto(projeto, owner, { ...(alvo.dados || {}) });
}
