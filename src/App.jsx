
import React, { useState, useEffect } from 'react';
import { Player } from '@remotion/player';
import CharacterCreator from './CharacterCreator.jsx';
import VideoComposition from './VideoComposition.jsx';
import { generateStory } from './storyEngine.js';

export default function App() {
  const [aba, setAba] = useState('inicio');
  const [personagens, setPersonagens] = useState([]);
  const [personagensSelecionados, setPersonagensSelecionados] = useState([]);
  const [personagemEditando, setPersonagemEditando] = useState(null);

  const [titulo, setTitulo] = useState('Minha primeira aventura');
  const [ideia, setIdeia] = useState('');
  const [genero, setGenero] = useState('Aventura');
  const [quantidadeCenas, setQuantidadeCenas] = useState(5);
  const [fundo, setFundo] = useState('#101a35');
  const [duracao, setDuracao] = useState(10);
  const [cenas, setCenas] = useState([]);
  const [audioClips, setAudioClips] = useState([]);
  const [voz, setVoz] = useState('pt-BR-FranciscaNeural');

  const [mensagem, setMensagem] = useState('');
  const [gerando, setGerando] = useState(false);
  const [gerandoAudio, setGerandoAudio] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');

  useEffect(() => {
    try {
      const lista = JSON.parse(
        localStorage.getItem('estudio-personagens') || '[]'
      );

      setPersonagens(lista);
      setPersonagensSelecionados(lista.map(p => p.id));
    } catch {
      setPersonagens([]);
      setPersonagensSelecionados([]);
    }
  }, []);

  function atualizarPersonagens(lista) {
    setPersonagens(lista);
    localStorage.setItem(
      'estudio-personagens',
      JSON.stringify(lista)
    );
  }

  function salvarPersonagem(personagem) {
    const lista = personagemEditando
      ? personagens.map(p =>
          p.id === personagemEditando.id
            ? { ...personagem, id: personagemEditando.id }
            : p
        )
      : [...personagens, personagem];

    atualizarPersonagens(lista);

    if (!personagemEditando) {
      setPersonagensSelecionados(atual =>
        [...new Set([...atual, personagem.id])]
      );
    }

    setPersonagemEditando(null);
    setAba('personagens');
    setMensagem('Personagem salvo com sucesso!');
  }

  function excluirPersonagem(id) {
    const confirmar = window.confirm(
      'Deseja realmente excluir este personagem?'
    );

    if (!confirmar) return;

    atualizarPersonagens(personagens.filter(p => p.id !== id));

    setPersonagensSelecionados(atual =>
      atual.filter(item => item !== id)
    );

    setMensagem('Personagem excluído!');
  }

  const personagensDaHistoria = personagens.filter(p =>
    personagensSelecionados.includes(p.id)
  );

  function criarHistoria() {
    if (!personagensDaHistoria.length) {
      setMensagem('Escolha pelo menos um personagem primeiro.');
      return;
    }

    const historia = generateStory({
      idea: ideia,
      characters: personagensDaHistoria,
      genre: genero,
      sceneCount: quantidadeCenas
    });

    setTitulo(historia.title);
    setCenas(historia.scenes);
    setDuracao(historia.scenes.length * 5);
    setAudioClips([]);
    setVideoUrl('');

    setMensagem(
      `História criada com ${historia.scenes.length} cenas e ${personagensDaHistoria.length} personagem(ns)!`
    );
  }

  async function gerarNarracao() {
    if (!cenas.length) {
      setMensagem('Crie uma história primeiro.');
      return;
    }

    const cenasComTexto = cenas
      .map((cena, indice) => ({
        indice,
        texto: [cena.description, cena.dialogue]
          .filter(Boolean)
          .join('. ')
          .trim()
      }))
      .filter(item => item.texto);

    if (!cenasComTexto.length) {
      setMensagem('As cenas não possuem texto para narrar.');
      return;
    }

    setGerandoAudio(true);
    setAudioClips([]);
    setMensagem('Gerando a narração das cenas...');

    try {
      const novosAudios = [];

      for (let i = 0; i < cenasComTexto.length; i++) {
        const item = cenasComTexto[i];

        setMensagem(
          `Gerando voz da cena ${item.indice + 1} de ${cenas.length}...`
        );

        const resposta = await fetch('/api/voz', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            texto: item.texto,
            voz
          })
        });

        const dados = await resposta.json();

        if (!resposta.ok || !dados.sucesso) {
          throw new Error(
            dados.mensagem || `Erro na cena ${item.indice + 1}.`
          );
        }

        novosAudios.push({
          src: `${window.location.origin}${dados.audioUrl}`,
          fromFrame: item.indice * 5 * 30,
          durationInFrames: 5 * 30,
          volume: 1
        });
      }

      setAudioClips(novosAudios);
      setMensagem(
        `Narração pronta! ${novosAudios.length} trechos de áudio gerados. Abra a prévia e aperte play.`
      );
    } catch (erro) {
      setAudioClips([]);
      setMensagem(
        `Não consegui gerar toda a narração: ${erro.message}`
      );
    } finally {
      setGerandoAudio(false);
    }
  }

  async function gerarVideo() {
    if (!cenas.length) {
      setMensagem('Crie uma história primeiro.');
      return;
    }

    if (!personagensDaHistoria.length) {
      setMensagem('Escolha pelo menos um personagem.');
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
          characters: personagensDaHistoria,
          scenes: cenas,
          audioClips
        })
      });

      const dados = await resposta.json();

      if (!resposta.ok || !dados.sucesso) {
        throw new Error(
          dados.mensagem || 'Erro ao gerar vídeo.'
        );
      }

      setVideoUrl(dados.videoUrl);
      setMensagem('Vídeo criado com sucesso!');
    } catch (erro) {
      setMensagem(erro.message);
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

      <header style={{
        textAlign: 'center',
        marginBottom: 25
      }}>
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
        <CharacterCreator
          key={personagemEditando?.id || 'novo'}
          initialCharacter={personagemEditando}
          onSave={salvarPersonagem}
        />
      )}

      {aba === 'personagens' && (
        <section>
          <h2>Meus personagens ({personagens.length})</h2>

          {personagens.length === 0 ? (
            <p>Você ainda não criou personagens.</p>
          ) : (
            personagens.map((p, i) => (
              <article
                key={p.id || i}
                style={{
                  background: '#18223b',
                  padding: 15,
                  borderRadius: 12,
                  marginBottom: 12
                }}
              >
                <h3>{p.name || 'Personagem sem nome'}</h3>
                <p>{p.description || 'Sem descrição'}</p>
                <p>Estilo: {p.style || 'Não informado'}</p>

                <div style={{
                  display: 'flex',
                  gap: 10,
                  flexWrap: 'wrap'
                }}>
                  <button
                    style={buttonStyle}
                    onClick={() => {
                      setPersonagemEditando(p);
                      setAba('criar');
                    }}
                  >
                    ✏️ Editar
                  </button>

                  <button
                    style={{
                      ...buttonStyle,
                      background: '#b83d55'
                    }}
                    onClick={() => excluirPersonagem(p.id)}
                  >
                    🗑️ Excluir
                  </button>
                </div>
              </article>
            ))
          )}

          <button
            style={buttonStyle}
            onClick={() => {
              setPersonagemEditando(null);
              setAba('criar');
            }}
          >
            Adicionar personagem
          </button>
        </section>
      )}

      {aba === 'projeto' && (
        <section style={{
          maxWidth: 650,
          margin: 'auto'
        }}>
          <h2>📖 Criador de histórias</h2>

          <label>Qual é a história?</label>
          <textarea
            value={ideia}
            onChange={e => setIdeia(e.target.value)}
            placeholder="Um menino encontra um dragão mágico..."
            rows={4}
            style={inputStyle}
          />

          <label>Gênero</label>
          <select
            value={genero}
            onChange={e => setGenero(e.target.value)}
            style={inputStyle}
          >
            {[
              'Aventura',
              'Comédia',
              'Fantasia',
              'Drama',
              'Terror',
              'Romance'
            ].map(x => (
              <option key={x}>{x}</option>
            ))}
          </select>

          <label>Quantidade de cenas</label>
          <select
            value={quantidadeCenas}
            onChange={e =>
              setQuantidadeCenas(Number(e.target.value))
            }
            style={inputStyle}
          >
            <option value={5}>5 cenas — 25 segundos</option>
            <option value={8}>8 cenas — 40 segundos</option>
            <option value={10}>10 cenas — 50 segundos</option>
          </select>

          <label>Título do vídeo</label>
          <input
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            style={inputStyle}
          />

          <label>Cor de fundo</label>
          <input
            type="color"
            value={fundo}
            onChange={e => setFundo(e.target.value)}
          />

          <h3>🎭 Escolha os personagens da história</h3>

          {personagens.length === 0 ? (
            <p>
              Você ainda não tem personagens.
              Crie um na aba Personagens.
            </p>
          ) : (
            personagens.map(p => (
              <label
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 12,
                  marginBottom: 8,
                  background: '#18223b',
                  borderRadius: 8,
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={personagensSelecionados.includes(p.id)}
                  onChange={e => {
                    setPersonagensSelecionados(atual =>
                      e.target.checked
                        ? [...new Set([...atual, p.id])]
                        : atual.filter(id => id !== p.id)
                    );
                  }}
                />
                <span>{p.name}</span>
              </label>
            ))
          )}

          <p>
            Personagens escolhidos: {personagensDaHistoria.length}
          </p>

          <button
            style={{
              ...buttonStyle,
              display: 'block',
              width: '100%',
              marginTop: 20
            }}
            onClick={criarHistoria}
          >
            ✨ Criar história e cenas
          </button>

          {cenas.map((cena, i) => (
            <article
              key={cena.id || i}
              style={{
                background: '#18223b',
                padding: 16,
                borderRadius: 12,
                marginTop: 12
              }}
            >
              <h3>{i + 1}. {cena.name}</h3>
              <p>{cena.description}</p>
              <p>💬 {cena.dialogue}</p>
              <p>Ação: {cena.action}</p>
              <small>5 segundos</small>
            </article>
          ))}

          {cenas.length > 0 && (
            <>
              <p>Duração total: {duracao} segundos</p>

              <label>🎙️ Escolha a voz da narração</label>
              <select
                value={voz}
                onChange={e => setVoz(e.target.value)}
                style={inputStyle}
                disabled={gerandoAudio}
              >
                <option value="pt-BR-FranciscaNeural">
                  Francisca — voz feminina
                </option>
                <option value="pt-BR-AntonioNeural">
                  Antonio — voz masculina
                </option>
              </select>

              <button
                style={{
                  ...buttonStyle,
                  display: 'block',
                  width: '100%',
                  marginBottom: 12,
                  background: '#168b73'
                }}
                disabled={gerandoAudio}
                onClick={gerarNarracao}
              >
                {gerandoAudio
                  ? '🎙️ Gerando narração...'
                  : audioClips.length
                    ? '🔄 Gerar narração novamente'
                    : '🎙️ Gerar narração das cenas'}
              </button>

              {audioClips.length > 0 && (
                <p style={{ color: '#64e6bb' }}>
                  ✓ Narração gerada para {audioClips.length} cenas.
                </p>
              )}

              <button
                style={{
                  ...buttonStyle,
                  width: '100%',
                  marginTop: 8
                }}
                onClick={() => setAba('previa')}
              >
                Assistir prévia
              </button>

              <button
                style={{
                  ...buttonStyle,
                  width: '100%',
                  marginTop: 12
                }}
                disabled={gerando || gerandoAudio}
                onClick={gerarVideo}
              >
                {gerando
                  ? 'Gerando...'
                  : '🎥 Exportar vídeo MP4'}
              </button>
            </>
          )}

          {videoUrl && (
            <p>
              <a
                href={videoUrl}
                target="_blank"
                rel="noreferrer"
              >
                Abrir vídeo
              </a>
            </p>
          )}
        </section>
      )}

      {aba === 'previa' && (
        <section>
          <h2>Prévia do vídeo</h2>

          {!cenas.length ? (
            <p>Crie uma história primeiro.</p>
          ) : (
            <>
              <Player
                component={VideoComposition}
                durationInFrames={duracao * 30}
                compositionWidth={1920}
                compositionHeight={1080}
                fps={30}
                inputProps={{
                  title: titulo,
                  background: fundo,
                  characters: personagensDaHistoria,
                  scenes: cenas,
                  audioClips
                }}
                style={{ width: '100%' }}
                controls
              />

              {audioClips.length === 0 && (
                <p>
                  Ainda não existe narração. Volte ao projeto e gere a voz.
                </p>
              )}

              {audioClips.length > 0 && (
                <p style={{ color: '#64e6bb' }}>
                  ✓ Áudio conectado à prévia. Aperte play para ouvir.
                </p>
              )}
            </>
          )}

          <button
            style={{
              ...buttonStyle,
              marginTop: 20
            }}
            onClick={() => setAba('projeto')}
          >
            Voltar ao projeto
          </button>
        </section>
      )}

      {mensagem && (
        <p style={{ textAlign: 'center' }}>
          {mensagem}
        </p>
      )}
    </main>
  );
}
