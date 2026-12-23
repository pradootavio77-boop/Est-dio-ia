import React, { useState, useEffect } from 'react';
import { Player } from '@remotion/player';
import { renderMediaOnWeb, canRenderMediaOnWeb } from '@remotion/web-renderer';
import CharacterCreator from './CharacterCreator.jsx';
import EditorCenas from './EditorCenas.jsx';
import VideoComposition from './VideoComposition.jsx';
import AIConnections from './AIConnections.jsx';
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
const VOICE_API_URL = (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '');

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

export default function App() {
  const [aba, setAba] = useState('inicio');
  const [personagens, setPersonagens] = useState([]);
  const [personagensSelecionados, setPersonagensSelecionados] = useState([]);
  const [personagemEditando, setPersonagemEditando] = useState(null);

  const [titulo, setTitulo] = useState('Minha primeira aventura');
  const [ideia, setIdeia] = useState('');
  const [roteiroProprio, setRoteiroProprio] = useState('');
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
  const [gerandoRoteiro, setGerandoRoteiro] = useState(false);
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
      if (video.blob) {
        novasUrls[video.id] = URL.createObjectURL(video.blob);
      }
    });

    setUrlsVideos(novasUrls);

    return () => {
      Object.values(novasUrls).forEach(url => URL.revokeObjectURL(url));
    };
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

  async function salvarVideoNaBiblioteca(url) {
    try {
      setMensagem('Guardando o vídeo em Meus vídeos...');

      const resposta = await fetch(url);
      if (!resposta.ok) {
        throw new Error('Não consegui baixar o vídeo para guardar.');
      }

      const blob = await resposta.blob();

      await salvarVideo({
        titulo: titulo || 'Meu vídeo',
        blob,
        data: new Date().toISOString()
      });

      await carregarVideos();
      setMensagem('Vídeo criado e salvo em Meus vídeos!');
    } catch (erro) {
      console.error(erro);
      setMensagem(
        'O vídeo foi criado, mas não consegui guardá-lo na biblioteca deste aparelho. Baixe o MP4 para não perdê-lo.'
      );
    }
  }

  async function apagarVideo(id) {
    if (!window.confirm('Deseja excluir este vídeo salvo?')) return;

    try {
      await excluirVideo(id);
      await carregarVideos();
      setMensagem('Vídeo excluído da biblioteca.');
    } catch (erro) {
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
      setMensagem('Não consegui renomear o vídeo.');
    }
  }

  function atualizarPersonagens(lista) {
    setPersonagens(lista);
    localStorage.setItem('estudio-personagens', JSON.stringify(lista));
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
    if (!window.confirm('Deseja realmente excluir este personagem?')) return;

    atualizarPersonagens(personagens.filter(p => p.id !== id));
    setPersonagensSelecionados(atual => atual.filter(item => item !== id));
    setMensagem('Personagem excluído!');
  }

  const personagensDaHistoria = personagens.filter(p =>
    personagensSelecionados.includes(p.id)
  );

  function atualizarCenasEditadas(novasCenas) {
    setCenas(novasCenas);
    setAudioClips([]);
    setVideoUrl('');
    setMensagem('Cenas atualizadas. Gere novamente a narração para aplicar as mudanças.');
  }

  function atualizarDuracoesEditadas(novasDuracoes) {
    setSceneDurations(novasDuracoes);
    setDuracao(
      novasDuracoes.reduce(
        (total, valor) => total + (Number(valor) || 0),
        0
      )
    );
    setAudioClips([]);
    setVideoUrl('');
  }  function criarHistoria() {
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

    setMensagem(
      `História criada com ${historia.scenes.length} cenas e ${personagensDaHistoria.length} personagem(ns)!`
    );
  }

  async function criarHistoriaDoRoteiro() {
    const textoOriginal = String(roteiroProprio || '').trim();

    if (!textoOriginal) {
      setMensagem('Cole seu roteiro no campo indicado antes de continuar.');
      return;
    }

    if (!VOICE_API_URL) {
      setMensagem('Endereço do servidor não configurado na Vercel.');
      return;
    }

    if (gerandoRoteiro) return;

    setGerandoRoteiro(true);
    setMensagem('🤖 A IA está lendo seu roteiro e organizando as cenas...');

    try {
      const resposta = await fetch(`${VOICE_API_URL}/api/organizar-roteiro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          roteiro: textoOriginal,
          genero,
          personagens: personagensDaHistoria,
          quantidadeCenas
        })
      });

      let dados;

      try {
        dados = await resposta.json();
      } catch {
        throw new Error('O servidor respondeu em um formato inesperado.');
      }

      if (!resposta.ok || dados.sucesso === false) {
        throw new Error(
          dados.mensagem ||
          dados.erro ||
          'Não consegui organizar o roteiro com a IA.'
        );
      }

      const cenasRecebidas = Array.isArray(dados.scenes)
        ? dados.scenes
        : Array.isArray(dados.cenas)
          ? dados.cenas
          : [];

      if (!cenasRecebidas.length) {
        throw new Error('A IA não retornou nenhuma cena. Tente novamente.');
      }

      const novasCenas = cenasRecebidas.map((cena, indice) => ({
        id: cena.id || `gemini-scene-${Date.now()}-${indice}`,
        name: cena.name || cena.nome || `Cena ${indice + 1}`,
        description:
          cena.description ||
          cena.descricao ||
          cena.visual ||
          cena.visualDescription ||
          '',
        dialogue:
          cena.dialogue ||
          cena.dialogo ||
          cena.fala ||
          '',
        action: cena.action || cena.acao || 'parado',
        background:
          cena.background ||
          cena.fundo ||
          ['#172554', '#312e81', '#164e63', '#713f12', '#4338ca'][indice % 5]
      }));

      const duracoesIniciais = novasCenas.map((cena, indice) => {
        const valor = Number(
          cenasRecebidas[indice].duration ||
          cenasRecebidas[indice].duracao ||
          DURACAO_MINIMA_CENA
        );

        return Number.isFinite(valor) && valor > 0
          ? Math.max(DURACAO_MINIMA_CENA, valor)
          : DURACAO_MINIMA_CENA;
      });

      const novoTitulo = dados.title || dados.titulo || titulo.trim() || 'Meu roteiro';
      const duracaoTotal = duracoesIniciais.reduce((a, b) => a + b, 0);

      setTitulo(novoTitulo);
      setCenas(novasCenas);
      setSceneDurations(duracoesIniciais);
      setDuracao(duracaoTotal);
      setAudioClips([]);
      setVideoUrl('');
      setAba('projeto');

      setMensagem(
        `✨ Gemini organizou seu roteiro em ${novasCenas.length} cenas! Agora você pode revisar e editar.`
      );
    } catch (erro) {
      console.error('Erro ao organizar roteiro com Gemini:', erro);
      setMensagem(
        `Não consegui organizar o roteiro: ${erro.message || 'erro de conexão com o servidor.'}`
      );
    } finally {
      setGerandoRoteiro(false);
    }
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

    if (!VOICE_API_URL) {
      setMensagem('Endereço do servidor de narração não configurado na Vercel.');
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
          setMensagem(
            `Gerando voz da cena ${item.indice + 1}, trecho ${parteIndex + 1} de ${partes.length}...`
          );

          const resposta = await fetch(`${VOICE_API_URL}/api/voz`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ texto: partes[parteIndex], voz })
          });

          const dados = await resposta.json();

          if (!resposta.ok || !dados.sucesso || !dados.audioUrl) {
            throw new Error(
              dados.mensagem || `Erro ao gerar o áudio da cena ${item.indice + 1}.`
            );
          }

          const src = new URL(dados.audioUrl, `${VOICE_API_URL}/`).href;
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

        const duracaoCena = Math.max(
          DURACAO_MINIMA_CENA,
          duracaoTotalDaCena + 0.5
        );

        novasDuracoes.push(duracaoCena);
        cursorGeral = inicioCena + Math.ceil(duracaoCena * FPS);
      }

      const duracaoTotal = novasDuracoes.reduce((total, valor) => total + valor, 0);

      setAudioClips(novosAudios);
      setSceneDurations(novasDuracoes);
      setDuracao(duracaoTotal);

      setMensagem(
        `Narração pronta! ${novosAudios.length} trechos gerados. Duração total: ${Math.ceil(duracaoTotal)} segundos.`
      );
    } catch (erro) {
      setAudioClips([]);
      setMensagem(`Não consegui gerar toda a narração: ${erro.message}`);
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
    setMensagem('Verificando se este aparelho consegue exportar o MP4...');
    setVideoUrl('');

    const inputProps = {
      title: titulo,
      background: fundo,
      characters: personagensDaHistoria,
      scenes: cenas,
      sceneDurations,
      audioClips
    };

    const duracaoCalculada = sceneDurations.length
      ? sceneDurations.reduce(
          (total, valor) => total + Math.max(1, Number(valor) || 5),
          0
        )
      : duracao;

    const durationInFrames = Math.max(
      1,
      Math.ceil(Math.max(1, duracaoCalculada) * FPS)
    );

    try {
      const compatibilidade = await canRenderMediaOnWeb({
        container: 'mp4',
        videoCodec: 'h264',
        audioCodec: 'aac',
        width: 1920,
        height: 1080,
        videoBitrate: 'high'
      });

      if (compatibilidade.canRender) {
        setMensagem(
          'Exportando MP4 neste aparelho. Mantenha esta página aberta...'
        );

        const resultado = await renderMediaOnWeb({
          composition: {
            id: 'EstudioIA',
            component: VideoComposition,
            durationInFrames,
            fps: FPS,
            width: 1920,
            height: 1080
          },
          inputProps,
          container: 'mp4',
          videoCodec: 'h264',
          audioCodec: 'aac',
          videoBitrate: 'high',
          pageResponsiveness: 'medium',
          onProgress: ({ progress }) => {
            setMensagem(
              'Exportando no aparelho: ' +
              Math.round(progress * 100) +
              '%'
            );
          }
        });

        const blob = await resultado.getBlob();
        const urlLocal = URL.createObjectURL(blob);

        setVideoUrl(urlLocal);
        await salvarVideoNaBiblioteca(urlLocal);
        setGerando(false);
        return;
      }

      const motivo = compatibilidade.issues
        .filter(item => item.severity === 'error')
        .map(item => item.message)
        .join(' ');

      setMensagem(
        'Este navegador não suporta a exportação local. Tentando o servidor... ' +
        (motivo || '')
      );
    } catch (erroLocal) {
      console.warn(
        'Exportação local não disponível; usando servidor:',
        erroLocal
      );

      setMensagem(
        'A exportação local não funcionou neste aparelho. Tentando o servidor...'
      );
    }

    try {
      const resposta = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: titulo,
          background: fundo,
          durationInSeconds: duracaoCalculada,
          characters: personagensDaHistoria,
          scenes: cenas,
          sceneDurations,
          audioClips
        })
      });

      const dados = await resposta.json();

      if (!resposta.ok || !dados.sucesso) {
        throw new Error(
          dados.mensagem || 'Erro ao gerar vídeo no servidor.'
        );
      }

      const urlCompleta = new URL(
        dados.videoUrl,
        window.location.origin
      ).href;

      setVideoUrl(urlCompleta);
      await salvarVideoNaBiblioteca(urlCompleta);
    } catch (erroServidor) {
      setMensagem(
        'Não foi possível exportar neste aparelho nem no servidor: ' +
        (erroServidor.message || 'erro desconhecido')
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

  const duracaoPreviaFrames = Math.max(
    FPS,
    Math.ceil(
      (sceneDurations.length
        ? sceneDurations.reduce((a, b) => a + b, 0)
        : cenas.length * DURACAO_MINIMA_CENA) * FPS
    )
  );

  const propsPrevia = {
    title: titulo,
    background: fundo,
    characters: personagensDaHistoria,
    scenes: cenas,
    sceneDurations,
    audioClips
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
          ['inicio', '🏠 Início'],
          ['personagens', '👤 Personagens'],
          ['criar', '✨ Criar história'],
          ['projeto', '🎬 Projeto'],
          ['editor', '✂️ Editor de cenas'],
          ['previa', '▶️ Prévia'],
          ['videos', '📁 Meus vídeos'],
          ['conexoes', '🔌 Conexões de IA']
        ].map(([id, nome]) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            style={{
              ...buttonStyle,
              background: aba === id ? '#7547ff' : '#202c49'
            }}
          >
            {nome}
          </button>
        ))}
      </nav>
