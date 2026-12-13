/**
 * Pre-recorded voice pack. The fixed sentences of the app (greeting, 8 questions, "Is this
 * correct?", retry hints, crop and damage names, digits 0-9) are generated ONCE ahead of time
 * (see scripts/) and shipped inside the app as small audio files in public/audio/.
 * Playing a file needs no phone voice, no internet and no API key, so the app can always
 * speak the important sentences, in every language that has a pack.
 *
 * Files are found through /audio/manifest.json:  { "te-IN": { "<hash of text>": "file.mp3" } }
 */

const state = { manifest: null, current: null };
const cache = new Map(); // url -> true (browser keeps the bytes; this only avoids refetch logic)

/** 32-bit FNV-1a over the UTF-8 bytes of the text. Same function lives in scripts/. */
export function packHash(text) {
  const bytes = new TextEncoder().encode(String(text).trim());
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function __setPackForTests(manifest) {
  state.manifest = manifest;
}

export async function loadAudioPack(fetchImpl = globalThis.fetch) {
  try {
    const res = await fetchImpl('/audio/manifest.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('no pack');
    const data = await res.json();
    state.manifest = data && typeof data === 'object' ? data : null;
  } catch {
    state.manifest = null;
  }
  return packLanguages();
}

export function packLanguages() {
  return state.manifest ? Object.keys(state.manifest).filter((k) => !k.startsWith('_')) : [];
}

function urlFor(text, lang) {
  const file = state.manifest?.[lang]?.[packHash(text)];
  return file ? `/audio/${lang}/${file}` : null;
}

export const hasPackAudio = (text, lang) => Boolean(urlFor(text, lang));

export function stopPack() {
  const a = state.current;
  state.current = null;
  if (a) {
    try {
      a.pause();
    } catch {
      // Ignore pause errors.
    }
    if (a.__settle) a.__settle({ spoken: false, reason: 'canceled' });
  }
}

function playUrl(url) {
  return new Promise((resolve) => {
    if (typeof Audio === 'undefined') {
      resolve({ spoken: false, reason: 'unsupported' });
      return;
    }
    const audio = new Audio(url);
    let settled = false;
    let guard = null;
    const settle = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      if (state.current === audio) state.current = null;
      resolve(result);
    };
    audio.__settle = settle;
    audio.onended = () => settle({ spoken: true, voiceName: 'pack' });
    audio.onerror = () => settle({ spoken: false, reason: 'pack-failed' });
    guard = setTimeout(() => settle({ spoken: false, reason: 'pack-failed' }), 30000);
    state.current = audio;
    audio.play().catch((err) => {
      settle({ spoken: false, reason: err && err.name === 'NotAllowedError' ? 'autoplay' : 'pack-failed' });
    });
    cache.set(url, true);
  });
}

/** Play the recorded sentence for exactly this text. { spoken:false, reason:'no-pack' } if none. */
export async function speakFromPack(text, lang) {
  const url = urlFor(String(text || '').trim(), lang);
  if (!url) return { spoken: false, reason: 'no-pack' };
  stopPack();
  return playUrl(url);
}

/** Play a digit string one recorded digit at a time. Needs a clip for every digit used. */
export async function speakDigitsFromPack(digitString, lang) {
  const chars = String(digitString || '').replace(/\s+/g, '').split('');
  if (chars.length === 0 || !chars.every((c) => /^[0-9]$/.test(c))) return { spoken: false, reason: 'no-pack' };
  const urls = chars.map((c) => urlFor(c, lang));
  if (urls.some((u) => !u)) return { spoken: false, reason: 'no-pack' };
  stopPack();
  let cancelled = false;
  for (const u of urls) {
    const res = await playUrl(u);
    if (!res.spoken) {
      cancelled = res.reason === 'canceled';
      return { spoken: false, reason: cancelled ? 'canceled' : res.reason };
    }
  }
  return { spoken: true, voiceName: 'pack' };
}
