import React, { useState, useEffect } from 'react';
import { Player } from '@remotion/player';
import CharacterCreator from './CharacterCreator.jsx';
import VideoComposition from './VideoComposition.jsx';
import { generateStory } from './storyEngine.js';
import {
  listarVideos,
  salvarVideo,
  excluirVideo,
  renomearVideo
} from './videoStorage.js';

const FPS = 30;
const DURACAO_MINIMA_CENA = 5;
const LIMITE_TEXTO_AUDIO = 900;
const LARGURA_VIDEO = 1920;
const ALTURA_VIDEO = 1080;

function dividirTexto(texto, limite = LIMITE_TEXTO_AUDIO) {
  const palavras = String(texto || '').trim().split(/\s+/);
  const partes = [];
  let parteAtual = '';

  for (const palavra of palavras) {
    if (!palavra) continue;
    const tentativa = parteAtual ? `${parteAtual} ${palavra}` : palavra;
    if (tentativa.length > limite) {
      if (parteAtual) partes.push(parteAtual);
      parteAtual = palavra;
    } else {
      parteAtual = tentativa;
    }
  }

  if (parteAtual) partes.push(parteAtual);
  return partes;
}

function limparNomeDaFala(texto) {
  return String(texto || '').replace(/^[^:\n]{1,40}:\s*/, '').trim();
}

function medirDuracaoAudio(src) {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    let finalizado = false;

    const limpar = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.src = '';
    };

    const concluir = (erro, duracao) => {
      if (finalizado) return;
      finalizado = true;
      clearTimeout(limite);
      limpar();
      if (erro) reject(erro);
      else resolve(duracao);
    };

    const limite = setTimeout(() => {
      concluir(new Error('Demorou para carregar a duração do áudio.'));
    }, 60000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
        concluir(new Error('Não consegui medir a duração do áudio.'));
        return;
      }
      concluir(null, audio.duration);
    };
    audio.onerror = () => concluir(new Error('Não consegui carregar um dos áudios.'));
    audio.src = src;
    audio.load();
  });
}

