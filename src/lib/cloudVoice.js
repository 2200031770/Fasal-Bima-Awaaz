/**
 * Cloud voice engine (Sarvam AI through OUR server at /api/*).
 * The API key lives on the server only. If the server has no key, or any call keeps
 * failing, isCloudReady() turns false and speech.js uses the browser engine instead.
 */
import { createEndpointer } from './endpointer.js';
import { downsample, encodeWav, rms } from './wav.js';

const TARGET_RATE = 16000;
const TICK_MS = 50;
const MAX_FAILS_BEFORE_PAUSE = 2;
const PAUSE_MS = 90 * 1000;
const CACHE_MAX = 120;

const state = {
  stt: false,
  tts: false,
  failStreak: 0,
  pausedUntil: 0,
  lastStt: null, // { provider, model, languageCode, fallbackUsed, at }
  lastError: null, // { code, at }  safe codes only, never provider text
  keys: null,
  probedAt: 0,
};

export const getLastStt = () => state.lastStt;
export const getLastSttError = () => state.lastError;

let activeRecording = null; // { finish(reason) }
let activeAudio = null; // HTMLAudioElement
const audioCache = new Map(); // key -> Promise<string objectURL | null>

export function __resetCloudForTests(next = {}) {
  state.stt = Boolean(next.stt);
  state.tts = Boolean(next.tts);
  state.failStreak = 0;
  state.pausedUntil = 0;
  state.lastStt = null;
  state.lastError = null;
  audioCache.clear();
  activeRecording = null;
  activeAudio = null;
}

const paused = () => Date.now() < state.pausedUntil;

function noteFailure() {
  state.failStreak += 1;
  if (state.failStreak >= MAX_FAILS_BEFORE_PAUSE) {
    state.pausedUntil = Date.now() + PAUSE_MS;
    state.failStreak = 0;
  }
}
const noteSuccess = () => {
  state.failStreak = 0;
};

export function cloudStatus() {
  return { stt: state.stt, tts: state.tts, paused: paused() };
}

export async function probeCloudVoice(fetchImpl = globalThis.fetch) {
  try {
    const res = await fetchImpl('/api/voice/status', { cache: 'no-store' });
    if (!res.ok) throw new Error('status');
    const data = await res.json();
    state.stt = Boolean(data.stt);
    state.tts = Boolean(data.tts);
    state.keys = data.keys || null;
    state.pausedUntil = 0; // a fresh, healthy probe clears an earlier pause
  } catch {
    state.stt = false;
    state.tts = false;
  }
  state.probedAt = Date.now();
  return cloudStatus();
}

/**
 * The backend can start AFTER the page (npm run dev starts both at once, Vite is faster). A single
 * probe at page load therefore used to leave cloud voice off for the whole session. This keeps
 * re-checking until the backend answers, and again whenever the phone comes back online.
 */
let watching = false;
export function watchCloudVoice(fetchImpl = globalThis.fetch, { everyMs = 8000 } = {}) {
  if (watching || typeof window === 'undefined') return () => {};
  watching = true;
  const tick = () => {
    if (!state.stt && !state.tts) probeCloudVoice(fetchImpl);
  };
  const timer = setInterval(tick, everyMs);
  const onOnline = () => probeCloudVoice(fetchImpl);
  window.addEventListener('online', onOnline);
  return () => {
    watching = false;
    clearInterval(timer);
    window.removeEventListener('online', onOnline);
  };
}

function micApisPresent() {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) &&
    typeof MediaRecorder !== 'undefined' &&
    typeof (globalThis.AudioContext || globalThis.webkitAudioContext) !== 'undefined'
  );
}

// The farmer's choice about sending voice to the cloud speech service. 'no' keeps everything on the phone's own engines.
const CONSENT_KEY = 'fba.consent.cloudvoice';
export function getCloudConsent() {
  try {
    return globalThis.localStorage?.getItem(CONSENT_KEY) || null; // 'yes' | 'no' | null (not asked yet)
  } catch {
    return null;
  }
}
export function setCloudConsent(value) {
  try {
    globalThis.localStorage?.setItem(CONSENT_KEY, value ? 'yes' : 'no');
  } catch {
    // Storage blocked: the choice only lasts for this visit.
  }
}
const consented = () => getCloudConsent() !== 'no';

export const isCloudSttReady = () => state.stt && !paused() && micApisPresent() && consented();
export const isCloudTtsReady = () => state.tts && !paused() && typeof Audio !== 'undefined' && consented();

/** Send an already-recorded 16 kHz WAV to the speech service (used when queued audio is sent after reconnecting). */
export async function transcribeWav(wav, lang, { hint = '', fetchImpl = globalThis.fetch } = {}) {
  const heard = await postStt(wav, lang, fetchImpl, hint);
  state.lastStt = { provider: heard.provider, model: heard.model, languageCode: heard.languageCode, fallbackUsed: heard.fallbackUsed, at: Date.now() };
  return heard;
}

// ---------- Listening ----------

function pickRecorderMime() {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return options.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
}

