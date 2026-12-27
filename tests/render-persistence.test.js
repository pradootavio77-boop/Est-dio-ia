import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createRenderPersistence } from '../server/renderPersistence.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const JOB_ID = 'job-consistency-1';
const RESULT = {
  fileName: `video-${JOB_ID}.mp4`,
  tamanhoBytes: 17,
  duracaoSegundos: 2,
  tempoRenderMs: 100,
  metricas: { fps: 30 }
};

async function startStorageMock(t, uploadStatus = 200) {
  let uploaded = Buffer.alloc(0);
  let uploadPath = '';
  const uploadPaths = [];
  const server = createServer(async (req, res) => {
    uploadPath = new URL(req.url, 'http://localhost').pathname;
    uploadPaths.push(uploadPath);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    uploaded = Buffer.concat(chunks);
    res.writeHead(uploadStatus, { 'content-type': 'application/json' });
    res.end(uploadStatus < 300 ? '{}' : '{"message":"storage unavailable"}');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    get uploaded() { return uploaded; },
    get uploadPath() { return uploadPath; },
    uploadPaths
  };
}

async function createFixture(t, { uploadStatus = 200, rpcResult = { data: true, error: null }, rowStatus = 'renderizando' } = {}) {
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-render-persistence-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  const fileBytes = Buffer.from('valid-mp4-fixture');
  await writeFile(path.join(outputDir, RESULT.fileName), fileBytes);
  const storage = await startStorageMock(t, uploadStatus);
  const rpcCalls = [];
  let completionArgs = null;
  const supabase = {
    async rpc(name, args) {
      rpcCalls.push({ name, args });
      completionArgs = args;
      return rpcResult;
    },
    from(table) {
      return {
        select() { return this; },
        eq() { return this; },
        async maybeSingle() {
          if (table === 'videos_finais') {
            return { data: { storage_path: completionArgs?.p_storage_path }, error: null };
          }
          return {
            data: { status: rowStatus, user_id: USER_ID, worker_id: 'worker-a' },
            error: null
          };
        }
      };
    }
  };
  const persistence = createRenderPersistence({
    supabase,
    supabaseUrl: storage.url,
    serviceRoleKey: 'mock-service-key',
    outputDir,
    workerId: 'worker-a',
    leaseMs: 1_800_000
  });
  return { persistence, storage, rpcCalls, fileBytes };
}

test('final video uploads first, then commits job and library together', async t => {
  const fixture = await createFixture(t);
  await fixture.persistence.finalizarRenderPersistente({
    id: JOB_ID,
    userId: USER_ID,
    titulo: 'Revisão'
  }, RESULT, { workerId: 'worker-a' });

  assert.match(fixture.storage.uploadPath, new RegExp(`/storage/v1/object/videos-finais/${USER_ID}/${JOB_ID}/[0-9a-f-]{36}\\.mp4$`));
  assert.deepEqual(fixture.storage.uploaded, fixture.fileBytes);
  assert.equal(fixture.rpcCalls.length, 1);
  assert.equal(fixture.rpcCalls[0].name, 'complete_render_job');
  assert.match(fixture.rpcCalls[0].args.p_storage_path, new RegExp(`^${USER_ID}/${JOB_ID}/[0-9a-f-]{36}\\.mp4$`));
  assert.equal(fixture.rpcCalls[0].args.p_user_id, USER_ID);
});

test('storage failure never calls the database completion transaction', async t => {
  const fixture = await createFixture(t, { uploadStatus: 503 });
  await assert.rejects(
    fixture.persistence.finalizarRenderPersistente({ id: JOB_ID, userId: USER_ID }, RESULT, { workerId: 'worker-a' }),
    /Supabase Storage \(503\)/
  );
  assert.equal(fixture.rpcCalls.length, 0);
});

test('database failure leaves the job unfinalized for a safe retry', async t => {
  const fixture = await createFixture(t, {
    rpcResult: { data: false, error: { message: 'transaction unavailable' } },
    rowStatus: 'renderizando'
  });
  await assert.rejects(
    fixture.persistence.finalizarRenderPersistente({ id: JOB_ID, userId: USER_ID }, RESULT, { workerId: 'worker-a' }),
    /transaction unavailable/
  );
  assert.equal(fixture.rpcCalls.length, 1);
  assert.deepEqual(fixture.storage.uploaded, fixture.fileBytes);
});

test('ambiguous completion response is reconciled without marking a committed job failed', async t => {
  const fixture = await createFixture(t, {
    rpcResult: { data: null, error: { message: 'connection reset after commit' } },
    rowStatus: 'concluido'
  });
  const internal = { workerId: 'worker-a' };
  await assert.doesNotReject(fixture.persistence.finalizarRenderPersistente({
    id: JOB_ID,
    userId: USER_ID,
    titulo: 'Revisão'
  }, RESULT, internal));
  assert.equal(fixture.rpcCalls.length, 1);
  assert.equal(internal.storagePath, fixture.rpcCalls[0].args.p_storage_path);
});

test('a stale worker uploads to its own immutable object and cannot replace the new worker file', async t => {
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-stale-worker-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  await writeFile(path.join(outputDir, RESULT.fileName), Buffer.from('valid-mp4-fixture'));
  const storage = await startStorageMock(t);
  let winningPath = null;
  const supabase = {
    async rpc(_name, args) {
      if (args.p_worker_id === 'worker-b') {
        winningPath = args.p_storage_path;
        return { data: true, error: null };
      }
      return { data: false, error: { message: 'claim lost' } };
    },
    from(table) {
      return {
        select() { return this; },
        eq() { return this; },
        async maybeSingle() {
          if (table === 'videos_finais') return { data: { storage_path: winningPath }, error: null };
          return { data: { status: 'renderizando', user_id: USER_ID, worker_id: 'worker-b' }, error: null };
        }
      };
    }
  };
  const makePersistence = workerId => createRenderPersistence({
    supabase,
    supabaseUrl: storage.url,
    serviceRoleKey: 'mock',
    outputDir,
    workerId,
    leaseMs: 1_800_000
  });
  const job = { id: JOB_ID, userId: USER_ID, titulo: 'Revisão' };
  await assert.rejects(
    makePersistence('worker-a').finalizarRenderPersistente(job, RESULT, { workerId: 'worker-a' }),
    error => error.renderWorkerLost === true
  );
  const internalB = { workerId: 'worker-b' };
  await makePersistence('worker-b').finalizarRenderPersistente(job, RESULT, internalB);
  assert.equal(storage.uploadPaths.length, 2);
  assert.notEqual(storage.uploadPaths[0], storage.uploadPaths[1]);
  assert.equal(winningPath, internalB.storagePath);
});

test('two workers ask the claim RPC and only one receives ownership', async () => {
  const row = { status: 'em_fila', user_id: USER_ID, worker_id: null };
  const supabase = {
    async rpc(name, args) {
      assert.equal(name, 'claim_render_job');
      if (row.status === 'em_fila') {
        row.status = 'renderizando';
        row.worker_id = args.p_worker_id;
        return { data: true, error: null };
      }
      return { data: false, error: null };
    },
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        async maybeSingle() { return { data: row, error: null }; }
      };
    }
  };
  const makeWorker = workerId => createRenderPersistence({
    supabase,
    supabaseUrl: 'http://127.0.0.1',
    serviceRoleKey: 'mock',
    outputDir: '/tmp',
    workerId,
    leaseMs: 1_800_000
  });
  const [workerA, workerB] = await Promise.all([
    makeWorker('worker-a').claimRenderJob(JOB_ID),
    makeWorker('worker-b').claimRenderJob(JOB_ID)
  ]);
  assert.equal(Number(workerA.claimed) + Number(workerB.claimed), 1);
  assert.equal(row.status, 'renderizando');
});

