import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  detectarSuporteExportNavegador,
  escolherCodecWebM,
  exportarCanvasWebM,
  gerarNomeArquivoExportacao
} from '../src/modules/render/browserExport.js';

test('escolherCodecWebM prioriza vp9+opus e cai para fallback suportado', () => {
  const mockCtor = {
    isTypeSupported(mime) {
      return mime === 'video/webm;codecs=vp8';
    }
  };
  assert.equal(escolherCodecWebM(mockCtor), 'video/webm;codecs=vp8');
  assert.equal(escolherCodecWebM(null), null);
});

test('detectarSuporteExportNavegador relata ausência de APIs de forma honesta', () => {
  const res = detectarSuporteExportNavegador({});
  assert.equal(res.suportaWebM, false);
  assert.equal(res.codecPreferido, null);
  assert.ok(res.motivoIndisponivel);
});

test('gerarNomeArquivoExportacao sanitiza acentos e caracteres especiais', () => {
  assert.equal(
    gerarNomeArquivoExportacao('Vídeo Teste: Ação & Som!', 'webm'),
    'video-teste-acao-som.webm'
  );
  assert.equal(gerarNomeArquivoExportacao('', 'webm'), 'motion-studio-video.webm');
});

test('exportarCanvasWebM grava blob e encerra tracks no final', async () => {
  let trackStopped = false;
  const fakeStream = {
    getTracks: () => [{ stop() { trackStopped = true; } }]
  };
  const fakeCanvas = {
    captureStream: () => fakeStream
  };

  class FakeMediaRecorder {
    static isTypeSupported(mime) {
      return mime === 'video/webm';
    }
    constructor() {
      this.state = 'inactive';
      this.ondataavailable = null;
      this.onstop = null;
      this.onerror = null;
    }
    start() {
      this.state = 'recording';
      if (this.ondataavailable) {
        this.ondataavailable({ data: new Blob(['chunk-1'], { type: 'video/webm' }) });
      }
    }
    stop() {
      this.state = 'inactive';
      if (this.onstop) this.onstop();
    }
  }

  const progressos = [];
  const res = await exportarCanvasWebM(fakeCanvas, {
    fps: 30,
    duracaoSegundos: 0.5,
    titulo: 'Cena Piloto',
    MediaRecorderCtor: FakeMediaRecorder,
    onProgress: pct => progressos.push(pct)
  });

  assert.equal(res.mimeType, 'video/webm');
  assert.ok(res.bytes > 0);
  assert.equal(res.nomeArquivo, 'cena-piloto.webm');
  assert.equal(trackStopped, true);
  assert.equal(progressos[progressos.length - 1], 100);
});

test('server.js só registra cota diária após finalizarRenderPersistente (não no enqueue)', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const idxFinalize = src.indexOf('await finalizarRenderPersistente(jobFinal, resultadoFinal, internalFinal);');
  const idxRegistrar = src.indexOf('await cotaRenderDiaria.registrar({ userId: userIdCota, ...opcoes });');

  assert.ok(idxFinalize > 0, 'deve envolver finalizarRenderPersistente no onFinalize');
  assert.ok(idxRegistrar > idxFinalize, 'deve chamar cotaRenderDiaria.registrar somente após concluir');
  assert.ok(src.includes('contabilizadaNaConclusao: true'), 'deve sinalizar na resposta 202');
});
