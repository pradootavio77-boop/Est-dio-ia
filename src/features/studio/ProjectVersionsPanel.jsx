import { useState } from 'react';
import {
  criarProjetoCliente,
  salvarVersaoProjeto,
  duplicarProjetoCliente,
  restaurarVersaoProjeto
} from '../../modules/library/projectManager.js';

export function ProjectVersionsPanel({
  userId = '',
  titulo = 'Novo Projeto',
  dadosAtuais = {},
  onRestaurarDados,
  onNotify
}) {
  const ownerId = userId || 'local';
  const modoSupabase = Boolean(userId);
  const [projeto, setProjeto] = useState(() =>
    criarProjetoCliente({ userId: ownerId, titulo, dados: dadosAtuais })
  );
  const [erroSalvar, setErroSalvar] = useState('');

  function persistirSnapshot(obj) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const chave = `ms-projeto-versoes:${ownerId}`;
        // Armazena apenas metadados/roteiro JSON (nunca arquivos MP4).
        window.localStorage.setItem(chave, JSON.stringify(obj));
      }
      setErroSalvar('');
    } catch (err) {
      setErroSalvar(`Falha ao salvar localmente: ${err?.message || 'armazenamento cheio ou indisponível.'}`);
    }
  }

  function salvarVersao() {
    try {
      const atualizado = salvarVersaoProjeto(
        { ...projeto, userId: ownerId, titulo: titulo || projeto.titulo },
        ownerId,
        dadosAtuais
      );
      setProjeto(atualizado);
      persistirSnapshot(atualizado);
      onNotify?.(`Versão v${atualizado.versao} salva (${modoSupabase ? 'sessão autenticada' : 'modo local'}).`);
    } catch (err) {
      setErroSalvar(err?.message || 'Não foi possível salvar a versão.');
    }
  }

  function duplicar() {
    try {
      const copia = duplicarProjetoCliente({ ...projeto, userId: ownerId, dados: dadosAtuais }, ownerId);
      setProjeto(copia);
      persistirSnapshot(copia);
      onNotify?.(`Projeto duplicado: "${copia.titulo}".`);
    } catch (err) {
      setErroSalvar(err?.message || 'Não foi possível duplicar o projeto.');
    }
  }

  function restaurarUltima() {
    const ultima = projeto.historico?.[projeto.historico.length - 1];
    if (!ultima) return;
    try {
      const restaurado = restaurarVersaoProjeto({ ...projeto, userId: ownerId }, ownerId, ultima.versao);
      setProjeto(restaurado);
      persistirSnapshot(restaurado);
      onRestaurarDados?.(restaurado.dados || {});
      onNotify?.(`Versão v${ultima.versao} restaurada como v${restaurado.versao}.`);
    } catch (err) {
      setErroSalvar(err?.message || 'Não foi possível restaurar a versão.');
    }
  }

  return (
    <details style={{ marginTop: 14, padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
        Projetos e Versões (v{projeto.versao} · {modoSupabase ? 'Supabase autenticado' : 'Modo local'})
      </summary>
      <p className="ms-help" style={{ marginTop: 8 }}>
        {modoSupabase
          ? 'Usuário autenticado: versões isoladas por conta. Arquivos MP4 finais nunca são salvos no localStorage.'
          : 'Modo local (sem login): apenas metadados e roteiro em JSON ficam salvos neste navegador. MP4 finais exigem armazenamento de backend/Storage.'}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        <button type="button" className="ms-btn ms-btn-secondary" onClick={salvarVersao}>
          Salvar versão
        </button>
        <button type="button" className="ms-btn ms-btn-secondary" onClick={duplicar}>
          Duplicar projeto
        </button>
        <button
          type="button"
          className="ms-btn ms-btn-secondary"
          disabled={!projeto.historico?.length}
          onClick={restaurarUltima}
        >
          Restaurar versão anterior
        </button>
      </div>
      {erroSalvar && (
        <p className="ms-help" style={{ marginTop: 8, color: '#fca5a5' }}>
          {erroSalvar}
        </p>
      )}
    </details>
  );
}
