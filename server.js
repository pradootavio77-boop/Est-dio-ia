
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { EdgeTTS } from 'node-edge-tts';
import { renderVideo } from './render-service.js';

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.join(__dirname, 'out');

app.use(cors());
app.use(express.json({ limit: '20mb' }));

app.get('/api/status', (req, res) => {
  res.json({
    sucesso: true,
    mensagem: 'Servidor do Estúdio IA funcionando!'
  });
});

// TESTE DE VOZ
app.get('/api/testar-voz', async (req, res) => {
  try {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });

    const nomeArquivo = `teste-voz-${Date.now()}.mp3`;
    const caminhoArquivo = path.join(OUTPUT_DIR, nomeArquivo);

    const tts = new EdgeTTS({
      voice: 'pt-BR-FranciscaNeural',
      lang: 'pt-BR',
      timeout: 60000
    });

    await tts.ttsPromise(
      'Olá! Eu sou a voz do Estúdio IA. Agora nossas histórias poderão ganhar vida!',
      caminhoArquivo
    );

    res.sendFile(caminhoArquivo);
  } catch (erro) {
    console.error('Erro no teste de voz:', erro);
    res.status(500).send('Não foi possível gerar a voz.');
  }
});

app.get('/api/personagens', (req, res) => {
  res.json({ personagens: [] });
});

// GERAÇÃO DE VOZ
app.post('/api/voz', async (req, res) => {
  try {
    const { texto, voz } = req.body || {};

    if (!texto || typeof texto !== 'string' || !texto.trim()) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Digite um texto para gerar a voz.'
      });
    }

    if (texto.length > 1000) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'O texto deve ter até 1000 caracteres por trecho.'
      });
    }

    const vozesPermitidas = [
      'pt-BR-FranciscaNeural',
      'pt-BR-AntonioNeural'
    ];

    const vozEscolhida = vozesPermitidas.includes(voz)
      ? voz
      : 'pt-BR-FranciscaNeural';

    await fs.mkdir(OUTPUT_DIR, { recursive: true });

    const nomeArquivo = `voz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp3`;
    const caminhoArquivo = path.join(OUTPUT_DIR, nomeArquivo);

    const tts = new EdgeTTS({
      voice: vozEscolhida,
      lang: 'pt-BR',
      outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
      timeout: 60000
    });

    await tts.ttsPromise(texto.trim(), caminhoArquivo);

    res.json({
      sucesso: true,
      mensagem: 'Áudio gerado!',
      voz: vozEscolhida,
      audioUrl: `/videos/${nomeArquivo}`
    });

  } catch (erro) {
    console.error('Erro ao gerar voz:', erro);

    res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível gerar a voz. Tente novamente.'
    });
  }
});

// GERAÇÃO DE VÍDEO
app.post('/api/render', async (req, res) => {
  try {
    const {
      title,
      background,
      durationInSeconds,
      characters,
      scenes,
      sceneDurations,
      audioClips
    } = req.body || {};

    const duracao = Math.min(
      1800,
      Math.max(1, Number(durationInSeconds) || 10)
    );

    const resultado = await renderVideo({
      title: title || 'Meu vídeo',
      background: background || '#101a35',
      durationInSeconds: duracao,
      characters: Array.isArray(characters) ? characters : [],
      scenes: Array.isArray(scenes) ? scenes : [],
      sceneDurations: Array.isArray(sceneDurations)
        ? sceneDurations
        : [],
      audioClips: Array.isArray(audioClips)
        ? audioClips
        : []
    });

    res.json({
      sucesso: true,
      mensagem: 'Vídeo criado!',
      videoUrl: `/videos/${resultado.fileName}`
    });

  } catch (erro) {
    console.error('Erro ao gerar vídeo:', erro);

    res.status(500).json({
      sucesso: false,
      mensagem: erro.message || 'Não foi possível gerar o vídeo.'
    });
  }
});

app.use('/videos', express.static(OUTPUT_DIR));
app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Estúdio IA funcionando na porta ${PORT}`);
});
