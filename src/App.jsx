
import React, { useState, useEffect } from 'react';
import CharacterCreator from './CharacterCreator.jsx';
import VideoComposition from './VideoComposition.jsx';

export default function App() {
  const [aba, setAba] = useState('inicio');
  const [personagens, setPersonagens] = useState([]);
  const [personagemSelecionado, setPersonagemSelecionado] = useState(null);
  const [titulo, setTitulo] = useState('Meu primeiro vídeo');
  const [descricao, setDescricao] = useState('');
  const [estilo, setEstilo] = useState('3D');
  const [duracao, setDuracao] = useState('30 segundos');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    const salvos = JSON.parse(
      localStorage.getItem('estudio-personagens') || '[]'
    );
    setPersonagens(salvos);
  }, []);

  function salvarPersonagem(novo) {
    setPersonagens(prev => {
      const atualizados = [...prev.filter(p => p.id !== novo.id), novo];
      localStorage.setItem(
        'estudio-personagens',
        JSON.stringify(atualizados)
      );
      return atualizados;
    });
    setPersonagemSelecionado(novo);
    setMensagem('Personagem salvo com sucesso!');
  }

  function excluirPersonagem(id) {
    const atualizados = personagens.filter(p => p.id !== id);
    setPersonagens(atualizados);
    localStorage.setItem(
      'estudio-personagens',
      JSON.stringify(atualizados)
    );
    if (personagemSelecionado?.id === id) {
      setPersonagemSelecionado(null);
    }
  }

  function criarProjeto() {
    const projeto = {
      titulo,
      descricao,
      estilo,
      duracao,
      personagem: personagemSelecionado,
      data: new Date().toISOString()
    };

    localStorage.setItem(
      'estudio-projeto-atual',
      JSON.stringify(projeto)
    );

    setMensagem('Projeto salvo no navegador!');
  }

  const botao = (ativo = false) => ({
    padding: '13px 17px',
    border: '1px solid #344365',
    borderRadius: 10,
    background: ativo ? '#7055e9' : '#1a2540',
    color: 'white',
    cursor: 'pointer',
    fontWeight: 'bold'
  });

  const campo = {
    width: '100%',
    boxSizing: 'border-box',
    padding: 13,
    borderRadius: 9,
    border: '1px solid #405078',
    background: '#111a30',
    color: 'white',
    margin: '8px 0 17px',
    fontSize: 16
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0b1020',
      color: 'white',
      fontFamily: 'Arial, sans-serif'
    }}>
      <header style={{
        padding: 20,
        background: '#151e35',
        borderBottom: '1px solid #303c5c'
      }}>
        <h1 style={{ margin: 0 }}>🎬 ESTÚDIO IA</h1>
        <p style={{ color: '#aab8d5' }}>
          Seu estúdio de criação de vídeos
        </p>

        <nav style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8
        }}>
          {[
            ['inicio', '🏠 Início'],
            ['personagens', '🎭 Personagens'],
            ['projeto', '🎬 Criar vídeo'],
            ['previa', '▶️ Prévia']
          ].map(([id, nome]) => (
            <button
              key={id}
              style={botao(aba === id)}
              onClick={() => setAba(id)}
            >
              {nome}
            </button>
          ))}
        </nav>
      </header>

      <main style={{
        maxWidth: 1100,
        margin: 'auto',
        padding: 20
      }}>
        {mensagem && (
          <div style={{
            padding: 12,
            background: '#174b38',
            borderRadius: 9,
            marginBottom: 18
          }}>
            {mensagem}
            <button
              onClick={() => setMensagem('')}
              style={{ ...botao(), float: 'right', padding: 5 }}
            >
              Fechar
            </button>
          </div>
        )}

        {aba === 'inicio' && (
          <section>
            <h2>Bem-vindo ao seu estúdio!</h2>
            <p>
              Crie personagens, organize seus projetos e prepare
              seus vídeos em um só lugar.
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))',
              gap: 15
            }}>
              {[
                ['🎭', 'Personagens', personagens.length],
                ['🎬', 'Projetos', 'Criação de vídeos'],
                ['💾', 'Armazenamento', 'Neste navegador']
              ].map(([icone, nome, valor]) => (
                <div key={nome} style={{
                  padding: 22,
                  background: '#18233d',
                  borderRadius: 15
                }}>
                  <h2>{icone} {nome}</h2>
                  <p>{valor}</p>
                </div>
              ))}
            </div>

            <button
              style={botao(true)}
              onClick={() => setAba('projeto')}
            >
              Começar a criar vídeo
            </button>
          </section>
        )}

        {aba === 'personagens' && (
          <section>
            <h2>🎭 Seus personagens</h2>

            <button
              style={botao(true)}
              onClick={() => setAba('criar-personagem')}
            >
              + Criar personagem
            </button>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
              gap: 15,
              marginTop: 20
            }}>
              {personagens.map(p => (
                <div key={p.id} style={{
                  background: '#192440',
                  padding: 17,
                  borderRadius: 13
                }}>
                  <h3>{p.name}</h3>
                  <p>{p.style} • {p.outfit}</p>

                  <button
                    style={botao(true)}
                    onClick={() => {
                      setPersonagemSelecionado(p);
                      setAba('projeto');
                    }}
                  >
                    Usar no vídeo
                  </button>

                  <button
                    style={botao()}
                    onClick={() => excluirPersonagem(p.id)}
                  >
                    Excluir
                  </button>
                </div>
              ))}
            </div>

            {personagens.length === 0 && (
              <p>Você ainda não salvou personagens.</p>
            )}
          </section>
        )}

        {aba === 'criar-personagem' && (
          <CharacterCreator onSave={salvarPersonagem} />
        )}

        {aba === 'projeto' && (
          <section>
            <h2>🎬 Criar novo vídeo</h2>

            <label>Título do vídeo</label>
            <input
              style={campo}
              value={titulo}
              onChange={e => setTitulo(e.target.value)}
            />

            <label>Descrição da história</label>
            <textarea
              style={{ ...campo, minHeight: 120 }}
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
              placeholder="Descreva o que acontece no vídeo..."
            />

            <label>Estilo visual</label>
            <select
              style={campo}
              value={estilo}
              onChange={e => setEstilo(e.target.value)}
            >
              <option>3D</option>
              <option>2D</option>
              <option>Anime</option>
              <option>Cartoon</option>
            </select>

            <label>Duração desejada</label>
            <select
              style={campo}
              value={duracao}
              onChange={e => setDuracao(e.target.value)}
            >
              <option>15 segundos</option>
              <option>30 segundos</option>
              <option>1 minuto</option>
              <option>3 minutos</option>
              <option>5 minutos</option>
            </select>

            <label>Personagem</label>
            <select
              style={campo}
              value={personagemSelecionado?.id || ''}
              onChange={e => {
                const p = personagens.find(
                  item => item.id === e.target.value
                );
                setPersonagemSelecionado(p || null);
              }}
            >
              <option value="">Nenhum personagem</option>
              {personagens.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <button
              style={botao(true)}
              onClick={criarProjeto}
            >
              💾 Salvar projeto
            </button>

            <button
              style={botao()}
              onClick={() => setAba('previa')}
            >
              ▶️ Abrir prévia
            </button>
          </section>
        )}

        {aba === 'previa' && (
          <section>
            <h2>▶️ Prévia do vídeo</h2>

            <div style={{
              aspectRatio: '16 / 9',
              overflow: 'hidden',
              borderRadius: 14,
              background: '#18233d'
            }}>
              <VideoComposition
                title={titulo}
                background="#18233d"
                characters={personagemSelecionado
                  ? [personagemSelecionado]
                  : []
                }
                scenes={descricao
                  ? [{ name: titulo, description: descricao }]
                  : []
                }
              />
            </div>

            <button
              style={botao()}
              onClick={() => setAba('projeto')}
            >
              Voltar ao editor
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
