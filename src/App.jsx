import React, { useState, useEffect, useRef } from 'react';
import { Player } from '@remotion/player';
import CharacterCreator from './CharacterCreator.jsx';
import Character2DRig from './Character2DRig.jsx';
import EditorCenas from './EditorCenas.jsx';
import VideoComposition from './VideoComposition.jsx';
import AIConnections from './AIConnections.jsx';
import AgentsPanel from './AgentsPanel.jsx';
import { supabase } from './supabase.js';
import { generateStory } from './storyEngine.js';
import { FORMATOS_VIDEO, TIPOS_VIDEO, resolverFormatoVideo } from './videoTemplates.js';
import { salvarRascunhoLocal, carregarRascunhoLocal } from './modules/library/autoSave.js';
import { planejarSegmentosRender } from './modules/render/segmentPlanner.js';
import { gerarLegendasSRT, gerarBlocosLegenda, validarVelocidadeLeitura } from './modules/subtitles/subtitleEngine.js';
import { listarTemplates, aplicarTemplate } from './modules/templates/templateCatalog.js';
import { buscarRecursosCatalogo } from './modules/library/assetCatalog.js';
import { criarSerie, adicionarEpisodio, validarContinuidadeSerie } from './modules/series/seriesPlanner.js';
import {
  listarVideos,
  salvarVideo,
  excluirVideo,
  renomearVideo
} from './videoStorage.js';
import {
  filtrarNuvemDuplicada,
  nomeArquivoDownload
} from './libraryUtils.js';
import {
  lerRespostaJson,
  mensagemDeErro,
  validarTipoMidia
} from './apiUtils.js';

const FPS = 30;
const DURACAO_MINIMA_CENA = 5;
const LIMITE_TEXTO_AUDIO = 900;
const VOICE_API_URL = (
  (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : '')
);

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

