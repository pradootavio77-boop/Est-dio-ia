import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  montarProducaoInteligente,
  regenerarCenaSeletiva,
  gerarStoryboardProjeto,
  aprovarProducao
} from '../src/modules/studio/smartStudioEngine.js';
import {
  criarFichaRiggingPersonagem,
  validarModeloPersonagemExterno
} from '../src/modules/characters/characterRigSpec.js';
import {
  buscarMundosBiblioteca,
  validarAssetAmbiente3D,
  verificarColisaoProps
} from '../src/modules/worlds/worldLibrary.js';
import {
  calcularEnquadramentoPorFormato,
  planejarCameraCena
} from '../src/modules/direction/cinematography.js';
import {
  criarEstadoMultipista,
  alternarMudoFaixa,
  serializarSnapshotEditor,
  restaurarSnapshotEditor
} from '../src/modules/editor/multitrackState.js';
import {
  calcularGanhosFaixas,
  gerarCurvaLipSyncPorJanelas
} from '../src/modules/audio/audioTracks.js';
import { montarFiltroTransicaoFFmpeg } from '../src/modules/vfx/transitions.js';
import { criarSerie, adicionarEpisodio } from '../src/modules/series/seriesPlanner.js';
import { gerarLoteExportacaoSerie } from '../src/modules/series/batchSeriesPlanner.js';
import {
  podeTransicionarStatusJob,
  cancelarJobSeguro,
  estimarMemoriaRenderMb
} from '../src/modules/render/renderJobLifecycle.js';
import {
  criarRegistroAuditoria,
  filtrarAuditoriaPorUsuario
} from '../src/modules/saas/auditLog.js';
import { detectarPerfilTela } from '../src/modules/ui/responsiveLayout.js';

test('Ciclo 9: regeneracao seletiva, storyboard e aprovacao preservam demais cenas', () => {
  const base = montarProducaoInteligente({
    ideia: 'Uma cientista descobre um portal. Ela entra no portal. Depois volta para contar tudo.'
  });
  const atualizada = regenerarCenaSeletiva(base, 1, { name: 'Cena 2 — Revisada', description: 'Ela explora uma cidade futurista.' });
  assert.equal(atualizada.scenes[0].name, base.scenes[0].name);
  assert.equal(atualizada.scenes[1].name, 'Cena 2 — Revisada');
  assert.equal(atualizada.revisao, 2);

  const storyboard = gerarStoryboardProjeto(atualizada);
  assert.equal(storyboard.length, 3);
  const aprovada = aprovarProducao(atualizada, { aprovadoPor: 'diretor' });
  assert.equal(aprovada.aprovacao.aprovado, true);
});

test('Ciclo 10: ficha de rigging e validacao GLB/glTF de personagens', () => {
  const ficha = criarFichaRiggingPersonagem({ id: 'p1', nome: 'Lia', renderMode: 'rig_3d', expressao: 'feliz' });
  assert.equal(ficha.motor, 'rig_3d');
  assert.ok(ficha.esqueleto.length >= 15);
  assert.equal(validarModeloPersonagemExterno({ nomeArquivo: 'lia.glb', tamanhoBytes: 1024 }).valido, true);
  assert.equal(validarModeloPersonagemExterno({ nomeArquivo: 'lia.exe', tamanhoBytes: 100 }).valido, false);
});

test('Ciclo 11: biblioteca de mundos 3D, validacao glTF e colisao AABB', () => {
  assert.ok(buscarMundosBiblioteca({ categoria: 'futurista' }).length >= 1);
  assert.equal(validarAssetAmbiente3D({ nomeArquivo: 'cidade.gltf', tamanhoBytes: 5000 }).valido, true);
  assert.equal(validarAssetAmbiente3D({ nomeArquivo: 'cidade.png', tamanhoBytes: 500 }).valido, false);

  assert.equal(verificarColisaoProps({ position: { x: 0, y: 0, z: 0 } }, { position: { x: 0.2, y: 0, z: 0 } }).colidiu, true);
  assert.equal(verificarColisaoProps({ position: { x: 0, y: 0, z: 0 } }, { position: { x: 5, y: 0, z: 0 } }).colidiu, false);
});

test('Ciclo 12: cinematografia virtual e enquadramento por formato', () => {
  const plano = planejarCameraCena({ movimento: 'dolly_in', lente: 'retrato', aspectRatio: '9:16', plano: 'close_up' });
  assert.equal(plano.movimento.id, 'dolly_in');
  assert.equal(plano.lente.mm, 50);
  assert.equal(plano.enquadramento.width, 1080);
  assert.equal(plano.enquadramento.height, 1920);
  assert.equal(calcularEnquadramentoPorFormato('1:1').width, 1080);
});

test('Ciclo 13: estado multipista, mute e serializacao nao destrutiva', () => {
  const estado = criarEstadoMultipista({
    scenes: [{ name: 'A', durationInSeconds: 4 }, { name: 'B', durationInSeconds: 6 }],
    audios: [{ id: 'trilha-1', volume: 0.3 }]
  });
  assert.equal(estado.duracaoTotalSegundos, 10);
  const mudado = alternarMudoFaixa(estado, 'video', 'v-1');
  assert.equal(mudado.faixas.video[0].mudo, true);
  assert.equal(estado.faixas.video[0].mudo, false);

  const snap = serializarSnapshotEditor(mudado);
  const restaurado = restaurarSnapshotEditor(snap);
  assert.equal(restaurado.faixas.video[0].mudo, true);
});

