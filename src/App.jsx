import React, { useState, useEffect, useRef } from 'react';
import { Player } from '@remotion/player';
import { renderMediaOnWeb, canRenderMediaOnWeb } from '@remotion/web-renderer';
import CharacterCreator from './CharacterCreator.jsx';
import EditorCenas from './EditorCenas.jsx';
import VideoComposition from './VideoComposition.jsx';
import AIConnections from './AIConnections.jsx';
import AgentsPanel from './AgentsPanel.jsx';
import { supabase } from './supabase.js';
import { generateStory } from './storyEngine.js';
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
  const [quantidadeCenas, setQuantidadeCenas] = useState(5);
  const [provedorIA, setProvedorIA] = useState('gemini');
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
  const [videosNuvem, setVideosNuvem] = useState([]);
  const [urlsNuvem, setUrlsNuvem] = useState({});
  const [abrindoNuvem, setAbrindoNuvem] = useState('');
  const urlsNuvemRef = useRef({});

  useEffect(() => {
    urlsNuvemRef.current = urlsNuvem;
  }, [urlsNuvem]);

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
        durationInSeconds: duracaoCalculada,
        characters: personagensDaHistoria,
        scenes: cenas,
        sceneDurations,
        audioClips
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
      setMensagem('Configure VITE_VOICE_API_URL para gerar legendas SRT.');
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
          ['inicio', 'Início'],
          ['personagens', 'Personagens'],
          ['criar', 'Criar personagem'],
          ['projeto', 'Criar história'],
          ['editor', '✏️ Editar cenas'],
          ['previa', 'Prévia do vídeo'],
          ['agentes', '🤖 Equipe IA'],
          ['videos', '📁 Meus vídeos'],
          ['conexoes', '🔌 Conexões de IA']
        ].map(([id, nome]) => (
          <button
            key={id}
            onClick={() => {
              setAba(id);
              if (id === 'videos') carregarVideos();
            }}
            style={{
              ...buttonStyle,
              background: aba === id ? '#7547ff' : '#202943'
            }}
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
              setMensagem(`✅ Direção da equipe aplicada (${res.scenes.length} cenas). Revise e gere a narração.`);
            }
          }}
        />
      )}

      {aba === 'inicio' && (
        <section style={{ textAlign: 'center' }}>
          <h2>Bem-vindo ao Estúdio IA!</h2>
          <p>Crie personagens, invente histórias e transforme tudo em vídeo.</p>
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
              <article key={p.id || i} style={{
                background: '#18223b',
                padding: 15,
                borderRadius: 12,
                marginBottom: 12,
                display: 'flex',
                gap: 14,
                alignItems: 'flex-start',
                flexWrap: 'wrap'
              }}>
                {p.image && (
                  <img
                    src={p.image}
                    alt={p.name || 'Personagem'}
                    style={{
                      width: 96,
                      height: 128,
                      objectFit: 'contain',
                      borderRadius: 10,
                      background: '#101426',
                      flexShrink: 0
                    }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 200 }}>
                  <h3 style={{ marginTop: 0 }}>{p.name || 'Personagem sem nome'}</h3>
                  <p>{p.description || 'Sem descrição'}</p>
                  <p style={{ fontSize: 13, color: '#b8c4df' }}>
                    Estilo: {p.style || 'Não informado'}
                    {p.bodyType ? ` • Porte: ${p.bodyType}` : ''}
                    {p.outfit ? ` • Roupa: ${p.outfit}` : ''}
                    {Array.isArray(p.versions) && p.versions.length > 0
                      ? ` • ${p.versions.length} versão(ões)`
                      : ''}
                  </p>
                  {Array.isArray(p.palette) && p.palette.length > 0 && (
                    <div style={{ display: 'flex', gap: 5, marginBottom: 10 }}>
                      {p.palette.map((cor, idx) => (
                        <span
                          key={`${cor}-${idx}`}
                          title={cor}
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            background: cor,
                            border: '1px solid rgba(255,255,255,0.4)'
                          }}
                        />
                      ))}
                    </div>
                  )}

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
                    style={{ ...buttonStyle, background: '#b83d55' }}
                    onClick={() => excluirPersonagem(p.id)}
                  >
                    🗑️ Excluir
                  </button>
                </div>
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
              onChange={atualizarCenasEditadas}
              sceneDurations={sceneDurations}
              onDurationsChange={atualizarDuracoesEditadas}
            />
          )}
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
          />          <div style={{
            background: '#18223b',
            border: '1px solid #394565',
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
                background: '#168b73',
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
                background: '#18223b',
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
              background: '#18223b',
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
                  ✓ {audioClips.length} trechos de áudio gerados.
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
                {gerando ? 'Gerando...' : '🎥 Exportar vídeo MP4'}
              </button>
            </>
          )}
        </section>
      )}

      {aba === 'previa' && (
        <section style={{ maxWidth: 1000, margin: 'auto' }}>
          <h2>🎬 Prévia do vídeo</h2>

          {cenas.length === 0 ? (
            <p>Crie uma história primeiro para assistir à prévia.</p>
          ) : (
            <>
              <Player
                component={VideoComposition}
                inputProps={propsPrevia}
                durationInFrames={duracaoPreviaFrames}
                compositionWidth={1920}
                compositionHeight={1080}
                fps={FPS}
                controls
                style={{ width: '100%', maxWidth: '100%' }}
              />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                <button
                  style={{ ...buttonStyle, background: '#0e7490' }}
                  onClick={baixarLegendasProjeto}
                >
                  ⬇️ Baixar legendas SRT
                </button>
                <button
                  style={{ ...buttonStyle, background: '#303c5c' }}
                  onClick={() => setAba('agentes')}
                >
                  🛡️ Revisar com Guardião / 12 Agentes
                </button>
              </div>
            </>
          )}

          {videoUrl && (
            <div style={{ marginTop: 20 }}>
              <h3>Vídeo pronto!</h3>

              <video
                src={videoUrl}
                controls
                style={{ width: '100%', borderRadius: 12 }}
              />

              <a
                href={videoUrl}
                download={nomeArquivoDownload(titulo)}
                style={{
                  display: 'block',
                  marginTop: 15,
                  color: '#a78bfa',
                  fontWeight: 'bold'
                }}
              >
                ⬇️ Baixar vídeo MP4
              </a>

              <p>Também tentamos guardar uma cópia em Meus vídeos.</p>
            </div>
          )}
        </section>
      )}

      {aba === 'videos' && (
        <section style={{ maxWidth: 900, margin: 'auto' }}>
          <h2>📁 Meus vídeos</h2>
          <p>Seus vídeos guardados neste aparelho e navegador.</p>

          {videosSalvos.length === 0 && videosNuvem.length === 0 ? (
            <div style={{
              background: '#18223b',
              padding: 22,
              borderRadius: 12,
              textAlign: 'center'
            }}>
              <h3>Nenhum vídeo salvo ainda</h3>
              <p>Quando você exportar um vídeo, ele aparecerá aqui.</p>

              <button
                style={buttonStyle}
                onClick={() => setAba('projeto')}
              >
                Criar meu primeiro vídeo
              </button>
            </div>
          ) : (
            <>
              <p>{videosSalvos.length + videosNuvem.length} vídeo(s) disponível(is)</p>

              {videosSalvos.map(video => (
                <article key={video.id} style={{
                  background: '#18223b',
                  padding: 15,
                  borderRadius: 12,
                  marginBottom: 18
                }}>
                  <h3>{video.titulo}</h3>

                  <p style={{ color: '#aab4d0' }}>
                    Salvo em: {new Date(video.data).toLocaleString('pt-BR')}
                  </p>

                  {urlsVideos[video.id] && (
                    <video
                      src={urlsVideos[video.id]}
                      controls
                      style={{ width: '100%', borderRadius: 10 }}
                    />
                  )}

                  <div style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginTop: 12
                  }}>
                    {urlsVideos[video.id] && (
                      <a
                        href={urlsVideos[video.id]}
                        download={nomeArquivoDownload(video.titulo)}
                        style={{
                          ...buttonStyle,
                          textDecoration: 'none',
                          display: 'inline-block'
                        }}
                      >
                        ⬇️ Baixar
                      </a>
                    )}

                    <button
                      style={buttonStyle}
                      onClick={() => mudarNomeVideo(video)}
                    >
                      ✏️ Renomear
                    </button>

                    <button
                      style={{ ...buttonStyle, background: '#b83d55' }}
                      onClick={() => apagarVideo(video.id)}
                    >
                      🗑️ Excluir
                    </button>
                  </div>
                </article>
              ))}
              {videosNuvem.map(video => (
                <article key={`cloud-${video.id}`} style={{
                  background: '#18223b', padding: 15, borderRadius: 12, marginBottom: 18
                }}>
                  <h3>{video.titulo}</h3>
                  <p style={{ color: '#aab4d0' }}>Armazenado com segurança na nuvem · {new Date(video.data).toLocaleString('pt-BR')}</p>
                  {urlsNuvem[video.id] && <video src={urlsNuvem[video.id]} controls style={{ width: '100%', borderRadius: 10 }} />}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                    {!urlsNuvem[video.id] ? (
                      <button
                        style={{ ...buttonStyle, opacity: abrindoNuvem === video.id ? 0.7 : 1 }}
                        disabled={abrindoNuvem === video.id}
                        onClick={() => abrirVideoNuvem(video)}
                      >
                        {abrindoNuvem === video.id ? '⏳ Abrindo...' : '▶️ Abrir vídeo'}
                      </button>
                    ) : (
                      <a href={urlsNuvem[video.id]} download={nomeArquivoDownload(video.titulo)} style={{ ...buttonStyle, textDecoration: 'none' }}>⬇️ Baixar MP4</a>
                    )}
                  </div>
                </article>
              ))}
            </>
          )}
        </section>
      )}
    </main>
  );
}
