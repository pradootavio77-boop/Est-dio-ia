
import express from 'express';
import cors from 'cors';
import { renderVideo } from './render-service.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    engine: 'Estudio IA',
    renderer: 'Remotion'
  });
});

app.post('/api/render', async (req, res) => {
  try {
    const {
      title,
      background,
      durationInSeconds
    } = req.body;

    const output = await renderVideo({
      title,
      background,
      durationInSeconds
    });

    res.download(output);
  } catch (error) {
    console.error('Erro ao renderizar:', error);

    res.status(500).json({
      error: 'Falha ao gerar o vídeo.',
      details: error.message
    });
  }
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Estúdio IA online na porta ${PORT}`);
});
