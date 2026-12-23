// Keeps audio files in IndexedDB, a database inside this browser. The files are
// never uploaded, so the server only knows a song's details.
const STORE = 'audio';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('repbeat', 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
}

async function run(mode, action) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const query = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(query.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export const saveAudio = (songId, file) => run('readwrite', (store) => store.put(file, songId));
export const getAudio = (songId) => run('readonly', (store) => store.get(songId));
export const deleteAudio = (songId) => run('readwrite', (store) => store.delete(songId));
export const listAudioIds = () => run('readonly', (store) => store.getAllKeys());

/** Reads the length of an audio file in whole seconds. */
export function readDuration(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Math.round(audio.duration));
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file cannot be played. Try an MP3.'));
    };
    audio.src = url;
  });
}
