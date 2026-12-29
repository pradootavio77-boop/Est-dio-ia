import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { gerarPacoteSonic, converterWavMonoParaEstereo44k } from '../server/sonicService.js';
import { gerarNarracaoComFallback } from '../server/ttsService.js';

test('converterWavMonoParaEstereo44k produz WAV 44,1 kHz estéreo válido com áudio real', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'sonic-44k-'));
  try {
    const pacote = await gerarPacoteSonic({
      outputDir: tmp,
      genero: 'Aventura',
      scenes: [{ name: 'C1', durationInSeconds: 2 }],
      sceneDurations: [2],
      incluirMusica: true,
      incluirSfx: false,
      provedor: 'procedural_local'
    });
    const musicClip = pacote.audioClips.find(c => c.tipo === 'musica');
    assert.ok(musicClip?.fileName);
    const monoBuf = await fs.readFile(path.join(tmp, musicClip.fileName));
    const stereoBuf = converterWavMonoParaEstereo44k(monoBuf);

    assert.equal(stereoBuf.toString('ascii', 0, 4), 'RIFF');
    assert.equal(stereoBuf.toString('ascii', 8, 12), 'WAVE');
    assert.equal(stereoBuf.readUInt16LE(22), 2);       // 2 canais (estéreo)
    assert.equal(stereoBuf.readUInt32LE(24), 44100);   // 44,1 kHz
    assert.equal(stereoBuf.readUInt32LE(28), 176400);  // byteRate = 44100 * 2 * 2
    assert.ok(stereoBuf.length > monoBuf.length * 3);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

test('gerarNarracaoComFallback usa EdgeTTS quando disponível', async () => {
  const res = await gerarNarracaoComFallback({
    texto: 'Olá, mundo!',
    edgeExecutor: async ({ outputPath }) => ({ outputPath, formato: 'mp3', tamanhoBytes: 4096 })
  });
  assert.equal(res.ok, true);
  assert.equal(res.provedor, 'edge_tts');
  assert.equal(res.fallbackUsado, false);
  assert.equal(res.tentativas.length, 0);
});

test('gerarNarracaoComFallback faz failover EdgeTTS (502) -> Piper local', async () => {
  const res = await gerarNarracaoComFallback({
    texto: 'Teste de fallback',
    edgeExecutor: async () => { throw new Error('Unexpected server response: 502'); },
    piperExecutor: async ({ outputPath }) => ({ outputPath, formato: 'wav', tamanhoBytes: 8192 })
  });
  assert.equal(res.ok, true);
  assert.equal(res.provedor, 'piper_local');
  assert.equal(res.fallbackUsado, true);
  assert.equal(res.tentativas.length, 1);
  assert.equal(res.tentativas[0].provedor, 'edge_tts');
});

test('gerarNarracaoComFallback usa áudio enviado pelo cliente se TTS falhar e avisa honestamente se não houver nada', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tts-fb-'));
  try {
    const userAudio = path.join(tmp, 'voz_cliente.wav');
    await fs.writeFile(userAudio, Buffer.alloc(128, 1));

    const comUpload = await gerarNarracaoComFallback({
      texto: 'Fala',
      audioUsuarioPath: userAudio,
      edgeExecutor: async () => { throw new Error('502'); },
      piperExecutor: async () => { throw new Error('Piper ausente'); }
    });
    assert.equal(comUpload.ok, true);
    assert.equal(comUpload.provedor, 'usuario_upload');
    assert.equal(comUpload.fallbackUsado, true);

    const semNada = await gerarNarracaoComFallback({
      texto: 'Fala',
      edgeExecutor: async () => { throw new Error('502'); },
      piperExecutor: async () => { throw new Error('Piper ausente'); }
    });
    assert.equal(semNada.ok, false);
    assert.equal(semNada.provedor, null);
    assert.equal(semNada.tentativas.length, 2);
    assert.match(semNada.aviso, /indisponível/i);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