/** Average all channels so a stereo recording is not reduced to its left channel only. */
export function mixToMono(channels) {
  if (!channels || channels.length === 0) return new Float32Array(0);
  if (channels.length === 1) return channels[0];
  const out = new Float32Array(channels[0].length);
  for (let c = 0; c < channels.length; c += 1) {
    const ch = channels[c];
    for (let i = 0; i < out.length; i += 1) out[i] += ch[i] / channels.length;
  }
  return out;
}

async function blobToWav16k(blob, Ctx) {
  // Asking the browser for a 16 kHz context makes decodeAudioData resample with its own good filter.
  // Older browsers refuse a custom rate; then we decode at the native rate and resample ourselves.
  let ctx;
  try {
    ctx = new Ctx({ sampleRate: TARGET_RATE });
  } catch {
    ctx = new Ctx();
  }
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const channels = [];
    for (let c = 0; c < decoded.numberOfChannels; c += 1) channels.push(decoded.getChannelData(c));
    const mono = mixToMono(channels);
    if (!mono.length) throw new Error('empty-audio');
    return encodeWav(downsample(mono, decoded.sampleRate, TARGET_RATE), TARGET_RATE);
  } finally {
    try {
      await ctx.close();
    } catch {
      // Ignore close errors.
    }
  }
}

// The server may try Sarvam (twice), then a fallback model, then Groq. Wait longer than that chain.
const STT_CLIENT_TIMEOUT_MS = 40000;

export class SttError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.name = 'SttError';
    this.code = code; // key-rejected | quota-or-rate-limit | invalid-request | audio-too-long | network-or-timeout | ...
    this.status = status;
  }
}

async function postStt(wav, lang, fetchImpl, hint = '') {
  let lastErr = null;
  const query = `lang=${encodeURIComponent(lang)}${hint ? `&hint=${encodeURIComponent(hint)}` : ''}`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetchImpl(`/api/stt?${query}`, {
        method: 'POST',
        headers: { 'Content-Type': 'audio/wav' },
        body: wav,
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(STT_CLIENT_TIMEOUT_MS) : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        return {
          transcript: String(data.transcript || '').trim(),
          provider: data.provider || 'unknown',
          model: data.model || '',
          languageCode: data.languageCode || lang,
          fallbackUsed: Boolean(data.fallbackUsed ?? data.fellBack),
          failures: Array.isArray(data.failures) ? data.failures : [],
        };
      }
      let code = `http-${res.status}`;
      try {
        const body = await res.json();
        code = body.reason || body.error || code;
      } catch {
        // Body was not JSON; keep the status code.
      }
      lastErr = new SttError(code, res.status);
      if (res.status >= 400 && res.status < 500 && res.status !== 429) break; // retry only 429/5xx
    } catch (err) {
      lastErr = err instanceof SttError ? err : new SttError('network-or-timeout');
    }
  }
  throw lastErr || new SttError('upstream-failed');
}

const joinText = (a, b) => [a, b].map((x) => String(x ?? '').trim()).filter(Boolean).join(' ');

/**
 * Same contract as the browser listen(): resolves with
 * { transcript, alternatives, confidence, error, reason, interrupted }.
 */
