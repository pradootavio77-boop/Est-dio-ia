
import React, { useState, useEffect } from 'react';
import { Player } from '@remotion/player';
import CharacterCreator from './CharacterCreator.jsx';
import VideoComposition from './VideoComposition.jsx';

export default function App() {
  const [aba, setAba] = useState('inicio');
  const [personagens, setPersonagens] = useState([]);
  const [titulo, setTitulo] = useState('Meu primeiro vídeo');
  const [fundo, setFundo] = useState('#101a35');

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
          ['projeto', 'Projeto'],
          ['previa', 'Prévia do vídeo']
        ].map(([id, nome]) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            style={{
              padding: '12px 15px',
              borderRadius: 10,
              border: 0,
              background: aba === id ? '#7547ff' : '#202943',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            {nome}
          </button>
        ))}
      </nav>

      {aba === 'inicio' && (
        <section style={{ textAlign: 'center' }}>
          <h2>Bem-vindo ao Estúdio IA!</h2>
          <p>Crie personagens e prepare seus vídeos.</p>
          <button onClick={() => setAba('criar')}>
            Criar meu primeiro personagem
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
        </section>
      )}

      {aba === 'projeto' && (
        <section style={{ maxWidth: 500, margin: 'auto' }}>
          <h2>Configurar vídeo</h2>
          <label>Título do vídeo</label>
          <input
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            style={{
              display: 'block',
              width: '100%',
              padding: 12,
              margin: '10px 0 20px',
              boxSizing: 'border-box'
            }}
          />
          <label>Cor de fundo</label>
          <input
            type="color"
            value={fundo}
            onChange={e => setFundo(e.target.value)}
          />
          <p>Personagens cadastrados: {personagens.length}</p>
          <button onClick={() => setAba('previa')}>
            Ver prévia
          </button>
        </section>
      )}

      {aba === 'previa' && (
        <section>
          <h2>Prévia do vídeo</h2>
          <div style={{
            width: '100%',
            maxWidth: 900,
            margin: 'auto',
            overflow: 'hidden',
            borderRadius: 12
          }}>
            <Player
              component={VideoComposition}
              durationInFrames={900}
              compositionWidth={1920}
              compositionHeight={1080}
              fps={30}
              inputProps={{
                title: titulo,
                background: fundo,
                characters: personagens,
                scenes: [],
                audio: null
              }}
              style={{ width: '100%' }}
              controls
            />
          </div>
        </section>
      )}
    </main>
  );
}
