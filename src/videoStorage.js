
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

// Cada conta vê os próprios vídeos. Vídeos salvos antes desta separação não têm
// dono registrado e continuam visíveis, para ninguém perder o que já criou.
export async function listarVideos(userId) {
  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => {
      resolve(
        request.result
          .filter(video => !video.userId || video.userId === userId)
          .sort((a, b) => new Date(b.data) - new Date(a.data))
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

export async function excluirVideo(id) {
  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);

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

export async function renomearVideo(id, novoTitulo) {
  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => {
      if (!request.result) {
        reject(new Error('Vídeo não encontrado.'));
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