export async function cloudListen(speechCode, options = {}, deps = {}) {
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const { mode = 'short', carry = '', hint = '', onListeningChange, onInterim } = options;
  const digits = mode === 'digits';
  const endpointer = createEndpointer({
    noSpeechMs: options.noSpeechMs ?? (digits ? 12000 : 10000),
    endSilenceMs: options.endSilenceMs ?? (digits ? 2600 : 1500),
    maxMs: options.maxMs ?? (digits ? 30000 : 15000),
  });
  const done = (extra) => ({
    transcript: '', alternatives: [], confidence: 0, error: null, reason: '', interrupted: null, ...extra,
  });

  if (activeRecording) return done({ error: 'aborted' });

  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (err) {
    const name = err && err.name;
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return done({ error: 'audio-capture' });
    return done({ error: 'not-allowed' });
  }

  const meterCtx = new Ctx();
  // A page that starts listening on its own (no tap) can get a suspended AudioContext, which
  // would read silence forever. Try to resume it; if it stays suspended we record "blind".
  try {
    if (meterCtx.state === 'suspended') await meterCtx.resume();
  } catch {
    // Ignore resume errors; handled by the blind fallback below.
  }
  const blind = meterCtx.state !== 'running';
  const analyser = meterCtx.createAnalyser();
  analyser.fftSize = 1024;
  meterCtx.createMediaStreamSource(stream).connect(analyser);
  const buf = new Float32Array(analyser.fftSize);

  const mime = pickRecorderMime();
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size) chunks.push(e.data);
  };

  const stopped = new Promise((resolve) => {
    recorder.onstop = resolve;
  });

  let finishReason = '';
  let ticker = null;
  const startedAt = Date.now();
  const finish = (reason) => {
    if (finishReason) return;
    finishReason = reason;
    clearInterval(ticker);
    try {
      if (recorder.state !== 'inactive') recorder.stop();
    } catch {
      // Ignore stop errors.
    }
  };
  activeRecording = { finish };

  recorder.start();
  if (typeof onListeningChange === 'function') onListeningChange(true);
  // Blind mode: we cannot measure loudness, so record for a fixed window and let the
  // speech service decide whether anything was said.
  const blindMs = options.blindMs ?? (digits ? 14000 : 6500);
  ticker = setInterval(() => {
    if (blind) {
      if (Date.now() - startedAt >= blindMs) finish('blind-window');
      return;
    }
    analyser.getFloatTimeDomainData(buf);
    const verdict = endpointer.push(rms(buf), Date.now() - startedAt);
    if (verdict) finish(verdict.reason);
  }, TICK_MS);

  await stopped;
  clearInterval(ticker);
  stream.getTracks().forEach((t) => t.stop());
  try {
    await meterCtx.close();
  } catch {
    // Ignore close errors.
  }
  activeRecording = null;
  if (typeof onListeningChange === 'function') onListeningChange(false);

  // Nothing said: do not spend an API call.
  if (!blind && !endpointer.heard) return done({ error: carry ? null : 'no-speech', transcript: carry, alternatives: carry ? [carry] : [], reason: finishReason });

  try {
    const wav = await blobToWav16k(new Blob(chunks, { type: recorder.mimeType || mime }), Ctx);
    // Record-only: keep the audio for later (no internet). Nothing is sent and no transcript is invented.
    if (options.captureOnly) return done({ audio: wav, reason: finishReason, meta: { engine: 'none', pending: true } });
    const heard = await postStt(wav, speechCode, fetchImpl, hint);
    noteSuccess();
    state.lastStt = { provider: heard.provider, model: heard.model, languageCode: heard.languageCode, fallbackUsed: heard.fallbackUsed, at: Date.now() };
    state.lastError = null;
    const meta = { engine: heard.provider, model: heard.model, languageCode: heard.languageCode, fallbackUsed: heard.fallbackUsed, rawTranscript: heard.transcript };
    if (!heard.transcript) return done({ error: carry ? null : 'no-speech', transcript: carry, alternatives: carry ? [carry] : [], reason: finishReason, meta });
    const transcript = joinText(carry, heard.transcript);
    if (typeof onInterim === 'function') onInterim(transcript);
    return done({ transcript, alternatives: [transcript], reason: finishReason, meta });
  } catch (err) {
    noteFailure();
    const code = err instanceof SttError ? err.code : 'audio-conversion-failed';
    state.lastError = { code, at: Date.now() };
    return done({ error: 'aborted', reason: 'cloud-failed', sttError: code });
  }
}

export function cloudStopListening() {
  if (activeRecording) {
    activeRecording.finish('manual');
    return true;
  }
  return false;
}

export const isCloudListening = () => Boolean(activeRecording);

// ---------- Speaking ----------

const cacheKey = (text, lang) => `${lang}|${text}`;

function fetchAudioUrl(text, lang, fetchImpl) {
  const key = cacheKey(text, lang);
  if (audioCache.has(key)) return audioCache.get(key);
  const job = (async () => {
    const res = await fetchImpl('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`tts ${res.status}`);
    return URL.createObjectURL(await res.blob());
  })().catch(() => {
    audioCache.delete(key);
    return null;
  });
  audioCache.set(key, job);
  if (audioCache.size > CACHE_MAX) audioCache.delete(audioCache.keys().next().value);
  return job;
}

/** Warm the cache (the 8 questions are fixed text, so the second play is instant). */
export function prefetchCloudSpeech(texts, lang, fetchImpl = globalThis.fetch) {
  if (!isCloudTtsReady()) return;
  texts.filter(Boolean).forEach((t) => fetchAudioUrl(String(t), lang, fetchImpl));
}

export function cloudStopSpeaking() {
  if (activeAudio) {
    try {
      activeAudio.pause();
    } catch {
      // Ignore pause errors.
    }
    const a = activeAudio;
    activeAudio = null;
    if (a.__settle) a.__settle({ spoken: false, reason: 'canceled' });
  }
}

/** Resolves like the browser speak(): { spoken, reason?, voiceName? }. */
export async function cloudSpeak(text, speechCode, deps = {}) {
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  cloudStopSpeaking();
  const url = await fetchAudioUrl(text, speechCode, fetchImpl);
  if (!url) {
    noteFailure();
    return { spoken: false, reason: 'cloud-failed' };
  }
  noteSuccess();
  return new Promise((resolve) => {
    const audio = new Audio(url);
    let settled = false;
    const settle = (result) => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) activeAudio = null;
      resolve(result);
    };
    audio.__settle = settle;
    audio.onended = () => settle({ spoken: true, voiceName: 'Sarvam' });
    audio.onerror = () => settle({ spoken: false, reason: 'cloud-failed' });
    activeAudio = audio;
    audio.play().catch((err) => {
      // Autoplay blocked or decode failure: let the browser voice handle it.
      settle({ spoken: false, reason: err && err.name === 'NotAllowedError' ? 'autoplay' : 'cloud-failed' });
    });
  });
}
