
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderVideo } from './render-service.js';

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json({ limit: '20mb' }));

app.get('/api/status', (req, res) => {
  res.json({
    sucesso: true,
    mensagem: 'Servidor do Estúdio IA funcionando!'
  });
});

app.get('/api/personagens', (req, res) => {
  res.json({ personagens: [] });
});

app.post('/api/render', async (req, res) => {
  try {
    const {
      title,
      background,
      durationInSeconds,
      characters,
      scenes,
      audio
    } = req.body || {};

    const duracao = Math.min(
      60,
      Math.max(1, Number(durationInSeconds) || 10)
    );

    const resultado = await renderVideo({
      title: title || 'Meu vídeo',
      background: background || '#101a35',
      durationInSeconds: duracao,
      characters: Array.isArray(characters) ? characters : [],
      scenes: Array.isArray(scenes) ? scenes : [],
      audio: audio || null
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
      mensagem: 'Não foi possível gerar o vídeo.'
    });
  }
});

app.use('/videos', express.static(path.join(__dirname, 'out')));

app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Estúdio IA funcionando na porta ${PORT}`);
});
