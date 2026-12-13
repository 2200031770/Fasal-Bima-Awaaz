/**
 * Outbox for voice clips recorded when the cloud speech service could not be reached.
 * The audio is kept in IndexedDB (not localStorage: audio is too big, and must survive reloads).
 * Each clip is sent once it can be, with retries and growing waits. The clip id is the idempotency
 * key: a clip that already has a result is never sent twice, even if two tabs race.
 *
 * Status of a clip:  PENDING_TRANSCRIPTION -> TRANSCRIBED | FAILED   (FAILED can be retried by hand)
 * Nothing here ever makes up text for a clip that has not been transcribed.
 */
const DB_NAME = 'fba-outbox';
const STORE = 'clips';
export const MAX_ATTEMPTS = 6;

export const backoffMs = (attempts) => Math.min(5 * 60 * 1000, 2000 * 2 ** Math.max(0, attempts - 1));

function open(idb = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!idb) return reject(new Error('no-indexeddb'));
    const req = idb.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const run = async (mode, fn, idb) => {
  const db = await open(idb);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const out = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(out && out.result !== undefined ? out.result : out);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('aborted'));
  });
};

/** Store a clip. Resolves ONLY after the write is committed, so "saved" is never claimed early. */
export async function queueClip({ wav, lang, hint = '', reportId = '' }, idb) {
  const id = `clip_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const rec = { id, wav, lang, hint, reportId, status: 'PENDING_TRANSCRIPTION', attempts: 0, nextAt: 0, createdAt: Date.now(), text: '', meta: null };
  await run('readwrite', (st) => st.put(rec), idb);
  return id;
}

export async function listClips(idb) {
  const all = await run('readonly', (st) => st.getAll(), idb);
  return (all || []).sort((a, b) => a.createdAt - b.createdAt); // order of speaking is preserved
}

export async function updateClip(id, patch, idb) {
  const db = await open(idb);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const st = tx.objectStore(STORE);
    const g = st.get(id);
    g.onsuccess = () => {
      if (g.result) st.put({ ...g.result, ...patch });
    };
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export const removeClip = (id, idb) => run('readwrite', (st) => st.delete(id), idb);

let draining = false;
/**
 * Send every due clip, oldest first. `transcribe(wav, lang, hint)` must return { transcript, provider, model, ... }.
 * `onResult(clip, heard)` is called for each success. Safe to call often: only one drain runs at a time.
 */
export async function drainOutbox({ transcribe, onResult, idb, now = Date.now() }) {
  if (draining) return { sent: 0, failed: 0, skipped: true };
  draining = true;
  let sent = 0;
  let failed = 0;
  try {
    for (const clip of await listClips(idb)) {
      if (clip.status === 'TRANSCRIBED' || clip.status === 'FAILED') continue;
      if (clip.nextAt > now) continue;
      try {
        const heard = await transcribe(clip.wav, clip.lang, clip.hint);
        await updateClip(clip.id, { status: 'TRANSCRIBED', text: heard.transcript || '', meta: { provider: heard.provider, model: heard.model, languageCode: heard.languageCode, fallbackUsed: heard.fallbackUsed } }, idb);
        sent += 1;
        if (onResult) onResult({ ...clip, status: 'TRANSCRIBED' }, heard);
      } catch (err) {
        failed += 1;
        const attempts = clip.attempts + 1;
        const permanent = err && (err.code === 'invalid-request' || err.code === 'audio-too-long' || err.code === 'key-rejected');
        const dead = permanent || attempts >= MAX_ATTEMPTS;
        await updateClip(clip.id, { attempts, status: dead ? 'FAILED' : 'PENDING_TRANSCRIPTION', nextAt: Date.now() + backoffMs(attempts), lastError: err && err.code ? err.code : 'network-or-timeout' }, idb);
        if (!permanent && err && err.code === 'network-or-timeout') break; // still offline: stop, try again on reconnect
      }
    }
  } finally {
    draining = false;
  }
  return { sent, failed, skipped: false };
}

/** Put a FAILED clip back in the queue (manual retry button). */
export const retryClip = (id, idb) => updateClip(id, { status: 'PENDING_TRANSCRIPTION', attempts: 0, nextAt: 0 }, idb);
