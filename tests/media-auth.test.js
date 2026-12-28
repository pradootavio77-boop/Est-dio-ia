import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { enfileirarRender, obterJobRender, restaurarJobsRender, executarTentativasRender } from '../render-service.js';

const USUARIO_UM = '11111111-1111-4111-8111-111111111111';
const USUARIO_DOIS = '22222222-2222-4222-8222-222222222222';

function listen(server) {
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

test('MP4 stream requires auth and enforces the video owner', async t => {
  const mp4 = Buffer.from('fake-mp4-bytes');
  const objectName = '33333333-3333-4333-8333-333333333333.mp4';
  const ownedPath = `${USUARIO_UM}/job-one/${objectName}`;
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-media-auth-'));
  await writeFile(path.join(outputDir, 'video-job-one.mp4'), mp4);
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  const requests = [];
  const supabase = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    requests.push(`${url.pathname}?${url.searchParams.toString()}`);
    if (url.pathname === '/auth/v1/user') {
      const token = req.headers.authorization;
      const userId = token === 'Bearer user-one-token' ? USUARIO_UM : token === 'Bearer user-two-token' ? USUARIO_DOIS : null;
      res.writeHead(userId ? 200 : 401, { 'content-type': 'application/json' });
      res.end(JSON.stringify(userId ? {
        id: userId,
        aud: 'authenticated',
        role: 'authenticated',
        email: `${userId}@example.test`,
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: {},
        created_at: '2026-01-01T00:00:00.000Z'
      } : { message: 'invalid token' }));
      return;
    }
    if (url.pathname === '/rest/v1/render_jobs') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('[]');
      return;
    }
    if (url.pathname === '/rest/v1/videos_finais') {
      const owner = url.searchParams.get('user_id');
      const jobId = (url.searchParams.get('render_job_id') || '').replace(/^eq\./, '');
      if ((url.searchParams.get('select') || '').includes('storage_path')) {
        const pathForRow = jobId === 'job-one' ? ownedPath : `${USUARIO_DOIS}/job-one/${objectName}`;
        const found = owner === `eq.${USUARIO_UM}` && ['job-one', 'job-spoof'].includes(jobId);
        res.writeHead(found ? 200 : 406, { 'content-type': 'application/json' });
        res.end(JSON.stringify(found
          ? { id: `video-${jobId}`, storage_path: pathForRow }
          : { code: 'PGRST116', details: 'The result contains 0 rows', message: 'No rows found' }));
      } else {
        const found = owner === `eq.${USUARIO_UM}`;
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(found ? [{
          id: 'video-one', title: 'Meu vídeo', titulo: 'Meu vídeo',
          render_job_id: 'job-one', tamanho_bytes: mp4.length,
          duracao_segundos: 2, formato: 'mp4', criado_em: '2026-01-01T00:00:00Z'
        }] : []));
      }
      return;
    }
    if (url.pathname === `/storage/v1/object/videos-finais/${ownedPath}`) {
      const range = req.headers.range;
      const body = range ? mp4.subarray(0, 4) : mp4;
      res.writeHead(range ? 206 : 200, {
        'content-type': 'video/mp4',
        'content-length': body.length,
        'accept-ranges': 'bytes',
        ...(range ? { 'content-range': `bytes 0-3/${mp4.length}` } : {})
      });
      res.end(body);
      return;
    }
    res.writeHead(404);
    res.end();
  });
  const supabasePort = await listen(supabase);

  const appPort = await new Promise(resolve => {
    const probe = createServer();
    probe.listen(0, '127.0.0.1', () => {
      const port = probe.address().port;
      probe.close(() => resolve(port));
    });
  });
  const app = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(appPort),
      SUPABASE_URL: `http://127.0.0.1:${supabasePort}`,
      SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
      OUTPUT_DIR: outputDir,
      AI_ENCRYPTION: '0'.repeat(64)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let output = '';
  app.stdout.on('data', chunk => { output += chunk.toString(); });
  app.stderr.on('data', chunk => { output += chunk.toString(); });
  t.after(async () => {
    app.kill('SIGTERM');
    await once(app, 'exit').catch(() => {});
    await new Promise(resolve => supabase.close(resolve));
  });

  const base = `http://127.0.0.1:${appPort}`;
  let ready = false;
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (output.includes('Estúdio IA funcionando')) { ready = true; break; }
    if (app.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `server failed to start: ${output}`);

  const noAuth = await fetch(`${base}/api/videos/by-job/job-one/content`);
  assert.equal(noAuth.status, 401);
  assert.equal((await fetch(`${base}/videos/video-job-one.mp4`)).status, 401);

  const cloudLibrary = await fetch(`${base}/api/videos`, {
    headers: { Authorization: 'Bearer user-one-token' }
  });
  assert.equal(cloudLibrary.status, 200);
  assert.equal((await cloudLibrary.json()).videos[0].render_job_id, 'job-one');
  const otherLibrary = await fetch(`${base}/api/videos`, {
    headers: { Authorization: 'Bearer user-two-token' }
  });
  assert.deepEqual((await otherLibrary.json()).videos, []);

  const otherUser = await fetch(`${base}/api/videos/by-job/job-one/content`, {
    headers: { Authorization: 'Bearer user-two-token' }
  });
  assert.equal(otherUser.status, 404);

  const owner = await fetch(`${base}/api/videos/by-job/job-one/content`, {
    headers: { Authorization: 'Bearer user-one-token' }
  });
  assert.equal(owner.status, 200, `proxy returned ${owner.status}; mock requests: ${requests.join(' | ')}`);
  assert.deepEqual(Buffer.from(await owner.arrayBuffer()), mp4);

  const range = await fetch(`${base}/api/videos/by-job/job-one/content`, {
    headers: { Authorization: 'Bearer user-one-token', Range: 'bytes=0-3' }
  });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get('content-range'), `bytes 0-3/${mp4.length}`);
  assert.deepEqual(Buffer.from(await range.arrayBuffer()), mp4.subarray(0, 4));

  const tamperedPath = await fetch(`${base}/api/videos/by-job/job-spoof/content`, {
    headers: { Authorization: 'Bearer user-one-token' }
  });
  assert.equal(tamperedPath.status, 404);
});