test('each successful claim gets a fresh fencing token even on the same server instance', async () => {
  const workerTokens = [];
  const persistence = createRenderPersistence({
    supabase: {
      async rpc(_name, args) {
        workerTokens.push(args.p_worker_id);
        return { data: true, error: null };
      }
    },
    supabaseUrl: 'http://127.0.0.1',
    serviceRoleKey: 'mock',
    outputDir: '/tmp',
    workerId: 'stable-instance-name',
    leaseMs: 1_800_000
  });
  const first = await persistence.claimRenderJob(JOB_ID);
  const second = await persistence.claimRenderJob(JOB_ID);
  assert.equal(first.claimed, true);
  assert.equal(second.claimed, true);
  assert.notEqual(first.workerId, second.workerId);
  assert.equal(first.workerId, workerTokens[0]);
  assert.equal(second.workerId, workerTokens[1]);
});

test('a stale worker cannot overwrite the state after losing its claim', async () => {
  const supabase = {
    from() {
      return {
        update() { return this; },
        eq() { return this; },
        select() { return Promise.resolve({ data: [], error: null }); }
      };
    }
  };
  const persistence = createRenderPersistence({
    supabase,
    supabaseUrl: 'http://127.0.0.1',
    serviceRoleKey: 'mock',
    outputDir: '/tmp',
    workerId: 'worker-a',
    leaseMs: 1_800_000
  });
  await assert.rejects(persistence.persistirJobRender({
    id: JOB_ID,
    userId: USER_ID,
    status: 'renderizando',
    progresso: 50
  }, {}, { workerId: 'worker-a' }), error => error.renderWorkerLost === true);
});

test('terminal render failure clears worker ownership and lease in the persisted row', async () => {
  let updatePayload;
  const filters = {};
  const persistence = createRenderPersistence({
    supabase: {
      from() {
        return {
          update(payload) { updatePayload = payload; return this; },
          eq(key, value) { filters[key] = value; return this; },
          select() { return Promise.resolve({ data: [{ id: JOB_ID }], error: null }); }
        };
      }
    },
    supabaseUrl: 'http://127.0.0.1',
    serviceRoleKey: 'mock',
    outputDir: '/tmp',
    workerId: 'worker-a',
    leaseMs: 1_800_000
  });
  await persistence.persistirJobRender({
    id: JOB_ID,
    userId: USER_ID,
    status: 'erro',
    progresso: 80,
    erro: 'render failed'
  }, {}, { workerId: 'worker-a:claim-token', leaseUntil: '2026-12-27T13:00:00.000Z' });
  assert.equal(filters.worker_id, 'worker-a:claim-token');
  assert.equal(updatePayload.worker_id, null);
  assert.equal(updatePayload.lease_until, null);
});