test('Ciclo 14: ganhos de faixa (mute/solo) e curva de lip-sync por janelas', () => {
  const ganhos = calcularGanhosFaixas([
    { id: 'voz', volume: 1.0, solo: true },
    { id: 'musica', volume: 0.5, solo: false }
  ]);
  assert.equal(ganhos[0].ganhoFinal, 1);
  assert.equal(ganhos[1].ganhoFinal, 0);

  const curva = gerarCurvaLipSyncPorJanelas({ janelasVoz: [{ inicio: 1, fim: 2 }], fps: 10, duracaoTotalSeg: 3 });
  assert.equal(curva.length, 30);
  assert.equal(curva[0].abertura, 0);
  assert.ok(curva[15].abertura > 0);
});

test('Ciclo 15: filtro xfade FFmpeg para transicoes cinematograficas', () => {
  assert.equal(montarFiltroTransicaoFFmpeg({ tipo: 'corte_seco' }), '');
  assert.match(montarFiltroTransicaoFFmpeg({ tipo: 'fade_preto', offsetSeg: 5, duracaoSeg: 0.6 }), /xfade=transition=fadeblack/);
});

test('Ciclo 16: lote de exportacao de series e episodios', () => {
  let serie = criarSerie({ titulo: 'Aventuras', temporada: 1, elencoRecorrente: ['p1'] });
  serie = adicionarEpisodio(serie, { titulo: 'Ep 1', scenes: [{ name: 'c1' }], personagensIds: ['p1'] });
  serie = adicionarEpisodio(serie, { titulo: 'Ep 2', scenes: [{ name: 'c2' }], personagensIds: ['p1'] });

  const lote = gerarLoteExportacaoSerie(serie, { formatos: ['16:9', '9:16'] });
  assert.equal(lote.totalEpisodios, 2);
  assert.equal(lote.totalJobs, 4);
  assert.equal(lote.continuidade.consistente, true);
});

test('Ciclo 17: ciclo de vida seguro de jobs e estimativa de memoria RAM', () => {
  assert.equal(podeTransicionarStatusJob('em_fila', 'cancelado'), true);
  assert.equal(podeTransicionarStatusJob('concluido', 'cancelado'), false);
  assert.equal(cancelarJobSeguro({ id: 'j1', status: 'em_fila' }).ok, true);
  assert.equal(cancelarJobSeguro({ id: 'j2', status: 'concluido' }).ok, false);

  const mem3d = estimarMemoriaRenderMb({ tem3D: true, resolucao: '1080p', workers: 1 });
  assert.equal(mem3d.compativelRenderFree512Mb, false);
  assert.ok(mem3d.totalRecomendadoMb >= 2000);
});

test('Ciclo 18: auditoria SaaS redige segredos e isola usuarios', () => {
  const r1 = criarRegistroAuditoria({ userId: 'u1', acao: 'salvar_chave', detalhes: { apiKey: 'sk-segredo', provedor: 'gemini' } });
  const r2 = criarRegistroAuditoria({ userId: 'u2', acao: 'exportar', detalhes: { formato: '16:9' } });
  assert.equal(r1.detalhes.apiKey, '[REDACTED]');
  assert.equal(r1.detalhes.provedor, 'gemini');
  assert.equal(filtrarAuditoriaPorUsuario([r1, r2], 'u1').length, 1);
});

test('Ciclo 19: deteccao de perfil responsivo para mobile, tablet e desktop', () => {
  assert.equal(detectarPerfilTela(390).perfil, 'mobile');
  assert.equal(detectarPerfilTela(390).minTouchPx, 44);
  assert.equal(detectarPerfilTela(820).perfil, 'tablet');
  assert.equal(detectarPerfilTela(1440).perfil, 'desktop');
});

test('Ciclo 20 (HTTP): endpoints integrados dos Ciclos 9 a 15 respondem 200', async t => {
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));

  const app = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  app.stdout.on('data', c => { output += c.toString(); });
  app.stderr.on('data', c => { output += c.toString(); });
  t.after(async () => {
    app.kill('SIGTERM');
    await once(app, 'exit').catch(() => {});
  });

  let ready = false;
  for (let i = 0; i < 150; i += 1) {
    if (output.includes('Estúdio IA funcionando')) { ready = true; break; }
    if (app.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `server failed to start: ${output}`);

  const base = `http://127.0.0.1:${port}`;
  for (const route of ['/api/personagens/rig-presets', '/api/mundos?categoria=natural', '/api/cinematografia/presets', '/api/vfx/transicoes']) {
    const res = await fetch(`${base}${route}`);
    assert.equal(res.status, 200, `Expected 200 on ${route}`);
  }

  const producao = montarProducaoInteligente({ ideia: 'Um herói encontra um castelo. A batalha começa. Ele vence.' });
  const regen = await fetch(`${base}/api/estudio/regenerar-cena`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ producao, sceneIndex: 0, ajustes: { name: 'Abertura Revisada' } })
  });
  assert.equal(regen.status, 200);
  const regenJson = await regen.json();
  assert.equal(regenJson.sucesso, true);
  assert.equal(regenJson.scenes[0].name, 'Abertura Revisada');
});