test('a job without an atomic worker claim stays queued and does not render', async () => {
  let claims = 0;
  const { job } = await enfileirarRender({ title: 'claim-smoke' }, {
    userId: USUARIO_UM,
    onUpdate: async () => {},
    onClaim: async () => {
      claims += 1;
      return { claimed: false };
    }
  });
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(claims, 1);
  assert.equal(obterJobRender(job.id, USUARIO_UM)?.status, 'em_fila');
});

test('startup restoration does not overwrite persisted state before claim', async () => {
  let writes = 0;
  let claims = 0;
  const ids = await restaurarJobsRender([{
    id: 'job-restored-review',
    user_id: USUARIO_UM,
    status: 'renderizando',
    render_data: { title: 'persisted' },
    tentativas: 1,
    max_tentativas: 3
  }], {
    onUpdate: async () => { writes += 1; },
    onClaim: async () => { claims += 1; return { claimed: false }; }
  });
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.deepEqual(ids, ['job-restored-review']);
  assert.equal(claims, 1);
  assert.equal(writes, 0);
  assert.equal(obterJobRender('job-restored-review', USUARIO_UM)?.status, 'em_fila');
});

test('restart restores every persisted job even when backlog exceeds the local enqueue limit', async () => {
  let claims = 0;
  const rows = Array.from({ length: 12 }, (_, index) => ({
    id: `job-recovery-load-${index}`,
    user_id: USUARIO_UM,
    status: index % 2 ? 'em_fila' : 'renderizando',
    render_data: { title: `persisted-${index}` },
    tentativas: 0,
    max_tentativas: 3
  }));
  const ids = await restaurarJobsRender(rows, {
    onUpdate: async () => assert.fail('restore must not overwrite persisted records before claim'),
    onClaim: async () => { claims += 1; return { claimed: false }; }
  });
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(ids.length, 12);
  assert.equal(claims, 12);
  assert.equal(obterJobRender('job-recovery-load-11', USUARIO_UM)?.status, 'em_fila');
});

test('render retries are bounded with exponential backoff and a timeout is never retried', async () => {
  let calls = 0;
  const delays = [];
  const result = await executarTentativasRender(async () => {
    calls += 1;
    if (calls < 3) throw new Error('temporary render failure');
    return 'rendered';
  }, { esperar: async ms => delays.push(ms) });
  assert.equal(result, 'rendered');
  assert.equal(calls, 3);
  assert.deepEqual(delays, [1000, 2000]);

  let timeoutCalls = 0;
  const timeoutError = new Error('render timeout');
  timeoutError.renderTimeout = true;
  await assert.rejects(executarTentativasRender(async () => {
    timeoutCalls += 1;
    throw timeoutError;
  }, { esperar: async () => assert.fail('timeout must not retry') }), /render timeout/);
  assert.equal(timeoutCalls, 1);
});
