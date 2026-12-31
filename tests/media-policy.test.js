import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {
  prepararOpcoesRender,
  midiaSegura,
  resolverMidiasParaRender
} from '../server/mediaPolicy.js';

const porta = 3000;

test('aceita imagem data: e áudio do próprio servidor, sempre via 127.0.0.1', () => {
  assert.equal(midiaSegura('data:image/png;base64,AAAA', 'imagem', porta), 'data:image/png;base64,AAAA');
  assert.equal(
    midiaSegura('https://qualquer-host.example/videos/voz-1-ab.mp3?x=1', 'audio', porta),
    'http://127.0.0.1:3000/videos/voz-1-ab.mp3'
  );
});

test('recusa endereços externos, internos e de arquivo', () => {
  for (const url of [
    'http://169.254.169.254/latest/meta-data/',
    'http://localhost:3000/api/status',
    'https://exemplo.com/foto.png',
    'file:///etc/passwd',
    'https://x.example/videos/../etc/passwd',
    'https://x.example/videos/%2e%2e%2fsegredo.mp3',
    'data:text/html,<script></script>'
  ]) {
    assert.throws(() => midiaSegura(url, 'imagem', porta), { status: 400 }, url);
    assert.throws(() => midiaSegura(url, 'audio', porta), { status: 400 }, url);
  }
});

test('limpa todos os campos que chegam ao Chromium', () => {
  const r = prepararOpcoesRender(
    {
      background: 'url(http://10.0.0.1/a)',
      scenes: [{ name: 'a', background: 'url(http://10.0.0.1/b)' }, { background: '#172554' }, null],
      characters: [{ name: 'Lia', skin: 'url(http://10.0.0.1/c)', accentColor: '#7357ed', image: '' }],
      audioClips: [{ src: '', fromFrame: 0 }]
    },
    { porta }
  );
  assert.equal(r.background, '#101a35');
  assert.equal(r.scenes[0].background, undefined);
  assert.equal(r.scenes[1].background, '#172554');
  assert.equal(r.characters[0].skin, undefined);
  assert.equal(r.characters[0].accentColor, '#7357ed');
  assert.equal(r.audioClips.length, 0);
  assert.throws(
    () => prepararOpcoesRender({ characters: [{ image: 'http://10.0.0.1/x.png' }] }, { porta }),
    { status: 400 }
  );
});

test('resolverMidiasParaRender converte áudio local do próprio usuário em data: URI', async t => {
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-media-policy-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  await writeFile(path.join(outputDir, 'voz-1-ab.mp3'), Buffer.from('mp3-bytes'));
  const options = prepararOpcoesRender(
    { audioClips: [{ src: '/videos/voz-1-ab.mp3', fromFrame: 0 }] },
    { porta }
  );
  const donos = new Map([['voz-1-ab.mp3', 'user-a']]);
  const out = await resolverMidiasParaRender(options, {
    userId: 'user-a',
    outputDir,
    temporaryMediaOwners: donos
  });
  assert.equal(out.audioClips[0].src, `data:audio/mpeg;base64,${Buffer.from('mp3-bytes').toString('base64')}`);
});

test('resolverMidiasParaRender recusa áudio de outro usuário, imagem local e arquivo ausente', async t => {
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-media-policy-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  await writeFile(path.join(outputDir, 'voz-1-ab.mp3'), Buffer.from('mp3-bytes'));
  const options = prepararOpcoesRender(
    { audioClips: [{ src: '/videos/voz-1-ab.mp3' }] },
    { porta }
  );
  await assert.rejects(
    resolverMidiasParaRender(options, {
      userId: 'user-b',
      outputDir,
      temporaryMediaOwners: new Map([['voz-1-ab.mp3', 'user-a']])
    }),
    { status: 400 }
  );

  const imagem = prepararOpcoesRender(
    { scenes: [{ imageData: '/videos/foto-1.png' }] },
    { porta }
  );
  await assert.rejects(
    resolverMidiasParaRender(imagem, {
      userId: 'user-a',
      outputDir,
      temporaryMediaOwners: new Map()
    }),
    { status: 400 }
  );

  const ausente = prepararOpcoesRender(
    { audioClips: [{ src: '/videos/voz-ausente.mp3' }] },
    { porta }
  );
  await assert.rejects(
    resolverMidiasParaRender(ausente, {
      userId: 'user-a',
      outputDir,
      temporaryMediaOwners: new Map([['voz-ausente.mp3', 'user-a']])
    }),
    { status: 400 }
  );
});
