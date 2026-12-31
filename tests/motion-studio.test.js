import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  normalizarPersonagem,
  montarPromptConsistencia,
  identificarOrador,
  calcularVisemaFala,
  criarSnapshotVersao
} from '../src/characterSchema.js';
import {
  listarProvedoresSonic,
  sintetizarTrilhaBuffer,
  sintetizarSfxBuffer,
  inspecionarArquivoWav,
  gerarPacoteSonic
} from '../server/sonicService.js';

test('characterSchema normaliza atributos 2D/3D, acessórios e gera prompt consistente', () => {
  const p = normalizarPersonagem({
    id: 'char-1',
    name: 'Maya',
    style: '3D',
    hairStyle: 'cacheado',
    hairColor: '#111111',
    faceShape: 'redondo',
    eyeStyle: 'grande',
    outfitColor: '#222222',
    accessoriesList: ['oculos', 'capa', 'invalido_ignorar'],
    expression: 'Feliz'
  });

  assert.equal(p.hairStyle, 'cacheado');
  assert.deepEqual(p.accessoriesList, ['oculos', 'capa']);
  const prompt = montarPromptConsistencia(p, 'Trocar capa por branca');
  assert.match(prompt, /Maya/);
  assert.match(prompt, /Cacheado/);
  assert.match(prompt, /Óculos/);
  assert.match(prompt, /Capa/);
  assert.match(prompt, /Trocar capa por branca/);

  const snap = criarSnapshotVersao(p, 'Teste');
  assert.equal(snap.hairStyle, 'cacheado');
  assert.deepEqual(snap.accessoriesList, ['oculos', 'capa']);
});

test('identificarOrador seleciona apenas o personagem correto (evita todos falando juntos)', () => {
  const elenco = [
    { id: '1', name: 'Lucas' },
    { id: '2', name: 'Maya' }
  ];
  assert.equal(identificarOrador({ dialogue: 'Maya: Vamos entrar no portal!' }, elenco), '2');
  assert.equal(identificarOrador({ dialogue: 'Fala sem nome', speakerId: '1' }, elenco), '1');
  assert.equal(identificarOrador({ dialogue: '' }, elenco), null);
});

test('calcularVisemaFala varia de forma determinística durante a fala e fecha em silêncio', () => {
  assert.equal(calcularVisemaFala('Maya: Olá mundo', 10, 30, false), 'fechada');
  const visemas = new Set();
  for (let f = 0; f < 60; f++) {
    visemas.add(calcularVisemaFala('Maya: Olá mundo aeiou!', f, 30, true));
  }
  assert.ok(visemas.size >= 3, 'Deve alternar múltiplos visemas reais durante a fala');
});

test('sonicService gera WAV reais válidos (cabeçalho RIFF/WAVE, duração e amplitude RMS > 0)', async () => {
  const provedores = listarProvedoresSonic();
  assert.ok(provedores.some(p => p.id === 'procedural_local' && p.disponivel));

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'motion-studio-sonic-'));
  try {
    const trilha = sintetizarTrilhaBuffer({ genero: 'Aventura', duracaoSegundos: 3, volume: 0.35 });
    const trilhaPath = path.join(tmpDir, 'trilha.wav');
    await fs.writeFile(trilhaPath, trilha.buffer);
    const infoTrilha = await inspecionarArquivoWav(trilhaPath);
    assert.equal(infoTrilha.valido, true);
    assert.equal(infoTrilha.duracaoSegundos, 3);
    assert.ok(infoTrilha.rms > 0.01, `RMS esperado > 0.01, recebeu ${infoTrilha.rms}`);

    const sfx = sintetizarSfxBuffer('comemorar');
    const sfxPath = path.join(tmpDir, 'sfx.wav');
    await fs.writeFile(sfxPath, sfx.buffer);
    const infoSfx = await inspecionarArquivoWav(sfxPath);
    assert.equal(infoSfx.valido, true);
    assert.ok(infoSfx.rms > 0.01);

    const pacote = await gerarPacoteSonic({
      outputDir: tmpDir,
      genero: 'Ficção científica',
      scenes: [
        { name: 'C1', action: 'correr' },
        { name: 'C2', action: 'comemorar' }
      ],
      sceneDurations: [2, 2],
      incluirMusica: true,
      incluirSfx: true
    });
    assert.equal(pacote.ativo, true);
    assert.ok(pacote.trilha?.fileName?.endsWith('.wav'));
    assert.equal(pacote.sfx.length, 2);
    assert.equal(pacote.audioClips.length, 3);

    const fallback = await gerarPacoteSonic({
      outputDir: tmpDir,
      scenes: [{ name: 'C1' }],
      incluirMusica: false,
      incluirSfx: false
    });
    assert.equal(fallback.ativo, false);
    assert.equal(fallback.audioClips.length, 0);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
