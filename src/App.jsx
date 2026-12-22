
import React, { useState, useEffect } from 'react';
import { Player } from '@remotion/player';
import CharacterCreator from './CharacterCreator.jsx';
import VideoComposition from './VideoComposition.jsx';
import { generateStory } from './storyEngine.js';

export default function App() {
  const [aba, setAba] = useState('inicio');
  const [personagens, setPersonagens] = useState([]);
  const [titulo, setTitulo] = useState('Minha primeira aventura');
  const [ideia, setIdeia] = useState('');
  const [genero, setGenero] = useState('Aventura');
  const [quantidadeCenas, setQuantidadeCenas] = useState(5);
  const [fundo, setFundo] = useState('#101a35');
  const [duracao, setDuracao] = useState(10);
  const [cenas, setCenas] = useState([]);
  const [mensagem, setMensagem] = useState('');
  const [gerando, setGerando] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');

  useEffect(() => {
    try {
      const salvos = JSON.parse(
        localStorage.getItem('estudio-personagens') || '[]'
      );
      setPersonagens(salvos);
    } catch {
      setPersonagens([]);
    }
  }, []);

  function salvarPersonagem(personagem) {
    const atualizados = [...personagens, personagem];
    setPersonagens(atualizados);

    localStorage.setItem(
      'estudio-personagens',
      JSON.stringify(atualizados)
    );

    setAba('personagens');
  }

  function criarHistoria() {
    if (personagens.length === 0) {
      setMensagem('Crie pelo menos um personagem primeiro.');
      return;
    }

    const historia = generateStory({
      idea: ideia,
      characters: personagens,
      genre: genero,
      sceneCount: quantidadeCenas
    });

    setTitulo(historia.title);
    setCenas(historia.scenes);
    setDuracao(historia.scenes.length * 5);
    setVideoUrl('');

    setMensagem(
      `Sua história foi criada com ${historia.scenes.length} cenas!`
    );
  }

  async function gerarVideo() {
    if (cenas.length === 0) {
      setMensagem('Crie uma história antes de gerar o vídeo.');
      return;
    }

    setGerando(true);
    setMensagem('Preparando seu vídeo...');
    setVideoUrl('');

    try {
      const resposta = await fetch('/api/render', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: titulo,
          background: fundo,
          durationInSeconds: duracao,
          characters: personagens,
          scenes: cenas,
          audio: null
        })
      });

      const dados = await resposta.json();

      if (!resposta.ok || !dados.sucesso) {
        throw new Error(dados.mensagem || 'Erro ao gerar vídeo.');
      }

      setVideoUrl(dados.videoUrl);
      setMensagem('Seu vídeo foi criado com sucesso!');
    } catch (erro) {
      setMensagem(
        erro.message === 'Failed to fetch'
          ? 'Não foi possível conectar ao servidor. Confira se ele está online.'
          : erro.message
      );
    } finally {
      setGerando(false);
    }
  }

  const inputStyle = {
    display: 'block',
    width: '100%',
    padding: 12,
    margin: '10px 0 18px',
    boxSizing: 'border-box',
    borderRadius: 8,
    border: '1px solid #394565',
    background: '#18223b',
    color: 'white'
  };

  const buttonStyle = {
    padding: 13,
    border: 0,
    borderRadius: 10,
    background: '#7547ff',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer'
  };

  return (
    <main style={{
      minHeight: '100vh',
      background: '#080d1c',
      color: 'white',
      fontFamily: 'Arial, sans-serif',
      padding: 20
    }}>
      <header style={{ textAlign: 'center', marginBottom: 25 }}>
        <h1>🎬 Estúdio IA</h1>
        <p>Seu estúdio de criação de vídeos</p>
      </header>

      <nav style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8,
        justifyContent: 'center',
        marginBottom: 25
      }}>
        {[
          ['inicio', 'Início'],
          ['personagens', 'Personagens'],
          ['criar', 'Criar personagem'],
          ['projeto', 'Criar história'],
          ['previa', 'Prévia do vídeo']
        ].map(([id, nome]) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            style={{
              ...buttonStyle,
              background: aba === id ? '#7547ff' : '#202943'
            }}
          >
            {nome}
          </button>
        ))}
      </nav>

      {aba === 'inicio' && (
        <section style={{ textAlign: 'center' }}>
          <h2>Bem-vindo ao Estúdio IA!</h2>
          <p>
            Crie personagens, invente histórias e transforme tudo em vídeo.
          </p>
          <button
            style={buttonStyle}
            onClick={() => setAba('projeto')}
          >
            Começar uma história
          </button>
        </section>
      )}

      {aba === 'criar' && (
        <CharacterCreator onSave={salvarPersonagem} />
      )}

      {aba === 'personagens' && (
        <section>
          <h2>Meus personagens</h2>

          {personagens.length === 0 ? (
            <p>Você ainda não criou personagens.</p>
          ) : (
            personagens.map((p, i) => (
              <article key={p.id || i} style={{
                background: '#18223b',
                padding: 15,
                borderRadius: 12,
                marginBottom: 10
              }}>
                <h3>{p.name || 'Personagem sem nome'}</h3>
                <p>{p.description || 'Sem descrição'}</p>
                <p>Estilo: {p.style || 'Não informado'}</p>
              </article>
            ))
          )}

          <button
            style={buttonStyle}
            onClick={() => setAba('criar')}
          >
            Adicionar personagem
          </button>
        </section>
      )}

      {aba === 'projeto' && (
        <section style={{ maxWidth: 650, margin: 'auto' }}>
          <h2>📖 Criador de histórias</h2>
          <p>Prepare sua história e escolha como será o vídeo.</p>

          <label>Qual é a história?</label>
          <textarea
            value={ideia}
            onChange={e => setIdeia(e.target.value)}
            placeholder="Exemplo: Um menino encontra um dragão mágico..."
            rows={4}
            style={inputStyle}
          />

          <label>Gênero da história</label>
          <select
            value={genero}
            onChange={e => setGenero(e.target.value)}
            style={inputStyle}
          >
            <option>Aventura</option>
            <option>Comédia</option>
            <option>Fantasia</option>
            <option>Drama</option>
            <option>Terror</option>
            <option>Romance</option>
          </select>

          <label>Quantidade de cenas</label>
          <select
            value={quantidadeCenas}
            onChange={e => setQuantidadeCenas(Number(e.target.value))}
            style={inputStyle}
          >
            <option value={5}>5 cenas — vídeo de 25 segundos</option>
            <option value={8}>8 cenas — vídeo de 40 segundos</option>
            <option value={10}>10 cenas — vídeo de 50 segundos</option>
          </select>

          <label>Título do vídeo</label>
          <input
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            style={inputStyle}
          />

          <label>Cor de fundo padrão</label>
          <input
            type="color"
            value={fundo}
            onChange={e => setFundo(e.target.value)}
          />

          <p>Personagens disponíveis: {personagens.length}</p>

          {personagens.length === 0 && (
            <button
              style={buttonStyle}
              onClick={() => setAba('criar')}
            >
              Criar primeiro personagem
            </button>
          )}

          <button
            onClick={criarHistoria}
            style={{
              ...buttonStyle,
              display: 'block',
              width: '100%',
              marginTop: 20
            }}
          >
            ✨ Criar história e cenas
          </button>

          {cenas.length > 0 && (
            <section style={{ marginTop: 25 }}>
              <h2>🎬 Cenas da história</h2>

              {cenas.map((cena, index) => (
                <article key={cena.id} style={{
                  background: '#18223b',
                  padding: 16,
                  borderRadius: 12,
                  marginBottom: 12,
                  borderLeft: `5px solid ${cena.background}`
                }}>
                  <h3>{index + 1}. {cena.name}</h3>
                  <p>{cena.description}</p>
                  <p style={{ color: '#c4b5fd' }}>
                    💬 {cena.dialogue}
                  </p>
                  <p style={{ color: '#a98cff' }}>
                    Ação: {cena.action}
                  </p>
                  <small>5 segundos de duração</small>
                </article>
              ))}

              <p>Duração total: {duracao} segundos</p>

              <button
                style={{ ...buttonStyle, width: '100%' }}
                onClick={() => setAba('previa')}
              >
                Assistir prévia
              </button>

              <button
                onClick={gerarVideo}
                disabled={gerando}
                style={{
                  ...buttonStyle,
                  display: 'block',
                  width: '100%',
                  marginTop: 12,
                  background: gerando ? '#555' : '#7547ff'
                }}
              >
                {gerando ? 'Gerando vídeo...' : '🎥 Exportar vídeo MP4'}
              </button>
            </section>
          )}

          {mensagem && <p>{mensagem}</p>}

          {videoUrl && (
            <p>
              <a
                href={videoUrl}
                target="_blank"
                rel="noreferrer"
                style={{ color: '#a98cff' }}
              >
                Abrir ou baixar meu vídeo
              </a>
            </p>
          )}
        </section>
      )}

      {aba === 'previa' && (
        <section>
          <h2>Prévia do vídeo</h2>

          {cenas.length === 0 ? (
            <p>Crie uma história primeiro.</p>
          ) : (
            <div style={{
              width: '100%',
              maxWidth: 900,
              margin: 'auto',
              overflow: 'hidden',
              borderRadius: 12
            }}>
              <Player
                component={VideoComposition}
                durationInFrames={duracao * 30}
                compositionWidth={1920}
                compositionHeight={1080}
                fps={30}
                inputProps={{
                  title: titulo,
                  background: fundo,
                  characters: personagens,
                  scenes: cenas,
                  audio: null
                }}
                style={{ width: '100%' }}
                controls
              />
            </div>
          )}

          <button
            style={{ ...buttonStyle, marginTop: 20 }}
            onClick={() => setAba('projeto')}
          >
            Voltar ao projeto
          </button>
        </section>
      )}
    </main>
  );
}
