
import React, { useState } from 'react';
import VideoPlayer from './VideoPlayer.jsx';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('3D');
  const [duration, setDuration] = useState('30 segundos');
  const [message, setMessage] = useState('');

  const [characters, setCharacters] = useState([]);
  const [characterName, setCharacterName] = useState('');
  const [characterDescription, setCharacterDescription] = useState('');
  const [characterPhoto, setCharacterPhoto] = useState('');

  const [scenes, setScenes] = useState([
    { id: 1, name: 'Cena 1', description: '' }
  ]);

  const [sceneName, setSceneName] = useState('');
  const [sceneDescription, setSceneDescription] = useState('');
  const [background, setBackground] = useState('#101a35');

  const panel = {
    background: '#11182b',
    border: '1px solid #26334d',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16
  };

  const field = {
    width: '100%',
    padding: 12,
    marginTop: 8,
    marginBottom: 12,
    borderRadius: 8,
    background: '#080f20',
    color: 'white',
    border: '1px solid #34435f'
  };

  const button = {
    background: '#263858',
    color: 'white',
    border: 0,
    padding: 12,
    borderRadius: 8,
    cursor: 'pointer'
  };

  function readPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage('Escolha um arquivo de imagem.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setCharacterPhoto(reader.result);
    };

    reader.readAsDataURL(file);
  }

  function addCharacter() {
    if (!characterName.trim()) {
      setMessage('Digite o nome do personagem.');
      return;
    }

    setCharacters([
      ...characters,
      {
        id: Date.now(),
        name: characterName,
        description: characterDescription,
        photo: characterPhoto
      }
    ]);

    setCharacterName('');
    setCharacterDescription('');
    setCharacterPhoto('');
    setMessage('Personagem adicionado à biblioteca!');
  }

  function removeCharacter(id) {
    setCharacters(characters.filter(item => item.id !== id));
  }

  function addScene() {
    if (!sceneName.trim()) {
      setMessage('Digite o nome da cena.');
      return;
    }

    setScenes([
      ...scenes,
      {
        id: Date.now(),
        name: sceneName,
        description: sceneDescription
      }
    ]);

    setSceneName('');
    setSceneDescription('');
    setMessage('Cena adicionada!');
  }

  function removeScene(id) {
    setScenes(scenes.filter(scene => scene.id !== id));
  }

  function saveProject() {
    const project = {
      prompt,
      style,
      duration,
      background,
      characters,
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
    setMessage('Projeto exportado!');
  }

  function generate() {
    if (!prompt.trim()) {
      setMessage('Descreva o vídeo primeiro.');
      return;
    }

    setMessage(
      'Descrição preparada! A geração final ainda precisa da integração do motor de vídeo.'
    );
  }

  return (
    <main style={{
      minHeight: '100vh',
      background: '#080b18',
      color: 'white',
      fontFamily: 'Arial, sans-serif',
      padding: 16
    }}>

      <header style={{ marginBottom: 24 }}>
        <h1 style={{ color: '#8b9cff' }}>✨ ESTÚDIO IA</h1>
        <p style={{ color: '#9ba9c5' }}>
          Seu estúdio de criação de vídeos 2D e 3D
        </p>

        <button style={button} onClick={saveProject}>
          💾 Exportar projeto
        </button>
      </header>

      <section style={panel}>
        <h2>🎬 Criar vídeo</h2>

        <label>Descreva seu vídeo</label>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="Conte como você quer que seja seu vídeo..."
          style={{ ...field, minHeight: 110 }}
        />

        <label>Estilo</label>
        <select
          value={style}
          onChange={e => setStyle(e.target.value)}
          style={field}
        >
          <option>3D</option>
          <option>2D</option>
          <option>Realista</option>
          <option>Animação</option>
        </select>

        <label>Duração</label>
        <select
          value={duration}
          onChange={e => setDuration(e.target.value)}
          style={field}
        >
          <option>15 segundos</option>
          <option>30 segundos</option>
          <option>60 segundos</option>
          <option>2 minutos</option>
          <option>5 minutos</option>
        </select>

        <button
          onClick={generate}
          style={{
            ...button,
            width: '100%',
            background: '#6655e8'
          }}
        >
          ✨ Preparar vídeo
        </button>
      </section>

      <section style={panel}>
        <h2>🧍 Criar personagens</h2>

        <label>Nome do personagem</label>
        <input
          value={characterName}
          onChange={e => setCharacterName(e.target.value)}
          placeholder="Ex.: Lucas"
          style={field}
        />

        <label>Descrição física e aparência</label>
        <textarea
          value={characterDescription}
          onChange={e => setCharacterDescription(e.target.value)}
          placeholder="Cabelo, roupa, idade visual, aparência..."
          style={{ ...field, minHeight: 90 }}
        />

        <label>Foto de referência (opcional)</label>
        <input
          type="file"
          accept="image/*"
          onChange={readPhoto}
          style={field}
        />

        {characterPhoto && (
          <img
            src={characterPhoto}
            alt="Referência do personagem"
            style={{
              width: 130,
              height: 130,
              objectFit: 'cover',
              borderRadius: 12,
              marginBottom: 12
            }}
          />
        )}

        <button
          onClick={addCharacter}
          style={{ ...button, width: '100%' }}
        >
          + Adicionar personagem
        </button>

        <h3>📚 Biblioteca de personagens</h3>

        {characters.length === 0 && (
          <p style={{ color: '#9ba9c5' }}>
            Seus personagens aparecerão aqui.
          </p>
        )}

        {characters.map(character => (
          <div
            key={character.id}
            style={{
              background: '#1a2740',
              padding: 12,
              borderRadius: 10,
              marginBottom: 10
            }}
          >
            {character.photo && (
              <img
                src={character.photo}
                alt={character.name}
                style={{
                  width: 90,
                  height: 90,
                  objectFit: 'cover',
                  borderRadius: 8
                }}
              />
            )}

            <h3>{character.name}</h3>
            <p>{character.description}</p>

            <button
              style={button}
              onClick={() => removeCharacter(character.id)}
            >
              Excluir
            </button>
          </div>
        ))}
      </section>

      <section style={panel}>
        <h2>🌎 Criar cenários</h2>

        <label>Nome do cenário</label>
        <input
          value={sceneName}
          onChange={e => setSceneName(e.target.value)}
          placeholder="Ex.: Cidade futurista"
          style={field}
        />

        <label>Descrição do cenário</label>
        <textarea
          value={sceneDescription}
          onChange={e => setSceneDescription(e.target.value)}
          placeholder="Descreva o ambiente, iluminação e objetos..."
          style={{ ...field, minHeight: 90 }}
        />

        <label>Cor de fundo</label>
        <input
          type="color"
          value={background}
          onChange={e => setBackground(e.target.value)}
          style={{ ...field, height: 55 }}
        />

        <button
          onClick={addScene}
          style={{ ...button, width: '100%' }}
        >
          + Adicionar cenário
        </button>

        <h3>🎞️ Cenas do projeto</h3>

        {scenes.map((scene, index) => (
          <div
            key={scene.id}
            style={{
              background: '#1a2740',
              padding: 12,
              borderRadius: 10,
              marginBottom: 10
            }}
          >
            <strong>{index + 1}. {scene.name}</strong>
            <p>{scene.description}</p>

            <button
              style={button}
              onClick={() => removeScene(scene.id)}
            >
              Excluir cena
            </button>
          </div>
        ))}
      </section>

      <section style={panel}>
        <h2>🖥️ Prévia do vídeo</h2>

        <VideoPlayer
          title={prompt || 'Meu vídeo criado no Estúdio IA'}
          background={background}
        />
      </section>

      {message && (
        <section style={panel}>
          <p style={{ color: '#a9baff' }}>{message}</p>
        </section>
      )}

      <footer style={{
        textAlign: 'center',
        color: '#7886a3',
        padding: 20
      }}>
        ESTÚDIO IA
      </footer>
    </main>
  );
}
