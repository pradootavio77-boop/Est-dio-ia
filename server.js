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
    mensagem: 'Servidor do Estúdio IA funcionando!',
    geminiConfigurado: Boolean(process.env.GEMINI_API_KEY)
  });
});

// INTELIGÊNCIA ARTIFICIAL - GEMINI
app.post('/api/organizar-roteiro', async (req, res) => {
  try {
    const chave = process.env.GEMINI_API_KEY;

    if (!chave) {
      return res.status(500).json({
        sucesso: false,
        mensagem: 'A chave do Gemini não está configurada no servidor.'
      });
    }

    const {
      roteiro,
      genero = 'Aventura',
      personagens = [],
      quantidadeCenas = 5
    } = req.body || {};

    if (!roteiro || typeof roteiro !== 'string' || !roteiro.trim()) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Envie um roteiro para a inteligência artificial.'
      });
    }

    if (roteiro.length > 30000) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'O roteiro deve ter no máximo 30 mil caracteres.'
      });
    }

    const quantidade = Math.min(
      20,
      Math.max(1, Number(quantidadeCenas) || 5)
    );

    const nomesPersonagens = Array.isArray(personagens)
      ? personagens.map(p => ({
          nome: p.name || 'Personagem',
          descricao: p.description || '',
          estilo: p.style || ''
        }))
      : [];

    const instrucao = `
Você é o roteirista profissional do Estúdio IA.

Sua tarefa é transformar o roteiro enviado em cenas cinematográficas
organizadas, mantendo a história original.

REGRAS:
1. Preserve os acontecimentos e a intenção do roteiro.
2. Não invente mudanças que contradigam a história.
3. Organize os acontecimentos em ${quantidade} cenas.
4. Cada cena deve ter uma descrição visual clara e detalhada.
5. Identifique corretamente quem fala em cada diálogo.
6. Não misture falas com descrições visuais.
7. Distribua os acontecimentos em começo, desenvolvimento e conclusão.
8. Evite repetir descrições e diálogos.
9. Use os personagens fornecidos quando forem adequados.
10. Escreva em português brasileiro.

GÊNERO: ${genero}

PERSONAGENS DISPONÍVEIS:
${JSON.stringify(nomesPersonagens)}

ROTEIRO ORIGINAL:
${roteiro}

Responda SOMENTE com JSON válido, neste formato:

{
  "title": "Título da história",
  "scenes": [
    {
      "name": "Nome da cena",
      "description": "Descrição visual do que acontece",
      "dialogue": "Nome do personagem: fala",
      "action": "conversar",
      "background": "#172554"
    }
  ]
}

O campo dialogue pode ficar vazio quando não houver fala.
O campo action deve usar uma destas opções:
parado, conversar, reagir, apontar, andar, correr, comemorar.

O campo background deve conter uma cor hexadecimal.
`;

    const respostaGemini = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': chave
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: instrucao }]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        })
      }
    );

    const dadosGemini = await respostaGemini.json();

    if (!respostaGemini.ok) {
      console.error('Erro Gemini:', dadosGemini);

      return res.status(502).json({
        sucesso: false,
        mensagem: dadosGemini.error?.message ||
          'O Gemini não conseguiu processar o roteiro.'
      });
    }

    const textoGerado =
      dadosGemini.candidates?.[0]?.content?.parts
        ?.map(parte => parte.text || '')
        .join('')
        .trim();

    if (!textoGerado) {
      throw new Error('O Gemini não retornou uma história.');
    }

    const historia = JSON.parse(
      textoGerado.replace(/^```json\s*/i, '').replace(/\s*```$/, '')
    );

    if (!Array.isArray(historia.scenes) || !historia.scenes.length) {
      throw new Error('A inteligência artificial não criou cenas válidas.');
    }

    const cenas = historia.scenes.map((cena, indice) => ({
      id: `gemini-scene-${Date.now()}-${indice}`,
      name: String(cena.name || `Cena ${indice + 1}`),
      description: String(cena.description || ''),
      dialogue: String(cena.dialogue || ''),
      action: [
        'parado',
        'conversar',
        'reagir',
        'apontar',
        'andar',
        'correr',
        'comemorar'
      ].includes(cena.action)
        ? cena.action
        : 'parado',
      background: /^#[0-9a-fA-F]{6}$/.test(cena.background || '')
        ? cena.background
        : '#172554',
      durationInSeconds: 5
    }));

    res.json({
      sucesso: true,
      mensagem: 'Roteiro organizado pela inteligência artificial!',
      title: String(historia.title || 'Minha história'),
      scenes: cenas
    });

  } catch (erro) {
    console.error('Erro ao organizar roteiro com Gemini:', erro);

    res.status(500).json({
      sucesso: false,
      mensagem: erro.message ||
        'Não foi possível organizar o roteiro.'
    });
  }
});// TESTE DE VOZ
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
