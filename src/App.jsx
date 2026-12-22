
import React, { useState } from 'react';
import VideoPlayer from './VideoPlayer.jsx';
import CharacterCreator from './CharacterCreator.jsx';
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
    { id: 1, name: 'Cena 1', description: '', background: '#101a35' }
  ]);

  const [sceneName, setSceneName] = useState('');
  const [sceneDescription, setSceneDescription] = useState('');
  const [background, setBackground] = useState('#101a35');

  const [audio, setAudio] = useState(null);
  const [volume, setVolume] = useState(1);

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

  const durationSeconds = {
    '15 segundos': 15,
    '30 segundos': 30,
    '60 segundos': 60,
    '2 minutos': 120,
    '5 minutos': 300
  }[duration];

  function readPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage('Escolha uma imagem válida.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage('A imagem deve ter no máximo 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setCharacterPhoto(reader.result);
    reader.readAsDataURL(file);
  }

  function readAudio(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const validType = [
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/x-wav',
      'audio/wave',
      'audio/mp4',
      'audio/aac',
      'audio/ogg'
    ].includes(file.type);

    const validExtension = /\.(mp3|wav|m4a|aac|ogg)$/i.test(file.name);

    if (!validType && !validExtension) {
      setMessage('Envie um arquivo MP3, WAV, M4A, AAC ou OGG.');
      return;
    }

    if (file.size > 30 * 1024 * 1024) {
      setMessage('O áudio deve ter no máximo 30 MB.');
      return;
    }

    if (audio?.src) URL.revokeObjectURL(audio.src);

    const src = URL.createObjectURL(file);

    setAudio({
      src,
      name: file.name
    });

    setMessage('Áudio carregado! Ele poderá ser ouvido na prévia.');
    event.target.value = '';
  }

  function removeAudio() {
    if (audio?.src) URL.revokeObjectURL(audio.src);
    setAudio(null);
    setMessage('Áudio removido.');
  }

  function addCharacter() {
    if (!characterName.trim()) {
      setMessage('Digite o nome do personagem.');
      return;
    }

    setCharacters(previous => [
      ...previous,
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
    setMessage('Personagem adicionado!');
  }

  function addScene() {
    if (!sceneName.trim()) {
      setMessage('Digite o nome da cena.');
      return;
    }

    setScenes(previous => [
      ...previous,
      {
        id: Date.now(),
        name: sceneName,
        description: sceneDescription,
        background
      }
    ]);

    setSceneName('');
    setSceneDescription('');
    setMessage('Cena adicionada!');
  }

  function saveProject() {
    const project = {
      prompt,
      style,
      duration,
      background,
      characters,
      scenes,
      audioName: audio?.name || null,
      volume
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

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('Dados do projeto exportados. O arquivo de áudio precisa ser enviado novamente ao reabrir.');
  }

  function generate() {
    if (!prompt.trim()) {
      setMessage('Descreva o vídeo primeiro.');
      return;
    }

    setMessage(
      'Projeto preparado na prévia! A exportação MP4 ainda será conectada.'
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
          Seu estúdio de vídeos 2D e 3D
        </p>

        <button style={button} onClick={saveProject}>
          💾 Salvar projeto
        </button>
      </header>

      <section style={panel}>
        <h2>🎬 Criar vídeo</h2>

        <label>Descrição do vídeo</label>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="Descreva o vídeo que deseja criar..."
          style={{ ...field, minHeight: 100 }}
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
          style={{ ...button, width: '100%', background: '#6655e8' }}
        >
          ✨ Preparar vídeo
        </button>
      </section>

      <section style={panel}>
        <h2>🎵 Música e narração</h2>

        <p style={{ color: '#9ba9c5' }}>
          Envie uma música, narração ou efeito sonoro.
        </p>

        <label>Selecionar arquivo de áudio</label>
        <input
          type="file"
          accept=".mp3,.wav,.m4a,.aac,.ogg,audio/*"
          onChange={readAudio}
          style={field}
        />

        {audio && (
          <div style={{
            background: '#1a2740',
            padding: 12,
            borderRadius: 10
          }}>
            <p>🎧 {audio.name}</p>

            <audio
              controls
              src={audio.src}
              style={{ width: '100%' }}
            />

            <label>Volume: {Math.round(volume * 100)}%</label>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={e => setVolume(Number(e.target.value))}
              style={{ width: '100%', margin: '12px 0' }}
            />

            <button
              style={{ ...button, background: '#a83248' }}
              onClick={removeAudio}
            >
              🗑️ Remover áudio
            </button>
          </div>
        )}

        {!audio && (
          <p style={{ color: '#7886a3' }}>
            Nenhum áudio selecionado.
          </p>
        )}
      </section>

      <section style={panel}>
        <h2>🧍 Personagens</h2>

        <input
          value={characterName}
          onChange={e => setCharacterName(e.target.value)}
          placeholder="Nome do personagem"
          style={field}
        />

        <textarea
          value={characterDescription}
          onChange={e => setCharacterDescription(e.target.value)}
          placeholder="Descreva a aparência do personagem..."
          style={field}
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
            alt="Personagem"
            style={{
              width: 120,
              height: 120,
              objectFit: 'cover',
              borderRadius: 12
            }}
          />
        )}

        <button
          onClick={addCharacter}
          style={{ ...button, width: '100%' }}
        >
          + Adicionar personagem
        </button>

        {characters.map(character => (
          <div key={character.id} style={{
            background: '#1a2740',
            padding: 12,
            borderRadius: 10,
            marginTop: 12
          }}>
            {character.photo && (
              <img
                src={character.photo}
                alt={character.name}
                style={{
                  width: 90,
                  height: 90,
                  objectFit: 'cover'
                }}
              />
            )}

            <h3>{character.name}</h3>
            <p>{character.description}</p>

            <button
              style={button}
              onClick={() => setCharacters(previous =>
                previous.filter(item => item.id !== character.id)
              )}
            >
              Excluir
            </button>
          </div>
        ))}
      </section>

      <section style={panel}>
        <h2>🌎 Cenários e cenas</h2>

        <label>Nome da cena</label>
        <input
          value={sceneName}
          onChange={e => setSceneName(e.target.value)}
          placeholder="Ex.: Floresta mágica"
          style={field}
        />

        <label>Descrição</label>
        <textarea
          value={sceneDescription}
          onChange={e => setSceneDescription(e.target.value)}
          placeholder="Descreva o cenário..."
          style={field}
        />

        <label>Cor de fundo</label>
        <input
          type="color"
          value={background}
          onChange={e => setBackground(e.target.value)}
          style={field}
        />

        <button
          onClick={addScene}
          style={{ ...button, width: '100%' }}
        >
          + Adicionar cena
        </button>

        {scenes.map((scene, index) => (
          <div key={scene.id} style={{
            background: '#1a2740',
            padding: 12,
            borderRadius: 10,
            marginTop: 12
          }}>
            <h3>{index + 1}. {scene.name}</h3>
            <p>{scene.description}</p>

            <button
              style={button}
              onClick={() => setScenes(previous =>
                previous.filter(item => item.id !== scene.id)
              )}
            >
              Excluir cena
            </button>
          </div>
        ))}
      </section>

      <section style={panel}>
        <h2>🖥️ Prévia do vídeo</h2>

        <VideoPlayer
          title={prompt || 'Meu vídeo'}
          background={background}
          characters={characters}
          scenes={scenes}
          durationInSeconds={durationSeconds}
          audio={audio ? {
            src: audio.src,
            volume
          } : null}
        />

        <p style={{ color: '#9ba9c5' }}>
          Duração selecionada: {duration}
        </p>
      </section>

      {message && (
        <p style={{ color: '#a9baff' }}>{message}</p>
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
