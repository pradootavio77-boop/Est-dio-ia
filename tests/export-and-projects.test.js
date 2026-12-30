import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverPerfilExportacao, validarSaidaFfprobe, PERFIS_EXPORTACAO } from '../src/modules/render/exportPresets.js';
import {
  criarProjetoCliente,
  salvarVersaoProjeto,
  duplicarProjetoCliente,
  restaurarVersaoProjeto
} from '../src/modules/library/projectManager.js';

test('exportPresets: resolve 720p/1080p, vertical/quadrado e valida saida ffprobe', () => {
  const econ = resolverPerfilExportacao({ perfilId: 'economico_720p', fps: 24, duracaoSeg: 60 });
  assert.equal(econ.width, 1280);
  assert.equal(econ.height, 720);
  assert.equal(econ.fps, 24);
  assert.equal(econ.framesTotais, 1440);
  assert.ok(econ.tamanhoEstimadoMb > 0);

  const vert = resolverPerfilExportacao({ perfilId: 'vertical_1080p', fps: 999, duracaoSeg: 30 });
  assert.equal(vert.fps, 30); // fallback seguro
  assert.equal(vert.width, 1080);
  assert.equal(vert.height, 1920);

  const ok = validarSaidaFfprobe({ width: 1920, height: 1080, temAudio: true, duracaoSeg: 12 }, PERFIS_EXPORTACAO.fullhd_1080p);
  assert.equal(ok.valido, true);

  const bad = validarSaidaFfprobe({ width: 640, height: 360, temAudio: false, duracaoSeg: 0 }, PERFIS_EXPORTACAO.fullhd_1080p);
  assert.equal(bad.valido, false);
  assert.equal(bad.motivos.length, 3);
});

test('projectManager: isola usuarios, versiona, duplica e restaura sem misturar contas', () => {
  const p = criarProjetoCliente({ userId: 'u1', titulo: 'Historia 1', dados: { cenas: 2 } });
  const p2 = salvarVersaoProjeto(p, 'u1', { cenas: 4 });
  assert.equal(p2.versao, 2);
  assert.equal(p2.historico.length, 1);

  assert.throws(() => salvarVersaoProjeto(p2, 'u2', { cenas: 99 }), /Acesso negado/);
  assert.throws(() => duplicarProjetoCliente(p2, 'u2'), /Acesso negado/);

  const copia = duplicarProjetoCliente(p2, 'u1');
  assert.notEqual(copia.id, p2.id);
  assert.match(copia.titulo, /Cópia/);

  const restaurado = restaurarVersaoProjeto(p2, 'u1', 1);
  assert.equal(restaurado.versao, 3);
  assert.equal(restaurado.dados.cenas, 2);
});
