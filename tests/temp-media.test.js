import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { removerMidiaTemporaria } from '../server/tempMedia.js';

test('removerMidiaTemporaria apaga o arquivo parcial e libera a posse do usuário', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'estudio-temp-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const nomeArquivo = 'voz-parcial.mp3';
  await writeFile(path.join(dir, nomeArquivo), 'conteudo parcial');
  const donos = new Map([[nomeArquivo, 'usuario-a']]);

  const removido = await removerMidiaTemporaria({
    outputDir: dir,
    temporaryMediaOwners: donos,
    nomeArquivo
  });

  assert.equal(removido, true);
  assert.equal(donos.has(nomeArquivo), false);
  await assert.rejects(stat(path.join(dir, nomeArquivo)), { code: 'ENOENT' });
});

test('removerMidiaTemporaria não falha se o arquivo nunca foi criado e não sai do diretório', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'estudio-temp-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const foraDoDiretorio = path.join(path.dirname(dir), `fora-${Date.now()}.txt`);
  await writeFile(foraDoDiretorio, 'não apagar');
  t.after(() => rm(foraDoDiretorio, { force: true }));

  const donos = new Map([
    ['voz-inexistente.mp3', 'usuario-a'],
    [`../${path.basename(foraDoDiretorio)}`, 'usuario-a']
  ]);

  const inexistente = await removerMidiaTemporaria({
    outputDir: dir,
    temporaryMediaOwners: donos,
    nomeArquivo: 'voz-inexistente.mp3'
  });
  assert.equal(inexistente, false);
  assert.equal(donos.has('voz-inexistente.mp3'), false);

  await removerMidiaTemporaria({
    outputDir: dir,
    temporaryMediaOwners: donos,
    nomeArquivo: `../${path.basename(foraDoDiretorio)}`
  });
  assert.equal(await readFile(foraDoDiretorio, 'utf8'), 'não apagar');

  assert.equal(await removerMidiaTemporaria({ outputDir: dir }), false);
});