export default function App({ userId } = {}) {
  const chaveCachePersonagens = userId
    ? `estudio-personagens:${userId}`
    : 'estudio-personagens';

  const [aba, setAba] = useState('inicio');
  const [personagens, setPersonagens] = useState([]);
  const [personagensSelecionados, setPersonagensSelecionados] = useState([]);
  const [personagemEditando, setPersonagemEditando] = useState(null);

  const [titulo, setTitulo] = useState('Minha primeira aventura');
  const [ideia, setIdeia] = useState('');
  const [roteiroProprio, setRoteiroProprio] = useState('');
  const [genero, setGenero] = useState('Aventura');
  const [estiloVisual, setEstiloVisual] = useState('2D animado');
  const [videoType, setVideoType] = useState('animacao_2d');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [quantidadeCenas, setQuantidadeCenas] = useState(5);
  const [provedorIA, setProvedorIA] = useState('gemini');
  const [fundo, setFundo] = useState('#0a0a0a');
  const [duracao, setDuracao] = useState(10);
  const [cenas, setCenas] = useState([]);
  const [sceneDurations, setSceneDurations] = useState([]);
  const [audioClips, setAudioClips] = useState([]);
  const [voz, setVoz] = useState('pt-BR-FranciscaNeural');
  const [mostrarLegendasQueimadas, setMostrarLegendasQueimadas] = useState(true);
  const [gerandoSonic, setGerandoSonic] = useState(false);
  const [sonicPacote, setSonicPacote] = useState(null);

  const [mensagem, setMensagem] = useState('');
  const [buscaRecurso, setBuscaRecurso] = useState('');
  const [serieAtual, setSerieAtual] = useState(() => criarSerie({ titulo: 'Minha Série', temporada: 1 }));
  const [tituloEpisodio, setTituloEpisodio] = useState('');
  const [gerando, setGerando] = useState(false);
  const [gerandoAudio, setGerandoAudio] = useState(false);
  const [gerandoRoteiro, setGerandoRoteiro] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');

  const [videosSalvos, setVideosSalvos] = useState([]);
  const [urlsVideos, setUrlsVideos] = useState({});
  const [videosNuvem, setVideosNuvem] = useState([]);
  const [urlsNuvem, setUrlsNuvem] = useState({});
  const [abrindoNuvem, setAbrindoNuvem] = useState('');
  const urlsNuvemRef = useRef({});
  const [rascunhoDisponivel, setRascunhoDisponivel] = useState(null);

  useEffect(() => {
    urlsNuvemRef.current = urlsNuvem;
  }, [urlsNuvem]);

  // Carrega metadados de rascunho salvo do próprio usuário (Equipe 11)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const salvo = carregarRascunhoLocal(window.localStorage, userId || 'local', 'atual');
    setRascunhoDisponivel(salvo?.data ? salvo : null);
  }, [userId]);

  function restaurarRascunho() {
    const d = rascunhoDisponivel?.data;
    if (!d) return;
    if (d.titulo) setTitulo(d.titulo);
    if (typeof d.ideia === 'string') setIdeia(d.ideia);
    if (typeof d.roteiroProprio === 'string') setRoteiroProprio(d.roteiroProprio);
    if (d.genero) setGenero(d.genero);
    if (d.estiloVisual) setEstiloVisual(d.estiloVisual);
    if (d.videoType) setVideoType(d.videoType);
    if (d.aspectRatio) setAspectRatio(d.aspectRatio);
    if (Array.isArray(d.cenas)) setCenas(d.cenas);
    setRascunhoDisponivel(null);
    setAba('projeto');
  }

  // Salvamento automático versionado e isolado por usuário (Equipe 11)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return undefined;
    if (!cenas.length && !roteiroProprio.trim() && !ideia.trim()) return undefined;
    const timer = setTimeout(() => {
      try {
        salvarRascunhoLocal(window.localStorage, userId || 'local', 'atual', {
          titulo,
          ideia,
          roteiroProprio,
          genero,
          estiloVisual,
          videoType,
          aspectRatio,
          cenas
        });
      } catch {
        // Quota cheia ou storage indisponível: não interrompe o uso do estúdio
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [userId, titulo, ideia, roteiroProprio, genero, estiloVisual, videoType, aspectRatio, cenas]);

  useEffect(() => () => {
    Object.values(urlsNuvemRef.current).forEach(url => URL.revokeObjectURL(url));
    urlsNuvemRef.current = {};
  }, []);

  useEffect(() => {
    Object.values(urlsNuvemRef.current).forEach(url => URL.revokeObjectURL(url));
    urlsNuvemRef.current = {};
    setVideosSalvos([]);
    setVideosNuvem([]);
    setUrlsNuvem({});
    setAbrindoNuvem('');
    setVideoUrl('');
    try {
      const lista = JSON.parse(localStorage.getItem(chaveCachePersonagens) || '[]');
      const listaSegura = Array.isArray(lista) ? lista : [];
      setPersonagens(listaSegura);
      setPersonagensSelecionados(listaSegura.map(p => p.id));
    } catch {
      setPersonagens([]);
      setPersonagensSelecionados([]);
    }

    carregarVideos();
  }, [chaveCachePersonagens]);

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
    let listaLocal = [];
    try {
      listaLocal = await listarVideos(userId || null);
      setVideosSalvos(listaLocal);
    } catch (erro) {
      console.error(erro);
      setMensagem('Não consegui carregar seus vídeos salvos.');
    }
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) return;
      const base = VOICE_API_URL || window.location.origin;
      const resposta = await fetch(`${base}/api/videos`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!resposta.ok) return;
      const dados = await lerRespostaJson(resposta);
      if (dados.sucesso === false) return;
      const nuvem = filtrarNuvemDuplicada(
        (dados.videos || []).map(video => ({
          id: video.id,
          titulo: video.titulo,
          data: video.criado_em,
          renderJobId: video.render_job_id
        })),
        listaLocal
      );
      setVideosNuvem(nuvem);

      // Mantém apenas URLs ainda exibidas e libera as que saíram da lista.
      const idsValidos = new Set(nuvem.map(video => video.id));
      setUrlsNuvem(prev => {
        const proximo = {};
        for (const [id, url] of Object.entries(prev)) {
          if (idsValidos.has(id)) proximo[id] = url;
          else URL.revokeObjectURL(url);
        }
        return proximo;
      });
    } catch (erro) {
      console.warn('Biblioteca remota indisponível:', erro);
    }
  }

  async function abrirVideoNuvem(video) {
    if (abrindoNuvem === video.id) return;
    setAbrindoNuvem(video.id);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) throw new Error('Entre novamente para abrir este vídeo.');
      const base = VOICE_API_URL || window.location.origin;
      const resposta = await fetch(`${base}/api/videos/by-job/${encodeURIComponent(video.renderJobId)}/content`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!resposta.ok) {
        let detalhe = '';
        try {
          const erro = await lerRespostaJson(resposta);
          detalhe = mensagemDeErro(erro, resposta.status);
        } catch {
          detalhe = 'Não foi possível abrir o vídeo da nuvem.';
        }
        throw new Error(detalhe);
      }
      validarTipoMidia(resposta, 'video', 'A nuvem não retornou um arquivo de vídeo válido.');
      const blob = await resposta.blob();
      const url = URL.createObjectURL(blob);
      setUrlsNuvem(prev => {
        if (prev[video.id]) URL.revokeObjectURL(prev[video.id]);
        return { ...prev, [video.id]: url };
      });
    } catch (erro) {
      setMensagem(erro.message || 'Falha ao abrir vídeo da nuvem.');
    } finally {
      setAbrindoNuvem('');
    }
  }

  async function salvarVideoNaBiblioteca(url, accessToken = '', blobPronto = null, renderJobId = '') {
    try {
      setMensagem('Guardando o vídeo em Meus vídeos...');

      let blob = blobPronto;
      if (!blob) {
        const resposta = await fetch(url, {
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {}
        });
        if (!resposta.ok) throw new Error('Não consegui baixar o vídeo para guardar.');
        if (/^https?:/i.test(String(url || ''))) {
          validarTipoMidia(resposta, 'video', 'O servidor não retornou um MP4 válido para guardar.');
        }
        blob = await resposta.blob();
      }

      await salvarVideo({
        titulo: titulo || 'Meu vídeo',
        blob,
        userId: userId || null,
        data: new Date().toISOString(),
        ...(renderJobId ? { renderJobId } : {})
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
      await excluirVideo(id, userId || null);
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
      await renomearVideo(video.id, novoTitulo.trim(), userId || null);
      await carregarVideos();
      setMensagem('Nome do vídeo atualizado!');
    } catch (erro) {
      setMensagem('Não consegui renomear o vídeo.');
    }
  }

  function atualizarPersonagens(lista) {
    setPersonagens(lista);
    localStorage.setItem(chaveCachePersonagens, JSON.stringify(lista));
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
  }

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

    setMensagem(
      `História criada com ${historia.scenes.length} cenas e ${personagensDaHistoria.length} personagem(ns)!`
    );
  }  async function criarHistoriaDoRoteiro() {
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

    const provedoresComOpcaoGratuita = ['gemini', 'openrouter', 'groq', 'ollama'];
    const modeloEscolhido =
      provedorIA === 'openrouter'
        ? localStorage.getItem('estudio-modelo-openrouter') || 'openrouter/free'
        : '';

    const modeloPagoOpenRouter =
      provedorIA === 'openrouter' &&
      modeloEscolhido !== 'openrouter/free' &&
      !modeloEscolhido.endsWith(':free');

    if (!provedoresComOpcaoGratuita.includes(provedorIA) || modeloPagoOpenRouter) {
      const ok = window.confirm(
        `O provedor/modelo selecionado (${provedorIA}${modeloEscolhido ? ` • ${modeloEscolhido}` : ''}) pode gerar cobrança na sua conta.\n\nDeseja continuar?`
      );
      if (!ok) return;
    }

    setGerandoRoteiro(true);
    setMensagem('🤖 A IA está lendo seu roteiro e organizando as cenas...');

    try {
      const { data: sessao, error: erroSessao } =
        await supabase.auth.getSession();

      if (erroSessao || !sessao?.session?.access_token) {
        throw new Error('Sua sessão expirou. Entre novamente no Estúdio IA.');
      }

      const resposta = await fetch(`${VOICE_API_URL}/api/organizar-roteiro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessao.session.access_token}`
        },
        body: JSON.stringify({
          roteiro: textoOriginal,
          genero,
          estiloVisual,
          personagens: personagensDaHistoria,
          quantidadeCenas,
          provedor: provedorIA,
          modelo: modeloEscolhido
        })
      });

      const dados = await lerRespostaJson(resposta);

      if (!resposta.ok || dados.sucesso === false) {
        throw new Error(mensagemDeErro(dados, resposta.status));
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
        id: cena.id || `ia-scene-${Date.now()}-${indice}`,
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
          cenasRecebidas[indice].durationInSeconds ||
          cenasRecebidas[indice].duration ||
          cenasRecebidas[indice].duracao ||
          DURACAO_MINIMA_CENA
        );

        return Number.isFinite(valor) && valor > 0
          ? Math.max(DURACAO_MINIMA_CENA, valor)
          : DURACAO_MINIMA_CENA;
      });

      const novoTitulo =
        dados.title || dados.titulo || titulo.trim() || 'Meu roteiro';

      const duracaoTotal = duracoesIniciais.reduce((a, b) => a + b, 0);

      setTitulo(novoTitulo);
      setCenas(novasCenas);
      setSceneDurations(duracoesIniciais);
      setDuracao(duracaoTotal);
      setAudioClips([]);
      setVideoUrl('');
      setAba('projeto');

      const nomesProvedores = {
        gemini: 'Gemini',
        openrouter: 'OpenRouter',
        anthropic: 'Claude (Anthropic)',
        openai: 'OpenAI',
        groq: 'Groq',
        mistral: 'Mistral AI',
        deepseek: 'DeepSeek',
        xai: 'xAI (Grok)',
        ollama: 'Ollama (servidor próprio)'
      };

      const nomeProvedor =
        nomesProvedores[dados.provedorUtilizado] || dados.provedorUtilizado || 'IA';

      const detalheModelo = dados.modeloUtilizado ? ` (${dados.modeloUtilizado})` : '';
      const detalheTokens =
        dados.uso?.tokensTotal != null ? ` • ${dados.uso.tokensTotal} tokens` : '';
      const detalheCusto =
        dados.uso?.custoUsd != null ? ` • US$ ${Number(dados.uso.custoUsd).toFixed(5)}` : '';

      setMensagem(
        `✨ ${nomeProvedor}${detalheModelo} organizou seu roteiro em ${novasCenas.length} cenas${detalheTokens}${detalheCusto}! Agora você pode revisar e editar.`
      );
    } catch (erro) {
      console.error('Erro ao organizar roteiro:', erro);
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
      const { data: sessaoVoz } = await supabase.auth.getSession();
      const tokenVoz = sessaoVoz?.session?.access_token || '';
      const headersVoz = {
        'Content-Type': 'application/json',
        ...(tokenVoz ? { Authorization: `Bearer ${tokenVoz}` } : {})
      };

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
            headers: headersVoz,
            body: JSON.stringify({ texto: partes[parteIndex], voz })
          });

          const dados = await lerRespostaJson(resposta);

          if (!resposta.ok || !dados.sucesso || !dados.audioUrl) {
            throw new Error(
              dados.sucesso === false || !resposta.ok
                ? mensagemDeErro(dados, resposta.status)
                : `Erro ao gerar o áudio da cena ${item.indice + 1}.`
            );
          }

          const srcRemoto = new URL(dados.audioUrl, `${VOICE_API_URL}/`).href;
          const respostaAudio = await fetch(srcRemoto, {
            headers: tokenVoz ? { Authorization: `Bearer ${tokenVoz}` } : {}
          });
          if (!respostaAudio.ok) {
            let detalhe = '';
            try {
              const erroAudio = await lerRespostaJson(respostaAudio);
              detalhe = mensagemDeErro(erroAudio, respostaAudio.status);
            } catch {
              detalhe = 'Não foi possível baixar o áudio protegido.';
            }
            throw new Error(detalhe);
          }
          validarTipoMidia(respostaAudio, 'audio', 'O servidor não retornou um áudio válido.');
          const bytesAudio = new Uint8Array(await respostaAudio.arrayBuffer());
          let binarioAudio = '';
          for (let indice = 0; indice < bytesAudio.length; indice += 0x8000) {
            binarioAudio += String.fromCharCode(...bytesAudio.subarray(indice, indice + 0x8000));
          }
          const src = `data:audio/mpeg;base64,${btoa(binarioAudio)}`;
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

      const duracaoTotal = novasDuracoes.reduce(
        (total, valor) => total + valor,
        0
      );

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
  }  async function gerarVideo() {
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
      const { renderMediaOnWeb, canRenderMediaOnWeb } = await import('@remotion/web-renderer');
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
      const baseRender = VOICE_API_URL || window.location.origin;
      const { data: sessaoRender } = await supabase.auth.getSession();
      const tokenRender = sessaoRender?.session?.access_token || '';
      const headersRender = {
        'Content-Type': 'application/json',
        ...(tokenRender ? { Authorization: `Bearer ${tokenRender}` } : {})
      };
      const payloadRender = {
        title: titulo,
        background: fundo,
        estiloVisual,
        videoType,
        aspectRatio,
        durationInSeconds: duracaoCalculada,
        characters: personagensDaHistoria,
        scenes: cenas,
        sceneDurations,
        audioClips,
        showSubtitles: mostrarLegendasQueimadas
      };

      let relativeVideoUrl = '';
      let jobRenderId = '';

      // Tenta primeiro a fila assíncrona com progresso para evitar timeout HTTP
      const respJob = await fetch(`${baseRender}/api/render/jobs`, {
        method: 'POST',
        headers: headersRender,
        body: JSON.stringify(payloadRender)
      });

      if (respJob.status === 404) {
        // Fallback compatível com servidores anteriores
        const resposta = await fetch(`${baseRender}/api/render`, {
          method: 'POST',
          headers: headersRender,
          body: JSON.stringify(payloadRender)
        });
        const dados = await lerRespostaJson(resposta);
        if (!resposta.ok || !dados.sucesso) {
          throw new Error(mensagemDeErro(dados, resposta.status));
        }
        relativeVideoUrl = dados.videoUrl;
      } else {
        const dadosJob = await lerRespostaJson(respJob);
        if (!respJob.ok || !dadosJob.sucesso || !dadosJob.job?.id) {
          throw new Error(mensagemDeErro(dadosJob, respJob.status));
        }

        const jobId = dadosJob.job.id;
        jobRenderId = jobId;
        setMensagem('Vídeo na fila de renderização do servidor...');

        const inicioPoll = Date.now();
        while (Date.now() - inicioPoll < 12 * 60 * 1000) {
          await new Promise(resolve => setTimeout(resolve, 2000));

          const respStatus = await fetch(`${baseRender}/api/render/jobs/${encodeURIComponent(jobId)}`, {
            headers: tokenRender ? { Authorization: `Bearer ${tokenRender}` } : {}
          });
          const dadosStatus = await lerRespostaJson(respStatus);
          if (!respStatus.ok || !dadosStatus.sucesso || !dadosStatus.job) {
            throw new Error(mensagemDeErro(dadosStatus, respStatus.status));
          }

          const { status, progresso, videoUrl: urlJob, erro } = dadosStatus.job;
          if (status === 'em_fila') {
            setMensagem('Aguardando vez na fila de renderização do servidor...');
          } else if (status === 'renderizando') {
            setMensagem(`Renderizando no servidor: ${progresso || 0}%`);
          } else if (status === 'concluido' && urlJob) {
            relativeVideoUrl = urlJob;
            break;
          } else if (status === 'erro') {
            throw new Error(erro || 'O servidor não conseguiu concluir a renderização.');
          }
        }

        if (!relativeVideoUrl) {
          throw new Error('Tempo de espera esgotado acompanhando a renderização no servidor.');
        }
      }

      const urlCompleta = new URL(
        relativeVideoUrl,
        `${baseRender}/`
      ).href;

      const respostaVideo = await fetch(urlCompleta, {
        headers: tokenRender ? { Authorization: `Bearer ${tokenRender}` } : {}
      });
      if (!respostaVideo.ok) {
        let detalhe = '';
        try {
          const erroVideo = await lerRespostaJson(respostaVideo);
          detalhe = mensagemDeErro(erroVideo, respostaVideo.status);
        } catch {
          detalhe = 'Não foi possível abrir o MP4 protegido.';
        }
        throw new Error(detalhe);
      }
      validarTipoMidia(respostaVideo, 'video', 'O servidor não retornou um MP4 válido.');
      const blobVideo = await respostaVideo.blob();
      const urlLocalVideo = URL.createObjectURL(blobVideo);
      setVideoUrl(urlLocalVideo);
      await salvarVideoNaBiblioteca(urlCompleta, tokenRender, blobVideo, jobRenderId);
    } catch (erroServidor) {
      setMensagem(
        'Não foi possível exportar neste aparelho nem no servidor: ' +
        (erroServidor.message || 'erro desconhecido')
      );
    } finally {
      setGerando(false);
    }
  }

  async function baixarLegendasProjeto() {
    if (!cenas.length) {
      setMensagem('Crie uma história primeiro para gerar legendas.');
      return;
    }

    if (!VOICE_API_URL) {
      const srtLocal = gerarLegendasSRT({ scenes: cenas, sceneDurations, characters: personagens });
      if (!srtLocal) {
        setMensagem('Adicione falas ou legendas nas cenas antes de exportar o SRT.');
        return;
      }
      const blob = new Blob([srtLocal], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'legendas-motion-studio.srt';
      a.click();
      URL.revokeObjectURL(url);
      setMensagem('Legendas SRT geradas localmente com identificação de falantes.');
      return;
    }

    try {
      const resp = await fetch(`${VOICE_API_URL}/api/legendas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenes: cenas, sceneDurations })
      });
      const dados = await lerRespostaJson(resp);
      if (!resp.ok || !dados.sucesso || !dados.srt) {
        throw new Error(mensagemDeErro(dados, resp.status));
      }

      const blob = new Blob([dados.srt], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(titulo || 'legendas').replace(/\s+/g, '-')}.srt`;
      a.click();
      URL.revokeObjectURL(url);
      setMensagem(`Legendas SRT geradas (${dados.blocos?.length || 0} blocos)!`);
    } catch (erro) {
      setMensagem(`Erro ao gerar legendas: ${erro.message}`);
    }
  }

  async function gerarTrilhaSonic() {
    if (!cenas.length) {
      setMensagem('Crie uma história primeiro para gerar trilha e efeitos.');
      return;
    }
    if (!VOICE_API_URL) {
      setMensagem('Configure VITE_VOICE_API_URL para usar o Sonic.');
      return;
    }

    setGerandoSonic(true);
    setMensagem('Sonic sintetizando trilha instrumental e efeitos sonoros (WAV)...');
    try {
      const { data: sessao } = await supabase.auth.getSession();
      const token = sessao?.session?.access_token || '';
      const resp = await fetch(`${VOICE_API_URL}/api/sonic/gerar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          genero,
          scenes: cenas,
          sceneDurations,
          incluirMusica: true,
          incluirSfx: true,
          volumeMusica: 0.18,
          volumeSfx: 0.25
        })
      });
      const dados = await lerRespostaJson(resp);
      if (!resp.ok || !dados.sucesso) {
        throw new Error(mensagemDeErro(dados, resp.status));
      }

      const clipsComUrl = (dados.audioClips || []).map(clip => ({
        ...clip,
        src: new URL(clip.src, `${VOICE_API_URL}/`).href
      }));

      // Mantém narração/vozes já geradas e substitui apenas faixas antigas de música/SFX
      setAudioClips(atual => [
        ...atual.filter(c => c.tipo !== 'musica' && c.tipo !== 'sfx'),
        ...clipsComUrl
      ]);
      setSonicPacote(dados);
      setMensagem(
        `Sonic pronto: ${dados.trilha ? 'trilha WAV' : 'sem trilha'} + ${(dados.sfx || []).length} SFX (${dados.licenca}).`
      );
    } catch (erro) {
      setMensagem(`Erro no Sonic: ${erro.message}`);
    } finally {
      setGerandoSonic(false);
    }
  }

  async function apagarVideoNuvem(video) {
    if (!window.confirm(`Excluir permanentemente "${video.titulo}" da nuvem?`)) return;
    try {
      const { data: sessao } = await supabase.auth.getSession();
      const token = sessao?.session?.access_token;
      if (!token) throw new Error('Sua sessão expirou.');
      const resp = await fetch(`${VOICE_API_URL}/api/videos/${encodeURIComponent(video.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const dados = await lerRespostaJson(resp);
      if (!resp.ok || !dados.sucesso) throw new Error(mensagemDeErro(dados, resp.status));
      setVideosNuvem(atual => atual.filter(v => v.id !== video.id));
      setMensagem('Vídeo excluído da nuvem.');
    } catch (erro) {
      setMensagem(`Erro ao excluir vídeo da nuvem: ${erro.message}`);
    }
  }

  async function renomearVideoNuvem(video) {
    const novoTitulo = window.prompt('Novo nome do vídeo na nuvem:', video.titulo);
    if (!novoTitulo || !novoTitulo.trim()) return;
    try {
      const { data: sessao } = await supabase.auth.getSession();
      const token = sessao?.session?.access_token;
      if (!token) throw new Error('Sua sessão expirou.');
      const resp = await fetch(`${VOICE_API_URL}/api/videos/${encodeURIComponent(video.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ titulo: novoTitulo.trim() })
      });
      const dados = await lerRespostaJson(resp);
      if (!resp.ok || !dados.sucesso) throw new Error(mensagemDeErro(dados, resp.status));
      setVideosNuvem(atual => atual.map(v => (v.id === video.id ? { ...v, titulo: novoTitulo.trim() } : v)));
      setMensagem('Vídeo renomeado na nuvem.');
    } catch (erro) {
      setMensagem(`Erro ao renomear: ${erro.message}`);
    }
  }

  const inputStyle = {
    display: 'block',
    width: '100%',
    padding: '11px 12px',
    margin: '8px 0 16px',
    boxSizing: 'border-box',
    borderRadius: 8,
    border: '1px solid #262626',
    background: '#050505',
    color: '#ffffff'
  };

  const buttonStyle = {
    padding: '11px 16px',
    border: '1px solid #404040',
    borderRadius: 8,
    background: '#ffffff',
    color: '#050505',
    fontWeight: 700,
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
    audioClips,
    showSubtitles: mostrarLegendasQueimadas
  };

  return (
    <div className="ms-shell">
      <header className="ms-topbar">
        <div className="ms-brand">
          <span className="ms-brand-mark">M</span>
          MOTION STUDIO
        </div>
        <div className="ms-meta">1080P · 30FPS · 2D/3D</div>
      </header>

      <nav className="ms-nav">
        {[
          ['inicio', 'Início'],
          ['personagens', 'Personagens'],
          ['criar', 'Criar personagem'],
          ['projeto', 'Roteiro & Cenas'],
          ['editor', 'Editor'],
          ['previa', 'Prévia & Exportar'],
          ['agentes', 'Equipe IA'],
          ['videos', 'Biblioteca'],
          ['conexoes', 'Conexões IA']
        ].map(([id, nome]) => (
          <button
            key={id}
            onClick={() => {
              setAba(id);
              if (id === 'videos') carregarVideos();
            }}
            className={`ms-nav-btn ${aba === id ? 'active' : ''}`}
          >
            {nome}
          </button>
        ))}
      </nav>

      <main className="ms-main">
      {mensagem && (
        <div className="ms-alert" style={{ marginBottom: 18, textAlign: 'center' }}>
          {mensagem}
        </div>
      )}

      {aba === 'conexoes' && <AIConnections />}

      {aba === 'agentes' && (
        <AgentsPanel
          titulo={titulo}
          ideia={ideia}
          roteiroProprio={roteiroProprio}
          genero={genero}
          quantidadeCenas={quantidadeCenas}
          provedorIA={provedorIA}
          voz={voz}
          estiloVisual={estiloVisual}
          personagens={personagensDaHistoria}
          cenas={cenas}
          sceneDurations={sceneDurations}
          onAplicarResultado={res => {
            if (Array.isArray(res.scenes) && res.scenes.length) {
              const duracoes = Array.isArray(res.sceneDurations) && res.sceneDurations.length === res.scenes.length
                ? res.sceneDurations
                : res.scenes.map(c => Math.max(1, Number(c.durationInSeconds) || DURACAO_MINIMA_CENA));
              setTitulo(res.title || titulo);
              setCenas(res.scenes);
              setSceneDurations(duracoes);
              setDuracao(duracoes.reduce((a, b) => a + b, 0));
              setAudioClips([]);
              setVideoUrl('');
              setAba('editor');
              setMensagem(`Direção da equipe aplicada (${res.scenes.length} cenas). Revise e gere a narração/trilha.`);
            }
          }}
        />
      )}

      {aba === 'inicio' && (
        <section className="ms-section">
          <div className="ms-hero">
            <span className="ms-eyebrow">Plataforma de Animação Cinematográfica com IA</span>
            <h1>Histórias reais em movimento, 2D e 3D.</h1>
            <p>
              Crie personagens articulados com expressões e sincronização labial, organize cenas com IA,
              dirija câmeras cinematográficas, gere narração, trilha e legendas e exporte em Full HD 1080p.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="ms-btn ms-btn-primary" onClick={() => setAba('projeto')}>
                Criar nova história
              </button>
              <button className="ms-btn ms-btn-secondary" onClick={() => { setPersonagemEditando(null); setAba('criar'); }}>
                Abrir estúdio de personagens
              </button>
            </div>
          </div>

          <div className="ms-grid-3" style={{ marginTop: 20 }}>
            <div className="ms-card">
              <span className="ms-badge">01 · Personagens</span>
              <h3 className="ms-card-title" style={{ marginTop: 10 }}>Rigs 2D & 3D articulados</h3>
              <p className="ms-help">
                Personalize rosto, cabelo, corpo, cores, acessórios e expressões com animação real de braços, pernas, piscada e lip-sync.
              </p>
            </div>
            <div className="ms-card">
              <span className="ms-badge">02 · Direção</span>
              <h3 className="ms-card-title" style={{ marginTop: 10 }}>Editor & 12 Agentes</h3>
              <p className="ms-help">
                Controle cenas, oradores, cenários, câmera, duração, trilha WAV procedural (Sonic), narração EdgeTTS e legendas SRT/VTT.
              </p>
            </div>
            <div className="ms-card">
              <span className="ms-badge">03 · Exportação</span>
              <h3 className="ms-card-title" style={{ marginTop: 10 }}>Full HD 1080p MP4</h3>
              <p className="ms-help">
                Prévia imediata no navegador e fila de renderização com progresso e biblioteca persistente autenticada.
              </p>
            </div>
          </div>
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
        <section className="ms-section">
          <div className="ms-page-head">
            <div>
              <span className="ms-eyebrow">Elenco</span>
              <h2 className="ms-title">Meus personagens ({personagens.length})</h2>
              <p className="ms-subtitle">Salve, edite e reutilize seus personagens articulados em qualquer vídeo.</p>
            </div>
            <button
              className="ms-btn ms-btn-primary"
              onClick={() => { setPersonagemEditando(null); setAba('criar'); }}
            >
              + Novo personagem
            </button>
          </div>

          {personagens.length === 0 ? (
            <div className="ms-card" style={{ textAlign: 'center', padding: 36 }}>
              <p className="ms-subtitle" style={{ margin: '0 auto 16px' }}>Você ainda não criou personagens.</p>
              <button className="ms-btn ms-btn-primary" onClick={() => { setPersonagemEditando(null); setAba('criar'); }}>
                Criar primeiro personagem
              </button>
            </div>
          ) : (
            <div className="ms-grid-3">
              {personagens.map((p, i) => (
                <article key={p.id || i} className="ms-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{
                    height: 190,
                    background: 'radial-gradient(circle at 50% 35%, #202020 0%, #090909 75%)',
                    borderRadius: 10,
                    border: '1px solid #262626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden'
                  }}>
                    {p.image ? (
                      <img src={p.image} alt={p.name || 'Personagem'} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                    ) : (
                      <Character2DRig character={p} frame={15} fps={30} action="parado" height={170} index={i} />
                    )}
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: 17 }}>{p.name || 'Sem nome'}</h3>
                    <p className="ms-meta" style={{ margin: '0 0 6px' }}>
                      {p.style || '2D'} • {p.bodyType || 'Médio'} • {p.outfit || 'Casual'}
                    </p>
                    <p className="ms-help">{p.description || 'Personagem articulado pronto para animação.'}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                    <button
                      className="ms-btn ms-btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => { setPersonagemEditando(p); setAba('criar'); }}
                    >
                      Editar
                    </button>
                    <button
                      className="ms-btn ms-btn-danger"
                      onClick={() => excluirPersonagem(p.id)}
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {aba === 'editor' && (
        <section>
          {cenas.length === 0 ? (
            <div style={{ textAlign: 'center' }}>
              <h2>✏️ Editor de cenas</h2>
              <p>Crie uma história primeiro para editar suas cenas.</p>
              <button style={buttonStyle} onClick={() => setAba('projeto')}>
                Criar história
              </button>
            </div>
          ) : (
            <EditorCenas
              cenas={cenas}
              personagens={personagens}
              onChange={atualizarCenasEditadas}
              sceneDurations={sceneDurations}
              onDurationsChange={atualizarDuracoesEditadas}
            />
          )}
        </section>
      )}

      {rascunhoDisponivel && !cenas.length && (aba === 'inicio' || aba === 'projeto') && (
        <div className="ms-alert ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <span>Rascunho salvo automaticamente encontrado (rev. {rascunhoDisponivel.revision}).</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ms-btn-primary" onClick={restaurarRascunho}>Restaurar rascunho</button>
            <button type="button" className="ms-btn-ghost" onClick={() => setRascunhoDisponivel(null)}>Ignorar</button>
          </div>
        </div>
      )}
      {aba === 'projeto' && (
        <section style={{ maxWidth: 650, margin: 'auto' }}>
          <h2>📖 Criador de histórias</h2>

          <div style={{ margin: '10px 0 16px', padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
            <div style={{ fontSize: 12, color: '#a3a3a3', marginBottom: 8 }}>Templates rápidos (editáveis, custo zero):</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {listarTemplates().map(tpl => (
                <button
                  key={tpl.id}
                  type="button"
                  className="ms-pill"
                  onClick={() => {
                    const aplicado = aplicarTemplate(tpl.id, personagens);
                    setVideoType(aplicado.videoType);
                    setAspectRatio(aplicado.aspectRatio);
                    setCenas(aplicado.scenes);
                    setSceneDurations(aplicado.sceneDurations);
                    setMensagem(`Template "${aplicado.nome}" aplicado (${aplicado.scenes.length} cenas).`);
                  }}
                >
                  {tpl.nome}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="ms-input"
              value={buscaRecurso}
              onChange={e => setBuscaRecurso(e.target.value)}
              placeholder="Buscar recursos (personagem, cor, template)..."
              style={{ marginTop: 10 }}
            />
            {buscaRecurso.trim() && (
              <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {buscarRecursosCatalogo({ query: buscaRecurso }).slice(0, 8).map(item => (
                  <span key={item.id} className="ms-badge" title={item.descricao}>
                    {item.categoria}: {item.nome}
                  </span>
                ))}
                {buscarRecursosCatalogo({ query: buscaRecurso }).length === 0 && (
                  <span style={{ fontSize: 12, color: '#a3a3a3' }}>Nenhum recurso encontrado.</span>
                )}
              </div>
            )}
          </div>

          <label>Qual é a história?</label>
          <textarea
            value={ideia}
            onChange={e => setIdeia(e.target.value)}
            placeholder="Um menino encontra um dragão mágico..."
            rows={4}
            style={inputStyle}
          />          <div style={{
            background: '#0d0d0d',
            border: '1px solid #262626',
            borderRadius: 12,
            padding: 16,
            margin: '18px 0'
          }}>
            <h3>📝 Ou use seu próprio roteiro</h3>
            <p style={{ color: '#c5cde0' }}>
              Cole seu roteiro completo. A IA vai analisar a história e organizar
              as cenas, os personagens e as falas.
            </p>

            <textarea
              value={roteiroProprio}
              onChange={e => setRoteiroProprio(e.target.value)}
              placeholder={'Cena de abertura...\n\nPersonagem: Esta é minha fala.\n\nA próxima parte da história...'}
              rows={8}
              style={inputStyle}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label>🎬 Tipo / Motor do vídeo</label>
                <select
                  value={videoType}
                  onChange={e => {
                    const novo = e.target.value;
                    setVideoType(novo);
                    const def = TIPOS_VIDEO[novo];
                    if (def?.formatoPadrao) setAspectRatio(def.formatoPadrao);
                  }}
                  style={inputStyle}
                >
                  {Object.values(TIPOS_VIDEO).map(t => (
                    <option key={t.id} value={t.id}>
                      {t.label}{t.requerIAExterna ? ' (requer mídia externa)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>📐 Formato da tela</label>
                <select
                  value={aspectRatio}
                  onChange={e => setAspectRatio(e.target.value)}
                  style={inputStyle}
                >
                  {Object.values(FORMATOS_VIDEO).map(f => (
                    <option key={f.id} value={f.id}>
                      {f.label} — {f.width}×{f.height}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label>🤖 Escolha a inteligência artificial</label>
            <select
              value={provedorIA}
              onChange={e => setProvedorIA(e.target.value)}
              style={inputStyle}
              disabled={gerandoRoteiro}
            >
              <option value="gemini">Gemini (opção gratuita com limites)</option>
              <option value="openrouter">OpenRouter (opção gratuita / vários modelos)</option>
              <option value="groq">Groq (opção gratuita com limites)</option>
              <option value="ollama">Ollama (servidor próprio — modelos abertos de texto)</option>
              <option value="anthropic">Claude — Anthropic (pago)</option>
              <option value="openai">OpenAI — GPT (pago)</option>
              <option value="mistral">Mistral AI (consulte plano)</option>
              <option value="deepseek">DeepSeek (pago)</option>
              <option value="xai">xAI — Grok (pago)</option>
            </select>

            {provedorIA === 'openrouter' && (
              <p style={{ color: '#8ed9a8', fontSize: 13, marginTop: -8 }}>
                Modelo OpenRouter ativo:{' '}
                <strong>{localStorage.getItem('estudio-modelo-openrouter') || 'openrouter/free'}</strong>{' '}
                (troque em Conexões de IA).
              </p>
            )}

            <p style={{ color: '#aab4d0', fontSize: 13 }}>
              A escolha é manual. O Estúdio IA não trocará de provedor
              automaticamente nem fará chamadas adicionais sem sua escolha.
            </p>

            <button
              style={{
                ...buttonStyle,
                display: 'block',
                width: '100%',
                background: '#ffffff',
                color: '#050505',
                opacity: gerandoRoteiro ? 0.7 : 1
              }}
              disabled={gerandoRoteiro}
              onClick={criarHistoriaDoRoteiro}
            >
              {gerandoRoteiro
                ? '🤖 IA organizando seu roteiro...'
                : '✨ Transformar meu roteiro com IA'}
            </button>
          </div>

          <label>Gênero</label>
          <select
            value={genero}
            onChange={e => setGenero(e.target.value)}
            style={inputStyle}
          >
            {[
              'Aventura',
              'Fantasia',
              'Comédia',
              'Drama',
              'Ficção científica',
              'Terror',
              'Infantil',
              'Ação',
              'Documentário',
              'Publicidade',
              'Educativo'
            ].map(x => (
              <option key={x}>{x}</option>
            ))}
          </select>

          <label>Estilo visual</label>
          <select
            value={estiloVisual}
            onChange={e => setEstiloVisual(e.target.value)}
            style={inputStyle}
          >
            {[
              '2D animado',
              '3D',
              'Realista',
              'Anime',
              'Cartoon',
              'Documentário',
              'Publicidade'
            ].map(x => (
              <option key={x}>{x}</option>
            ))}
          </select>

          <label>Quantidade de cenas</label>
          <select
            value={quantidadeCenas}
            onChange={e => setQuantidadeCenas(Number(e.target.value))}
            style={inputStyle}
          >
            <option value={5}>5 cenas</option>
            <option value={8}>8 cenas</option>
            <option value={10}>10 cenas</option>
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
            <p>Você ainda não tem personagens. Crie um na aba Personagens.</p>
          ) : (
            personagens.map(p => (
              <label key={p.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                marginBottom: 8,
                background: '#0d0d0d',
                borderRadius: 8,
                cursor: 'pointer'
              }}>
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

          <p>Personagens escolhidos: {personagensDaHistoria.length}</p>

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
            <article key={cena.id || i} style={{
              background: '#0d0d0d',
              padding: 16,
              borderRadius: 12,
              marginTop: 12
            }}>
              <h3>{i + 1}. {cena.name}</h3>
              <p>{cena.description}</p>
              <p>💬 {cena.dialogue}</p>
              <p>Ação: {cena.action}</p>
              <small>
                {(sceneDurations[i] || DURACAO_MINIMA_CENA).toFixed(1)} segundos
              </small>
            </article>
          ))}

          {cenas.length > 0 && (
            <>
              <p>Duração total: {duracao.toFixed(1)} segundos</p>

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
                  marginBottom: 10,
                  background: '#1c1c1c',
                  color: '#ffffff',
                  border: '1px solid #404040'
                }}
                disabled={gerandoAudio}
                onClick={gerarNarracao}
              >
                {gerandoAudio
                  ? 'Gerando narração...'
                  : audioClips.some(c => !c.tipo || c.tipo === 'voz')
                    ? 'Gerar narração novamente'
                    : 'Gerar narração das cenas (EdgeTTS)'}
              </button>

              <button
                style={{
                  ...buttonStyle,
                  display: 'block',
                  width: '100%',
                  marginBottom: 10,
                  background: '#141414',
                  color: '#ffffff',
                  border: '1px solid #404040'
                }}
                disabled={gerandoSonic}
                onClick={gerarTrilhaSonic}
              >
                {gerandoSonic
                  ? 'Sonic gerando trilha e SFX...'
                  : sonicPacote?.trilha
                    ? 'Regerar trilha musical & SFX (Sonic WAV)'
                    : 'Gerar trilha musical & SFX (Sonic WAV)'}
              </button>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0 14px', cursor: 'pointer', fontSize: 13, color: '#d4d4d8' }}>
                <input
                  type="checkbox"
                  checked={mostrarLegendasQueimadas}
                  onChange={e => setMostrarLegendasQueimadas(e.target.checked)}
                />
                Exibir legendas queimadas diretamente no vídeo MP4
              </label>

              {audioClips.length > 0 && (
                <p className="ms-meta" style={{ color: '#e5e5e5' }}>
                  ✓ {audioClips.length} faixa(s) de áudio sincronizada(s) na timeline.
                </p>
              )}

              <button
                style={{
                  ...buttonStyle,
                  width: '100%',
                  marginTop: 8,
                  background: '#1c1c1c',
                  color: '#ffffff',
                  border: '1px solid #404040'
                }}
                onClick={() => setAba('previa')}
              >
                Assistir prévia 1080p
              </button>

              <button
                style={{
                  ...buttonStyle,
                  width: '100%',
                  marginTop: 10
                }}
                disabled={gerando || gerandoAudio || gerandoSonic}
                onClick={gerarVideo}
              >
                {gerando ? 'Exportando...' : 'Exportar vídeo MP4 (Full HD 1080p)'}
              </button>
            </>
          )}

          <details style={{ marginTop: 18, padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
              📺 Planejador de série e episódios ({serieAtual.episodios.length} ep.)
            </summary>
            <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
              <input
                className="ms-input"
                value={tituloEpisodio}
                onChange={e => setTituloEpisodio(e.target.value)}
                placeholder="Título do novo episódio..."
              />
              <button
                type="button"
                className="ms-btn ms-btn-secondary"
                disabled={!cenas.length}
                onClick={() => {
                  const base = serieAtual.elencoRecorrente.length
                    ? serieAtual
                    : { ...serieAtual, elencoRecorrente: personagens.map(p => String(p.id)) };
                  const proxima = adicionarEpisodio(base, {
                    titulo: tituloEpisodio.trim() || `Episódio ${base.episodios.length + 1}`,
                    scenes: cenas,
                    personagensIds: personagens.map(p => String(p.id))
                  });
                  setSerieAtual(proxima);
                  setTituloEpisodio('');
                  setMensagem(`Episódio ${proxima.episodios[proxima.episodios.length - 1].codigo} adicionado ao planejamento local.`);
                }}
              >
                Registrar cenas atuais como episódio
              </button>
              {serieAtual.episodios.length > 0 && (() => {
                const val = validarContinuidadeSerie(serieAtual);
                return (
                  <div style={{ fontSize: 12, color: '#d4d4d8' }}>
                    <div style={{ marginBottom: 4 }}>
                      Continuidade: {val.consistente ? '✓ consistente' : `${val.alertas.length} alerta(s)`}
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {serieAtual.episodios.map(ep => (
                        <li key={ep.codigo}>{ep.codigo} — {ep.titulo} ({ep.totalCenas} cenas)</li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
            </div>
          </details>
        </section>
      )}

      {aba === 'previa' && (
        <section className="ms-section" style={{ maxWidth: 1000, margin: 'auto' }}>
          <div className="ms-page-head">
            <div>
              <span className="ms-eyebrow">Monitor</span>
              <h2 className="ms-title">Prévia do vídeo</h2>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#d4d4d8' }}>
              <input
                type="checkbox"
                checked={mostrarLegendasQueimadas}
                onChange={e => setMostrarLegendasQueimadas(e.target.checked)}
              />
              Legendas queimadas
            </label>
          </div>

          {cenas.length === 0 ? (
            <div className="ms-card" style={{ textAlign: 'center', padding: 36 }}>
              <p className="ms-subtitle" style={{ margin: '0 auto 14px' }}>Crie uma história primeiro para assistir à prévia.</p>
              <button className="ms-btn ms-btn-primary" onClick={() => setAba('projeto')}>Ir para Roteiro & Cenas</button>
            </div>
          ) : (
            <>
              {(() => {
                const fmtPrevia = resolverFormatoVideo(aspectRatio);
                return (
                  <div className="ms-card" style={{ padding: 10, background: '#000', display: 'flex', justifyContent: 'center' }}>
                    <Player
                      component={VideoComposition}
                      inputProps={{ ...propsPrevia, videoType, aspectRatio }}
                      durationInFrames={duracaoPreviaFrames}
                      compositionWidth={fmtPrevia.width}
                      compositionHeight={fmtPrevia.height}
                      fps={FPS}
                      controls
                      style={{
                        width: '100%',
                        maxWidth: aspectRatio === '9:16' ? 400 : aspectRatio === '1:1' ? 660 : '100%',
                        borderRadius: 8
                      }}
                    />
                  </div>
                );
              })()}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                <button className="ms-btn ms-btn-primary" disabled={gerando || gerandoAudio} onClick={gerarVideo}>
                  {gerando ? 'Exportando...' : 'Exportar MP4 1080p'}
                </button>
                <button className="ms-btn ms-btn-secondary" disabled={gerandoSonic} onClick={gerarTrilhaSonic}>
                  {gerandoSonic ? 'Gerando...' : 'Gerar trilha & SFX (Sonic)'}
                </button>
                <button className="ms-btn ms-btn-secondary" onClick={baixarLegendasProjeto}>
                  Baixar legendas SRT
                </button>
                <button className="ms-btn ms-btn-ghost" onClick={() => setAba('agentes')}>
                  Revisar com 12 Agentes
                </button>
              </div>
              {(() => {
                const plano = planejarSegmentosRender({
                  scenes: cenas,
                  sceneDurations
                });
                const blocosLeg = gerarBlocosLegenda({ scenes: cenas, sceneDurations, characters: personagens });
                const acessibilidade = validarVelocidadeLeitura(blocosLeg, 20);
                return (
                  <div className="ms-help" style={{ marginTop: 10 }}>
                    Plano de render: {plano.totalSegmentos} segmento(s) • {plano.totalSegundos.toFixed(1)}s{plano.tem3D ? ' • inclui 3D WebGL (swangle)' : ' • 2D rápido'}
                    {blocosLeg.length > 0 && (
                      <> • Legendas: {acessibilidade.acessivel ? '✓ ritmo confortável' : `${acessibilidade.alertas.length} trecho(s) rápido(s) (>20 cps)`}</>
                    )}
                  </div>
                );
              })()}

              {sonicPacote?.trilha && (
                <div className="ms-card" style={{ marginTop: 14 }}>
                  <div className="ms-meta" style={{ marginBottom: 6 }}>
                    SONIC • {sonicPacote.licenca}
                  </div>
                  <p className="ms-help" style={{ marginBottom: 8 }}>{sonicPacote.trilha.descricao}</p>
                  <audio controls src={new URL(sonicPacote.trilha.audioUrl, `${VOICE_API_URL}/`).href} style={{ width: '100%' }} />
                </div>
              )}
            </>
          )}

          {videoUrl && (
            <div className="ms-card" style={{ marginTop: 20 }}>
              <h3 className="ms-card-title">Vídeo pronto (Full HD)</h3>

              <video
                src={videoUrl}
                controls
                style={{ width: '100%', borderRadius: 10, background: '#000' }}
              />

              <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                <a
                  href={videoUrl}
                  download={nomeArquivoDownload(titulo)}
                  className="ms-btn ms-btn-primary"
                >
                  Baixar MP4
                </a>
                <button className="ms-btn ms-btn-secondary" onClick={() => setAba('videos')}>
                  Ver na Biblioteca
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {aba === 'videos' && (
        <section className="ms-section" style={{ maxWidth: 960, margin: 'auto' }}>
          <div className="ms-page-head">
            <div>
              <span className="ms-eyebrow">Arquivo</span>
              <h2 className="ms-title">Biblioteca de vídeos</h2>
              <p className="ms-subtitle">Vídeos finais salvos localmente neste aparelho e na nuvem autenticada.</p>
            </div>
            <div className="ms-badge">{videosSalvos.length + videosNuvem.length} vídeo(s)</div>
          </div>

          {videosSalvos.length === 0 && videosNuvem.length === 0 ? (
            <div className="ms-card" style={{ textAlign: 'center', padding: 36 }}>
              <h3 style={{ marginTop: 0 }}>Nenhum vídeo salvo ainda</h3>
              <p className="ms-subtitle" style={{ margin: '0 auto 18px' }}>Quando você exportar um vídeo, ele aparecerá aqui.</p>
              <button className="ms-btn ms-btn-primary" onClick={() => setAba('projeto')}>
                Criar meu primeiro vídeo
              </button>
            </div>
          ) : (
            <>
              {videosSalvos.map(video => (
                <article key={video.id} className="ms-card" style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    <h3 style={{ margin: 0 }}>{video.titulo}</h3>
                    <span className="ms-badge">Local</span>
                  </div>
                  <p className="ms-help" style={{ marginBottom: 10 }}>
                    Salvo em: {new Date(video.data).toLocaleString('pt-BR')}
                  </p>

                  {urlsVideos[video.id] && (
                    <video src={urlsVideos[video.id]} controls style={{ width: '100%', borderRadius: 10, background: '#000' }} />
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                    {urlsVideos[video.id] && (
                      <a href={urlsVideos[video.id]} download={nomeArquivoDownload(video.titulo)} className="ms-btn ms-btn-primary">
                        Baixar MP4
                      </a>
                    )}
                    <button className="ms-btn ms-btn-secondary" onClick={() => mudarNomeVideo(video)}>
                      Renomear
                    </button>
                    <button className="ms-btn ms-btn-danger" onClick={() => apagarVideo(video.id)}>
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
              {videosNuvem.map(video => (
                <article key={`cloud-${video.id}`} className="ms-card" style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    <h3 style={{ margin: 0 }}>{video.titulo}</h3>
                    <span className="ms-badge light">Nuvem</span>
                  </div>
                  <p className="ms-help" style={{ marginBottom: 10 }}>
                    Armazenado com segurança · {new Date(video.data).toLocaleString('pt-BR')}
                  </p>
                  {urlsNuvem[video.id] && <video src={urlsNuvem[video.id]} controls style={{ width: '100%', borderRadius: 10, background: '#000' }} />}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                    {!urlsNuvem[video.id] ? (
                      <button
                        className="ms-btn ms-btn-primary"
                        disabled={abrindoNuvem === video.id}
                        onClick={() => abrirVideoNuvem(video)}
                      >
                        {abrindoNuvem === video.id ? 'Abrindo...' : 'Abrir vídeo'}
                      </button>
                    ) : (
                      <a href={urlsNuvem[video.id]} download={nomeArquivoDownload(video.titulo)} className="ms-btn ms-btn-primary">
                        Baixar MP4
                      </a>
                    )}
                    <button className="ms-btn ms-btn-secondary" onClick={() => renomearVideoNuvem(video)}>
                      Renomear
                    </button>
                    <button className="ms-btn ms-btn-danger" onClick={() => apagarVideoNuvem(video)}>
                      Excluir da nuvem
                    </button>
                  </div>
                </article>
              ))}
            </>
          )}
        </section>
      )}
      </main>
    </div>
  );
}
