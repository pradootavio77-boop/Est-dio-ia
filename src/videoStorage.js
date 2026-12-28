
const DB_NAME = 'estudio-ia-videos';
const STORE_NAME = 'videos';
const DB_VERSION = 1;

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listarVideos(userId = null) {
  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => {
      resolve(
        request.result.filter(video => userId
          ? video.userId === userId
          : !video.userId).sort(
          (a, b) => new Date(b.data) - new Date(a.data)
        )
      );
      db.close();
    };

    request.onerror = () => {
      reject(request.error);
      db.close();
    };
  });
}

export async function salvarVideo(video) {
  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');

    transaction.objectStore(STORE_NAME).put({
      ...video,
      userId: video.userId || null,
      id: video.id || (
        crypto.randomUUID
          ? crypto.randomUUID()
          : `video-${Date.now()}-${Math.random()}`
      ),
      data: video.data || new Date().toISOString()
    });

    transaction.oncomplete = () => {
      resolve(true);
      db.close();
    };

    transaction.onerror = () => {
      reject(transaction.error);
      db.close();
    };
  });
}

export async function excluirVideo(id, userId = null) {
  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);
    request.onsuccess = () => {
      const video = request.result;
      if (!video || (userId ? video.userId !== userId : Boolean(video.userId))) {
        reject(new Error('Vídeo não encontrado para esta conta.'));
        return;
      }
      store.delete(id);
    };

    transaction.oncomplete = () => {
      resolve(true);
      db.close();
    };

    transaction.onerror = () => {
      reject(transaction.error);
      db.close();
    };
  });
}

export async function renomearVideo(id, novoTitulo, userId = null) {
  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => {
      if (!request.result || (userId ? request.result.userId !== userId : Boolean(request.result.userId))) {
        reject(new Error('Vídeo não encontrado para esta conta.'));
        return;
      }

      store.put({
        ...request.result,
        titulo: novoTitulo
      });
    };

    transaction.oncomplete = () => {
      resolve(true);
      db.close();
    };

    transaction.onerror = () => {
      reject(transaction.error);
      db.close();
    };
  });
}
