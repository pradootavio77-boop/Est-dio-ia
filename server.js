
import express from 'express';
import cors from 'cors';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const app = express();

app.use(cors());
app.use(express.json());

app.post('/api/render', async (req, res) => {
  try {
    const { title, background } = req.body;

    const serveUrl = await bundle({
      entryPoint: './src/remotion.jsx'
    });

    const composition = await selectComposition({
      serveUrl,
      id: 'EstudioIA',
      inputProps: {
        title: title || 'Meu vídeo',
        background: background || '#101a35'
      }
    });

    const outputLocation = './out/video.mp4';

    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      outputLocation
    });

    res.download(outputLocation);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Não foi possível renderizar o vídeo.'
    });
  }
});

app.listen(3001, () => {
  console.log('Motor Estúdio IA iniciado na porta 3001');
});
