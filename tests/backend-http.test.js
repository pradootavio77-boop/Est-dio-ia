import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

function portaLivre() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function iniciarServidor(t) {
  const porta = await portaLivre();
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-http-test-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  const filho = spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(import.meta.dirname, '..'),
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(porta),
      OUTPUT_DIR: outputDir,
      ALLOWED_ORIGINS: 'https://allowed.example',
      SUPABASE_URL: 'http://127.0.0.1:9',
      SUPABASE_SERVICE_ROLE_KEY: 'dummy-service-key-for-local-test',
      SUPABASE_VIDEO_BUCKET: 'videos-finais',
      AI_ENCRYPTION: '0'.repeat(64)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let saida = '';
  filho.stdout.on('data', chunk => { saida += chunk.toString(); });
  filho.stderr.on('data', chunk => { saida += chunk.toString(); });
  t.after(() => { filho.kill('SIGTERM'); });

  const base = `http://127.0.0.1:${porta}`;
  const limite = Date.now() + 20000;
  while (Date.now() < limite) {
    if (filho.exitCode !== null) {
      throw new Error(`Servidor encerrou antes de subir: ${saida}`);
    }
    try {
      const resp = await fetch(`${base}/api/status`);
      if (resp.ok) return { base, saida: () => saida };
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Servidor não respondeu em 20s: ${saida}`);
}

test('backend inicia, expõe status, 12 agentes e respostas JSON protegidas', async t => {
  const { base } = await iniciarServidor(t);

  const status = await fetch(`${base}/api/status`);
  assert.equal(status.status, 200);
  assert.match(status.headers.get('content-type') || '', /application\/json/);
  const statusJson = await status.json();
  assert.equal(statusJson.sucesso, true);
  assert.equal(statusJson.versao, '2.1.0');
  assert.equal(statusJson.authVozRenderAtiva, true);
  assert.equal(statusJson.corsRestrito, true);
  assert.equal(statusJson.totalAgentes, 12);
  assert.equal(statusJson.filaRender.concorrencia, 1);
  assert.equal(typeof statusJson.runtime?.node, 'string');
  assert.equal(typeof statusJson.runtime?.ffmpegDisponivel, 'boolean');
  assert.equal(typeof statusJson.runtime?.chromiumDisponivel, 'boolean');
  assert.equal(typeof statusJson.runtime?.chromiumConfigurado, 'boolean');

  const agentes = await fetch(`${base}/api/agentes`);
  assert.equal(agentes.status, 200);
  assert.match(agentes.headers.get('content-type') || '', /application\/json/);
  const agentesJson = await agentes.json();
  assert.equal(agentesJson.sucesso, true);
  assert.equal(agentesJson.total, 12);
  assert.equal(agentesJson.agentes.length, 12);

  for (const rota of ['/api/nao-existe', '/api/videos', '/api/render/jobs', '/api/render/jobs/job-teste', '/api/testar-voz', '/api/agentes/execucoes', '/videos/arquivo.mp4']) {
    const resp = await fetch(`${base}${rota}`);
    assert.match(resp.headers.get('content-type') || '', /application\/json/, rota);
    if (rota === '/api/nao-existe') {
      assert.equal(resp.status, 404);
    } else {
      assert.equal(resp.status, 401, rota);
    }
    const json = await resp.json();
    assert.equal(json.sucesso, false);
  }

  const vozSemToken = await fetch(`${base}/api/voz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto: 'teste' })
  });
  assert.equal(vozSemToken.status, 401);
  assert.equal((await vozSemToken.json()).sucesso, false);
});

test('CORS restringe origens configuradas e responde JSON quando recusa', async t => {
  const { base } = await iniciarServidor(t);

  const permitido = await fetch(`${base}/api/status`, {
    headers: { Origin: 'https://allowed.example' }
  });
  assert.equal(permitido.status, 200);
  assert.equal(permitido.headers.get('access-control-allow-origin'), 'https://allowed.example');

  const negado = await fetch(`${base}/api/status`, {
    headers: { Origin: 'https://evil.example' }
  });
  assert.equal(negado.status, 403);
  assert.match(negado.headers.get('content-type') || '', /application\/json/);
  const json = await negado.json();
  assert.equal(json.sucesso, false);
});