function formatarTamanho(bytes = 0) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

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
  const [sceneDurations, setSceneDurations] = useState([]);
  const [audioClips, setAudioClips] = useState([]);
  const [voz, setVoz] = useState('pt-BR-FranciscaNeural');

  const [mensagem, setMensagem] = useState('');
  const [gerando, setGerando] = useState(false);
  const [gerandoAudio, setGerandoAudio] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [videosSalvos, setVideosSalvos] = useState([]);
  const [urlsVideos, setUrlsVideos] = useState({});

  useEffect(() => {
    try {
      const lista = JSON.parse(localStorage.getItem('estudio-personagens') || '[]');
      setPersonagens(lista);
      setPersonagensSelecionados(lista.map(p => p.id));
    } catch {
      setPersonagens([]);
      setPersonagensSelecionados([]);
    }
    carregarVideos();
  }, []);

  useEffect(() => {
    const novasUrls = {};
    videosSalvos.forEach(video => {
      if (video.blob) novasUrls[video.id] = URL.createObjectURL(video.blob);
    });
    setUrlsVideos(novasUrls);
    return () => Object.values(novasUrls).forEach(url => URL.revokeObjectURL(url));
  }, [videosSalvos]);

  async function carregarVideos() {
    try {
      const lista = await listarVideos();
      setVideosSalvos(lista);
    } catch (erro) {
      console.error(erro);
      setMensagem('Não consegui carregar seus vídeos salvos.');
    }
  }

  async function apagarVideo(id) {
    if (!window.confirm('Deseja excluir este vídeo salvo?')) return;
    try {
      await excluirVideo(id);
      await carregarVideos();
      setMensagem('Vídeo excluído da biblioteca.');
    } catch (erro) {
      console.error(erro);
      setMensagem('Não consegui excluir o vídeo.');
    }
  }

  async function mudarNomeVideo(video) {
    const novoTitulo = window.prompt('Digite o novo nome do vídeo:', video.titulo);
    if (!novoTitulo || !novoTitulo.trim()) return;
    try {
      await renomearVideo(video.id, novoTitulo.trim());
      await carregarVideos();
      setMensagem('Nome do vídeo atualizado!');
    } catch (erro) {
      console.error(erro);
      setMensagem('Não consegui renomear o vídeo.');
    }
  }

  function atualizarPersonagens(lista) {
    setPersonagens(lista);
    localStorage.setItem('estudio-personagens', JSON.stringify(lista));
  }

  function salvarPersonagem(personagem) {
    const lista = personagemEditando
      ? personagens.map(p => p.id === personagemEditando.id
          ? { ...personagem, id: personagemEditando.id }
          : p)
      : [...personagens, personagem];

    atualizarPersonagens(lista);
    if (!personagemEditando) {
      setPersonagensSelecionados(atual => [...new Set([...atual, personagem.id])]);
    }
    setPersonagemEditando(null);
    setAba('personagens');
    setMensagem('Personagem salvo com sucesso!');
  }

  function excluirPersonagem(id) {
    if (!window.confirm('Deseja realmente excluir este personagem?')) return;
    atualizarPersonagens(personagens.filter(p => p.id !== id));
    setPersonagensSelecionados(atual => atual.filter(item => item !== id));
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
    const duracoesIniciais = historia.scenes.map(() => DURACAO_MINIMA_CENA);

    setTitulo(historia.title);
    setCenas(historia.scenes);
    setSceneDurations(duracoesIniciais);
    setDuracao(duracoesIniciais.reduce((a, b) => a + b, 0));
    setAudioClips([]);
    setVideoUrl('');
    setMensagem(`História criada com ${historia.scenes.length} cenas e ${personagensDaHistoria.length} personagem(ns)!`);
  }

  async function gerarNarracao() {
    if (!cenas.length) {
      setMensagem('Crie uma história primeiro.');
      return;
    }

    const cenasComTexto = cenas.map((cena, indice) => ({
      indice,
      texto: [cena.description, limparNomeDaFala(cena.dialogue)]
        .filter(Boolean)
        .join('. ')
        .trim()
    }));

    if (!cenasComTexto.some(item => item.texto)) {
      setMensagem('As cenas não possuem texto para narrar.');
      return;
    }

    setGerandoAudio(true);
    setAudioClips([]);
    setMensagem('Preparando a narração completa...');

    try {
      const novosAudios = [];
      const novasDuracoes = [];
      let cursorGeral = 0;

      for (const item of cenasComTexto) {
        const inicioCena = cursorGeral;
        let duracaoTotalDaCena = 0;
        const partes = dividirTexto(item.texto);
        setMensagem(`Preparando cena ${item.indice + 1} de ${cenas.length}...`);

        for (let parteIndex = 0; parteIndex < partes.length; parteIndex++) {
          setMensagem(`Gerando voz da cena ${item.indice + 1}, trecho ${parteIndex + 1} de ${partes.length}...`);
          const resposta = await fetch('/api/voz', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ texto: partes[parteIndex], voz })
          });
          const dados = await resposta.json();
          if (!resposta.ok || !dados.sucesso || !dados.audioUrl) {
            throw new Error(dados.mensagem || `Erro ao gerar o áudio da cena ${item.indice + 1}.`);
          }

          const src = new URL(dados.audioUrl, window.location.origin).href;
          const duracaoAudio = await medirDuracaoAudio(src);
          const framesAudio = Math.max(1, Math.ceil(duracaoAudio * FPS));
          novosAudios.push({
            src,
            fromFrame: cursorGeral,
            durationInFrames: framesAudio,
            volume: 1
          });
          duracaoTotalDaCena += framesAudio / FPS;
          cursorGeral += framesAudio;
        }

        const duracaoCena = Math.max(DURACAO_MINIMA_CENA, duracaoTotalDaCena + 0.5);
        novasDuracoes.push(duracaoCena);
        cursorGeral = inicioCena + Math.ceil(duracaoCena * FPS);
      }

      const duracaoTotal = novasDuracoes.reduce((total, valor) => total + valor, 0);
      setAudioClips(novosAudios);
      setSceneDurations(novasDuracoes);
      setDuracao(duracaoTotal);
      setMensagem(`Narração pronta! ${novosAudios.length} trechos gerados. Duração total: ${Math.ceil(duracaoTotal)} segundos.`);
    } catch (erro) {
      console.error(erro);
      setAudioClips([]);
      setMensagem(`Não consegui gerar toda a narração: ${erro.message}`);
    } finally {
      setGerandoAudio(false);
    }
  }

  const duracaoPreviaFrames = Math.max(
    FPS,
    Math.ceil((sceneDurations.length
      ? sceneDurations.reduce((a, b) => a + b, 0)
      : cenas.length * DURACAO_MINIMA_CENA) * FPS)
  );

  const propsPrevia = {
    title: titulo,
    background: fundo,
    characters: personagensDaHistoria,
    scenes: cenas,
    sceneDurations,
    audioClips
  };

  async function gerarVideo() {
    if (!cenas.length) {
      setMensagem('Crie uma história primeiro.');
      return;
    }
    if (!personagensDaHistoria.length) {
      setMensagem('Escolha pelo menos um personagem.');
      return;
    }
    if (gerandoAudio) {
      setMensagem('Aguarde a narração terminar antes de exportar.');
      return;
    }

    setGerando(true);
    setVideoUrl('');
    setMensagem('Verificando se este navegador consegue criar o MP4...');
    let urlTemporaria = '';

    try {
      const { renderMediaOnWeb, canRenderMediaOnWeb } =
        await import('@remotion/web-renderer');

      const compatibilidade = await canRenderMediaOnWeb({
        container: 'mp4',
        videoCodec: 'h264',
        width: LARGURA_VIDEO,
        height: ALTURA_VIDEO,
        videoBitrate: 'high',
        audioBitrate: 'high'
      });

      if (!compatibilidade.canRender) {
        const motivos = (compatibilidade.issues || [])
          .map(item => item.message)
          .filter(Boolean)
          .join(' ');
        throw new Error(
          `Este navegador ou aparelho não é compatível com a exportação MP4 em Full HD. Tente usar uma versão atualizada do Google Chrome em um aparelho compatível. ${motivos}`
        );
      }

      setMensagem('Renderizando em Full HD neste aparelho. Não feche esta página...');
      const resultado = await renderMediaOnWeb({
        composition: {
          id: 'EstudioIA',
          component: VideoComposition,
          durationInFrames: duracaoPreviaFrames,
          fps: FPS,
          width: LARGURA_VIDEO,
          height: ALTURA_VIDEO
        },
        inputProps: propsPrevia,
        container: 'mp4',
        videoCodec: 'h264',
        audioCodec: 'aac',
        videoBitrate: 'high',
        audioBitrate: 'high',
        pageResponsiveness: 'medium',
        onProgress: ({ progress }) => {
          setMensagem(`Renderizando no seu aparelho: ${Math.round(progress * 100)}%`);
        }
      });

      const blob = await resultado.getBlob();
      if (!blob || blob.size === 0) throw new Error('O navegador terminou a renderização, mas o arquivo ficou vazio.');

      urlTemporaria = URL.createObjectURL(blob);
      setVideoUrl(urlTemporaria);

      try {
        await salvarVideo({
          titulo: titulo || 'Meu vídeo',
          blob,
          data: new Date().toISOString()
        });
        await carregarVideos();
        setMensagem(`Vídeo Full HD criado e salvo em Meus vídeos (${formatarTamanho(blob.size)}).`);
      } catch (erroAoSalvar) {
        console.error(erroAoSalvar);
        setMensagem('O vídeo foi criado, mas não consegui guardá-lo na biblioteca deste aparelho. Baixe o MP4 para não perdê-lo.');
      }
    } catch (erro) {
      console.error(erro);
      setMensagem(`Não consegui exportar o vídeo: ${erro.message || 'erro desconhecido'}`);
      if (urlTemporaria) {
        URL.revokeObjectURL(urlTemporaria);
        setVideoUrl('');
      }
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

  const espacoVideos = videosSalvos.reduce(
    (total, video) => total + (video.blob?.size || 0),
    0
  );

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
          ['previa', 'Prévia do vídeo'],
          ['videos', '📁 Meus vídeos']
        ].map(([id, nome]) => (
          <button
            key={id}
            onClick={() => {
              setAba(id);
              if (id === 'videos') carregarVideos();
            }}
            style={{ ...buttonStyle, background: aba === id ? '#7547ff' : '#202943' }}
          >
            {nome}
          </button>
        ))}
      </nav>

      {mensagem && (
        <p style={{
          background: '#18223b',
          padding: 12,
          borderRadius: 8,
          textAlign: 'center'
        }}>
          {mensagem}
        </p>
      )}

      {aba === 'inicio' && (
        <section style={{ textAlign: 'center' }}>
          <h2>Bem-vindo ao Estúdio IA!</h2>
          <p>Crie personagens, invente histórias e transforme tudo em vídeo.</p>
          <button style={buttonStyle} onClick={() => setAba('projeto')}>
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
          ) : personagens.map((p, i) => (
            <article key={p.id || i} style={{
              background: '#18223b', padding: 15, borderRadius: 12, marginBottom: 12
            }}>
              <h3>{p.name || 'Personagem sem nome'}</h3>
              <p>{p.description || 'Sem descrição'}</p>
              <p>Estilo: {p.style || 'Não informado'}</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button style={buttonStyle} onClick={() => {
                  setPersonagemEditando(p);
                  setAba('criar');
                }}>✏️ Editar</button>
                <button style={{ ...buttonStyle, background: '#b83d55' }} onClick={() => excluirPersonagem(p.id)}>
                  🗑️ Excluir
                </button>
              </div>
            </article>
          ))}
          <button style={buttonStyle} onClick={() => {
            setPersonagemEditando(null);
            setAba('criar');
          }}>Adicionar personagem</button>
        </section>
      )}

      {aba === 'projeto' && (
        <section style={{ maxWidth: 650, margin: 'auto' }}>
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
          <select value={genero} onChange={e => setGenero(e.target.value)} style={inputStyle}>
            {['Aventura', 'Comédia', 'Fantasia', 'Drama', 'Terror', 'Romance'].map(x => <option key={x}>{x}</option>)}
          </select>

          <label>Quantidade de cenas</label>
          <select value={quantidadeCenas} onChange={e => setQuantidadeCenas(Number(e.target.value))} style={inputStyle}>
            <option value={5}>5 cenas</option>
            <option value={8}>8 cenas</option>
            <option value={10}>10 cenas</option>
          </select>

          <label>Título do vídeo</label>
          <input value={titulo} onChange={e => setTitulo(e.target.value)} style={inputStyle} />

          <label>Cor de fundo</label>
          <input type="color" value={fundo} onChange={e => setFundo(e.target.value)} />

          <h3>🎭 Escolha os personagens da história</h3>
          {personagens.length === 0 ? (
            <p>Você ainda não tem personagens. Crie um na aba Personagens.</p>
          ) : personagens.map(p => (
            <label key={p.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: 12,
              marginBottom: 8, background: '#18223b', borderRadius: 8, cursor: 'pointer'
            }}>
              <input
                type="checkbox"
                checked={personagensSelecionados.includes(p.id)}
                onChange={e => setPersonagensSelecionados(atual => e.target.checked
                  ? [...new Set([...atual, p.id])]
                  : atual.filter(id => id !== p.id))}
              />
              <span>{p.name}</span>
            </label>
          ))}

          <p>Personagens escolhidos: {personagensDaHistoria.length}</p>
          <button style={{ ...buttonStyle, display: 'block', width: '100%', marginTop: 20 }} onClick={criarHistoria}>
            ✨ Criar história e cenas
          </button>

          {cenas.map((cena, i) => (
            <article key={cena.id || i} style={{
              background: '#18223b', padding: 16, borderRadius: 12, marginTop: 12
            }}>
              <h3>{i + 1}. {cena.name}</h3>
              <p>{cena.description}</p>
              <p>💬 {cena.dialogue}</p>
              <p>Ação: {cena.action}</p>
              <small>{(sceneDurations[i] || DURACAO_MINIMA_CENA).toFixed(1)} segundos</small>
            </article>
          ))}

          {cenas.length > 0 && (
            <>
              <p>Duração total: {duracao.toFixed(1)} segundos</p>
              <label>🎙️ Escolha a voz da narração</label>
              <select value={voz} onChange={e => setVoz(e.target.value)} style={inputStyle} disabled={gerandoAudio}>
                <option value="pt-BR-FranciscaNeural">Francisca — voz feminina</option>
                <option value="pt-BR-AntonioNeural">Antonio — voz masculina</option>
