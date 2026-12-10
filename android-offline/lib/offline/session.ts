import type { Annotation } from '../../types/annotation';

export type OfflinePage = { id: string; sourcePage?: number; background: string; aspectRatio?: '16:9' | '4:3' | 'portrait' };
export type OfflineSession = { source: ArrayBuffer | null; name: string; pages: OfflinePage[]; page: number; annotations: Annotation[] };
const DB_NAME = 'codeex-offline-board';
const STORE = 'session';
const KEY = 'current';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local storage'));
    request.onblocked = () => reject(new Error('Local storage is blocked by another window'));
  });
}

function isSession(value: unknown): value is OfflineSession {
  if (!value || typeof value !== 'object') return false;
  const s = value as OfflineSession;
  return (s.source === null || s.source instanceof ArrayBuffer) && typeof s.name === 'string' &&
    Array.isArray(s.pages) && s.pages.length > 0 && Array.isArray(s.annotations) &&
    Number.isInteger(s.page) && s.page >= 1 && s.page <= s.pages.length;
}

export async function loadSession(): Promise<OfflineSession | null> {
  const db = await openDatabase();
  try {
    const value = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Could not read local session'));
      tx.onabort = () => reject(tx.error ?? new Error('Local session read was interrupted'));
    });
    if (value === undefined) return null;
    if (!isSession(value)) throw new Error('The local session is invalid and could not be restored');
    return value;
  } finally { db.close(); }
}

// Serialisation ensures a slower old save cannot overwrite a newer session.
let tail: Promise<unknown> = Promise.resolve();
export function saveSession(session: OfflineSession): Promise<void> {
  const write = async () => {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(session, KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Could not save local session'));
        tx.onabort = () => reject(tx.error ?? new Error('Local save was interrupted'));
      });
    } finally { db.close(); }
  };
  const result = tail.then(write, write);
  tail = result.catch(() => {});
  return result;
}
