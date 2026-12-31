import test from 'node:test';
import assert from 'node:assert/strict';
import { nomeArquivoDownload, filtrarNuvemDuplicada } from '../src/libraryUtils.js';

test('nomeArquivoDownload gera nome seguro e com extensão', () => {
  assert.equal(nomeArquivoDownload('Minha história: parte 1/2?'), 'Minha historia- parte 1-2-.mp4');
  assert.equal(nomeArquivoDownload('  ...  '), 'video.mp4');
  assert.equal(nomeArquivoDownload('', 'webm'), 'video.webm');
  assert.equal(nomeArquivoDownload('Ação / Episódio 2', '.mp4'), 'Acao - Episodio 2.mp4');
  assert.ok(nomeArquivoDownload('x'.repeat(200), 'mp4').length <= 84);
});

test('filtrarNuvemDuplicada oculta vídeos que já têm cópia local e descarta itens sem job', () => {
  const locais = [
    { id: 'l1', titulo: 'A', renderJobId: 'job-1' },
    { id: 'l2', titulo: 'B' }
  ];
  const nuvem = [
    { id: 'n1', renderJobId: 'job-1' },
    { id: 'n2', renderJobId: 'job-2' },
    { id: 'n3' }
  ];

  assert.deepEqual(
    filtrarNuvemDuplicada(nuvem, locais).map(video => video.id),
    ['n2']
  );
  assert.deepEqual(filtrarNuvemDuplicada(nuvem, []).map(video => video.id), ['n1', 'n2']);
  assert.deepEqual(filtrarNuvemDuplicada(null, locais), []);
});
