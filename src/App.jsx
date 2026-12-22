
import React, { useState } from 'react';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('3D');
  const [duration, setDuration] = useState('30 segundos');
  const [scenes, setScenes] = useState([
    { id: 1, name: 'Cena 1', duration: '00:10' }
  ]);
  const [selected, setSelected] = useState(1);
  const [message, setMessage] = useState('');

  function addScene() {
    const id = Date.now();
    setScenes([...scenes, {
      id,
      name: `Cena ${scenes.length + 1}`,
      duration: '00:10'
    }]);
    setSelected(id);
  }

  function saveProject() {
    const project = {
      name: 'Meu projeto',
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
    link.download = 'meu-projeto-estudio-ia.json';
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Projeto salvo!');
  }

  function generate() {
    if (!prompt.trim()) {
      setMessage('Digite uma descrição para o vídeo.');
      return;
    }

    setMessage('Interface pronta. O motor de geração ainda precisa ser conectado.');
  }

  const panel = {
    background: '#11182b',
    border: '1px solid #26334d',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14
  };

  const button = {
    background: '#263858',
    color: 'white',
    border: 0,
    padding: '11px 15px',
    borderRadius: 8,
    cursor: 'pointer'
  };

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
        marginBottom: 20
      }}>
        <div>
          <h1 style={{ margin: 0, color: '#8b9cff' }}>
            ✨ ESTÚDIO IA
          </h1>
          <small style={{ color: '#9ba9c5' }}>
            Editor de vídeos 2D e 3D
          </small>
        </div>
        <button style={button} onClick={saveProject}>
          💾 Salvar projeto
        </button>
      </header>

      <div style={panel}>
        <h2>🎬 Criar vídeo</h2>
        <label>Descreva o vídeo que deseja criar</label>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="Ex: Um personagem 3D caminhando por uma cidade futurista..."
          style={{
            display: 'block',
            width: '100%',
            minHeight: 110,
            marginTop: 10,
            padding: 12,
            borderRadius: 8,
            background: '#080f20',
            color: 'white',
            border: '1px solid #34435f',
            resize: 'vertical'
          }}
        />

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))',
          gap: 12,
          marginTop: 16
        }}>
          <div>
            <label>Estilo</label>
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
              <option>Personalizada</option>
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
            fontWeight: 'bold',
            fontSize: 16
          }}
        >
          ✨ Preparar geração
        </button>

        {message && (
          <p style={{ color: '#a9baff' }}>{message}</p>
        )}
      </div>

      <div style={panel}>
        <h2>🖥️ Prévia do vídeo</h2>
        <div style={{
          background: '#050812',
          border: '1px solid #34435f',
          borderRadius: 10,
          minHeight: 220,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 20,
          color: '#8290ad'
        }}>
          <div>
            <div style={{ fontSize: 42 }}>▶️</div>
            <p>A prévia do seu vídeo aparecerá aqui.</p>
            <small>Área de visualização do projeto</small>
          </div>
        </div>
      </div>

      <div style={panel}>
        <h2>🎞️ Cenas do projeto</h2>
        {scenes.map(scene => (
          <button
            key={scene.id}
            onClick={() => setSelected(scene.id)}
            style={{
              ...button,
              display: 'block',
              width: '100%',
              textAlign: 'left',
              marginBottom: 8,
              background: selected === scene.id ? '#5144b8' : '#1a2740'
            }}
          >
            {scene.name} — {scene.duration}
          </button>
        ))}
        <button onClick={addScene} style={button}>
          + Adicionar cena
        </button>
      </div>

      <div style={panel}>
        <h2>⚙️ Configurações</h2>
        <p>Formato: 16:9</p>
        <p>Qualidade desejada: 1080p Full HD</p>
        <p>Estilo selecionado: {style}</p>
        <p>Duração selecionada: {duration}</p>
      </div>

      <footer style={{
        textAlign: 'center',
        color: '#7886a3',
        padding: 15
      }}>
        ESTÚDIO IA — Seu espaço de criação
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
