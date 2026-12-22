
import React, { useState } from 'react';
import VideoPlayer from './VideoPlayer.jsx';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('3D');
  const [duration, setDuration] = useState('30 segundos');
  const [message, setMessage] = useState('');
  const [scenes, setScenes] = useState([
    { id: 1, name: 'Cena 1' }
  ]);

  const panel = {
    background: '#11182b',
    border: '1px solid #26334d',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16
  };

  const button = {
    background: '#263858',
    color: 'white',
    border: 0,
    padding: 12,
    borderRadius: 8,
    cursor: 'pointer'
  };

  function addScene() {
    setScenes([
      ...scenes,
      { id: Date.now(), name: `Cena ${scenes.length + 1}` }
    ]);
  }

  function saveProject() {
    const project = {
      prompt,
      style,
      duration,
      scenes
    };

    const file = new Blob(
      [JSON.stringify(project, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'projeto-estudio-ia.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  function generate() {
    if (!prompt.trim()) {
      setMessage('Digite uma descrição para o vídeo.');
      return;
    }

    setMessage('Prévia animada pronta! A geração final ainda precisa do servidor de renderização.');
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#080b18',
      color: 'white',
      fontFamily: 'Arial, sans-serif',
      padding: 16
    }}>

      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 24
      }}>
        <div>
          <h1 style={{ color: '#8b9cff', margin: 0 }}>
            ✨ ESTÚDIO IA
          </h1>
          <p style={{ color: '#9ba9c5' }}>
            Seu estúdio profissional de vídeos
          </p>
        </div>

        <button style={button} onClick={saveProject}>
          💾 Salvar projeto
        </button>
      </header>

      <section style={panel}>
        <h2>🎬 Criar vídeo</h2>

        <label>Descreva o vídeo que deseja criar</label>

        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="Descreva seu vídeo aqui..."
          style={{
            display: 'block',
            width: '100%',
            minHeight: 110,
            marginTop: 10,
            padding: 12,
            borderRadius: 8,
            background: '#080f20',
            color: 'white',
            border: '1px solid #34435f'
          }}
        />

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))',
          gap: 12,
          marginTop: 16
        }}>
          <div>
            <label>Estilo do vídeo</label>
            <select
              value={style}
              onChange={e => setStyle(e.target.value)}
              style={selectStyle}
            >
              <option>3D</option>
              <option>2D</option>
              <option>Realista</option>
              <option>Animação</option>
            </select>
          </div>

          <div>
            <label>Duração</label>
            <select
              value={duration}
              onChange={e => setDuration(e.target.value)}
              style={selectStyle}
            >
              <option>15 segundos</option>
              <option>30 segundos</option>
              <option>1 minuto</option>
              <option>3 minutos</option>
              <option>5 minutos</option>
            </select>
          </div>
        </div>

        <button
          onClick={generate}
          style={{
            ...button,
            width: '100%',
            marginTop: 18,
            background: '#6655e8',
            fontWeight: 'bold'
          }}
        >
          ✨ Preparar vídeo
        </button>

        {message && (
          <p style={{ color: '#a9baff' }}>{message}</p>
        )}
      </section>

      <section style={panel}>
        <h2>🖥️ Prévia animada</h2>

        <VideoPlayer
          title={prompt || 'Meu vídeo criado no Estúdio IA'}
          background="#101a35"
        />

        <p style={{ color: '#9ba9c5', fontSize: 13 }}>
          Prévia de composição em 1080p.
        </p>
      </section>

      <section style={panel}>
        <h2>🎞️ Cenas</h2>

        {scenes.map(scene => (
          <div
            key={scene.id}
            style={{
              background: '#1a2740',
              padding: 12,
              borderRadius: 8,
              marginBottom: 8
            }}
          >
            {scene.name}
          </div>
        ))}

        <button style={button} onClick={addScene}>
          + Adicionar cena
        </button>
      </section>

      <section style={panel}>
        <h2>⚙️ Configurações</h2>
        <p>Resolução desejada: 1920 × 1080</p>
        <p>Formato: 16:9</p>
        <p>Estilo: {style}</p>
        <p>Duração escolhida: {duration}</p>
      </section>

      <footer style={{
        textAlign: 'center',
        color: '#7886a3',
        padding: 20
      }}>
        ESTÚDIO IA — Criatividade sem limites
      </footer>
    </div>
  );
}

const selectStyle = {
  display: 'block',
  width: '100%',
  padding: 11,
  marginTop: 8,
  borderRadius: 8,
  background: '#080f20',
  color: 'white',
  border: '1px solid #34435f'
};
