import test from 'node:test';
import assert from 'node:assert/strict';
import { listarVideos, salvarVideo, renomearVideo, excluirVideo } from '../src/videoStorage.js';

function createFakeIndexedDb() {
  const videos = new Map();
  let storeCreated = false;
  const db = {
    objectStoreNames: { contains: name => name === 'videos' && storeCreated },
    createObjectStore() { storeCreated = true; return {}; },
    close() {},
    transaction() {
      const transaction = { error: null, objectStore: () => store };
      const finish = () => queueMicrotask(() => transaction.oncomplete?.());
      const request = result => {
        const item = { result, error: null };
        queueMicrotask(() => item.onsuccess?.());
        return item;
      };
      const store = {
        getAll: () => request(Array.from(videos.values())),
        get: id => request(videos.get(id)),
        put(video) { videos.set(video.id, video); finish(); },
        delete(id) { videos.delete(id); finish(); }
      };
      return transaction;
    }
  };
  return {
    videos,
    indexedDB: {
      open() {
        const req = { result: db, error: null };
        queueMicrotask(() => {
          if (!storeCreated) req.onupgradeneeded?.();
          req.onsuccess?.();
        });
        return req;
      }
    }
  };
}

test('local library filters by user and rejects cross-account rename/delete', async t => {
  const prior = globalThis.indexedDB;
  const fake = createFakeIndexedDb();
  globalThis.indexedDB = fake.indexedDB;
  t.after(() => { globalThis.indexedDB = prior; });

  const videoA = await salvarVideo({ titulo: 'A', userId: 'user-a', blob: new Blob(['a']) });
  const videoB = await salvarVideo({ titulo: 'B', userId: 'user-b', blob: new Blob(['b']) });
  assert.equal(videoA, true);
  assert.equal(videoB, true);
  assert.deepEqual((await listarVideos('user-a')).map(video => video.titulo), ['A']);
  assert.deepEqual((await listarVideos('user-b')).map(video => video.titulo), ['B']);
  await assert.rejects(renomearVideo(Array.from(fake.videos.keys())[1], 'Invasão', 'user-a'), /outra conta|esta conta/);
  await assert.rejects(excluirVideo(Array.from(fake.videos.keys())[1], 'user-a'), /esta conta/);
  assert.equal(fake.videos.size, 2);
});
