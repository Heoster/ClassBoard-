import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { loadSession, saveSession, type OfflineSession } from '../lib/offline/session';

const session = (name: string): OfflineSession => ({
  name, source: new Uint8Array([37, 80, 68, 70]).buffer,
  pages: [{ id: 'pdf-1', sourcePage: 1, background: '#ffffff' }],
  page: 1, annotations: [],
});
function clearDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase('codeex-offline-board');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('database blocked'));
  });
}
afterEach(clearDatabase);

describe('offline board storage', () => {
  it('starts empty and restores PDF bytes and board data', async () => {
    expect(await loadSession()).toBeNull();
    await saveSession(session('Lesson.pdf'));
    const saved = await loadSession();
    expect(saved?.name).toBe('Lesson.pdf');
    expect(Array.from(new Uint8Array(saved!.source!))).toEqual([37, 80, 68, 70]);
    expect(saved?.pages[0].sourcePage).toBe(1);
  });
  it('orders concurrent writes so the latest board wins', async () => {
    await Promise.all([saveSession(session('one')), saveSession(session('two')), saveSession(session('three'))]);
    expect((await loadSession())?.name).toBe('three');
  });
  it('rejects a corrupted stored session rather than silently replacing it', async () => {
    await saveSession({ ...session('bad'), pages: [] });
    await expect(loadSession()).rejects.toThrow('invalid');
  });
});
