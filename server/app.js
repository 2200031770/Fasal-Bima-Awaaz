import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { SUPPORTED_LANGS, UpstreamError, synthesize, transcribeDetailed } from './sarvam.js';
import { checkGroqKey } from './groq.js';
import { sttProviders, transcribeChain } from './stt.js';
import { keytermsFor } from './keyterms.js';

const MAX_STT_BYTES = 2 * 1024 * 1024; // ~60 s of 16 kHz mono WAV
const MAX_STT_SECONDS = 30;
const MAX_TTS_CHARS = 600;
const TTS_CACHE_MAX = 400;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.webmanifest': 'application/manifest+json',
};

// Microphone, camera and location only for our own pages. Nothing is embedded, nothing sniffed.
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'microphone=(self), camera=(self), geolocation=(self)',
  'X-Frame-Options': 'DENY',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}

function sendJson(res, status, obj) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json' });
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error('too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** Duration of a 16-bit PCM WAV from its header; null if it is not a WAV we can read. */
export function wavSeconds(buf) {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') return null;
  const rate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bits = buf.readUInt16LE(34);
  // Only trust a header that looks like real audio. Anything odd is left for the provider to judge.
  if (rate < 8000 || rate > 96000 || channels < 1 || channels > 2 || ![8, 16, 24, 32].includes(bits)) return null;
  const dataBytes = buf.length - 44;
  return dataBytes / (rate * channels * (bits / 8));
}

/** Plain-English reason for an upstream status, for diagnostics. Never contains the key or provider text. */
export function reasonFor(status) {
  if (status === 401 || status === 403) return 'key-rejected';
  if (status === 402 || status === 429) return 'quota-or-rate-limit';
  if (status === 400 || status === 422) return 'invalid-request';
  if (status === 404) return 'unsupported-model-or-language';
  if (status === 0) return 'network-or-timeout';
  if (status >= 500) return 'provider-outage';
  return 'upstream-failed';
}

/** Simple per-IP limiter so a public link cannot burn the API credits. */
function makeLimiter(perMinute) {
  const hits = new Map();
  return (ip, now = Date.now()) => {
    const windowStart = now - 60000;
    const list = (hits.get(ip) || []).filter((t) => t > windowStart);
    if (list.length >= perMinute) {
      hits.set(ip, list);
      return false;
    }
    list.push(now);
    hits.set(ip, list);
    if (hits.size > 5000) hits.clear();
    return true;
  };
}

/** 1 second of silence, 16 kHz mono 16-bit WAV. Only used by the self-test. */
function silentWav(seconds = 1, rate = 16000) {
  const dataLen = seconds * rate * 2;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataLen, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(dataLen, 40);
  return buf;
}

export function createApp(cfg, { fetchImpl = fetch, distDir = 'dist' } = {}) {
  // Listening can run on Sarvam, Groq, or both (backup). Speaking needs Sarvam (Groq has no Indian-language voice).
  const providers = cfg.disabled ? [] : sttProviders(cfg);
  const sttOn = providers.length > 0;
  const ttsOn = Boolean(cfg.apiKey) && !cfg.disabled;
  const cloudOn = sttOn || ttsOn;
  const primaryModel = providers[0] === 'groq' ? cfg.groqModel : cfg.sttModel;
  const modelsInfo = () => ({
    stt: sttOn ? primaryModel : null,
    tts: ttsOn ? cfg.ttsModel : null,
    backup: providers.length > 1 ? (providers[1] === 'groq' ? cfg.groqModel : cfg.sttModel) : null,
  });
  const allow = makeLimiter(cfg.rateLimitPerMin);
  const ttsCache = new Map();
  const root = path.resolve(distDir);
  const stats = { sttOk: 0, ttsOk: 0, failures: 0, fallbacks: 0, byProvider: { sarvam: 0, groq: 0 }, startedAt: Date.now() };
  let selfTest = { at: 0, result: null };

  /**
   * Proves every configured provider works: one tiny real Sarvam speech call, and a free
   * Groq "list models" call. Cached for 60 s so a polling page cannot burn credits.
   */
  async function runSelfTest() {
    if (selfTest.result && Date.now() - selfTest.at < 60000) return selfTest.result;
    const out = { providers: {} };
    const errName = (err) => {
      const status = err instanceof UpstreamError ? err.status : 0;
      return status === 401 || status === 403 ? 'key-rejected' : 'upstream-failed';
    };
    if (ttsOn) {
      const t0 = Date.now();
      try {
        const wav = await synthesize({ text: 'ok', lang: 'en-IN' }, cfg, fetchImpl);
        out.providers.sarvam = { ok: wav.length > 100, ms: Date.now() - t0, bytes: wav.length };
      } catch (err) {
        out.providers.sarvam = { ok: false, ms: Date.now() - t0, error: errName(err) };
      }
    }
    if (ttsOn) {
      // Listening uses a different endpoint (and sometimes a different model permission) than speaking,
      // so prove it separately. A silent 1 s clip is enough: a 200, or a 400/422 about the audio itself,
      // both mean the key and model were accepted. 401/403 means the key or plan is the problem.
      const t0 = Date.now();
      try {
        const r = await transcribeDetailed({ audio: silentWav(), lang: 'hi-IN' }, cfg, fetchImpl);
        out.providers.sarvamStt = { ok: true, ms: Date.now() - t0, model: r.model };
      } catch (err) {
        const status = err instanceof UpstreamError ? err.status : 0;
        const reachedModel = status === 400 || status === 422;
        out.providers.sarvamStt = reachedModel
          ? { ok: true, ms: Date.now() - t0, note: 'silent clip not transcribed (expected)', status }
          : { ok: false, ms: Date.now() - t0, error: errName(err), status };
      }
    }
    if (cfg.groqApiKey && !cfg.disabled) {
      const t0 = Date.now();
      try {
        const info = await checkGroqKey(cfg, fetchImpl);
        out.providers.groq = { ok: true, ms: Date.now() - t0, modelListed: info.modelListed };
      } catch (err) {
        out.providers.groq = { ok: false, ms: Date.now() - t0, error: errName(err) };
      }
    }
    const list = Object.values(out.providers);
    const firstBad = list.find((p) => !p.ok);
    const result = {
      ok: list.length > 0 && !firstBad,
      ...(out.providers.sarvam ? { ms: out.providers.sarvam.ms, bytes: out.providers.sarvam.bytes } : {}),
      ...(firstBad ? { error: firstBad.error } : {}),
      providers: out.providers,
    };
    selfTest = { at: Date.now(), result };
    return result;
  }

  async function handleStt(req, res, url) {
    const lang = url.searchParams.get('lang') || '';
    if (!SUPPORTED_LANGS.has(lang)) return sendJson(res, 400, { error: 'bad-language' });
    let audio;
    try {
      audio = await readBody(req, MAX_STT_BYTES);
    } catch (err) {
      return sendJson(res, err.status || 400, { error: 'bad-body' });
    }
    if (audio.length < 1000) return sendJson(res, 400, { error: 'audio-too-short' });
    // Sarvam's REST endpoint takes at most 30 s. Say so plainly rather than let it fail upstream and retry.
    const seconds = wavSeconds(audio);
    if (seconds !== null && seconds > MAX_STT_SECONDS) return sendJson(res, 413, { error: 'audio-too-long', maxSeconds: MAX_STT_SECONDS });
    if (seconds !== null && seconds < 0.2) return sendJson(res, 400, { error: 'audio-too-short' });
    try {
      const keyterms = keytermsFor(url.searchParams.get('hint') || '', lang);
      const r = await transcribeChain({ audio, lang, keyterms }, cfg, fetchImpl);
      stats.sttOk += 1;
      stats.byProvider[r.provider] += 1;
      if (r.fellBack) stats.fallbacks += 1;
      stats.last = { provider: r.provider, model: r.model, languageCode: lang, fallbackUsed: r.fellBack, at: Date.now() };
      // Same shape the client shows in diagnostics. The transcript is whatever the provider heard, never invented.
      return sendJson(res, 200, {
        transcript: r.transcript,
        provider: r.provider,
        model: r.model,
        languageCode: lang,
        fallbackUsed: r.fellBack,
        fellBack: r.fellBack, // kept for older clients
        failures: (r.failures || []).map((f) => ({ provider: f.provider, reason: reasonFor(f.status) })),
        keytermsSent: keyterms.length,
      });
    } catch (err) {
      return upstreamFailure(res, err, 'stt');
    }
  }

  async function handleTts(req, res) {
    let body;
    try {
      body = JSON.parse((await readBody(req, 8 * 1024)).toString('utf8'));
    } catch {
      return sendJson(res, 400, { error: 'bad-body' });
    }
    const text = String(body?.text ?? '').trim();
    const lang = String(body?.lang ?? '');
    if (!SUPPORTED_LANGS.has(lang)) return sendJson(res, 400, { error: 'bad-language' });
    if (!text || text.length > MAX_TTS_CHARS) return sendJson(res, 400, { error: 'bad-text' });

    const key = crypto.createHash('sha1').update(`${lang}|${cfg.ttsSpeaker}|${text}`).digest('hex');
    let wav = ttsCache.get(key);
    const hit = Boolean(wav);
    if (!wav) {
      try {
        wav = await synthesize({ text, lang }, cfg, fetchImpl);
      } catch (err) {
        return upstreamFailure(res, err, 'tts');
      }
      stats.ttsOk += 1;
      ttsCache.set(key, wav);
      if (ttsCache.size > TTS_CACHE_MAX) ttsCache.delete(ttsCache.keys().next().value);
    }
    return send(res, 200, wav, { 'Content-Type': 'audio/wav', 'X-Cache': hit ? 'HIT' : 'MISS' });
  }

  function upstreamFailure(res, err, which) {
    const status = err instanceof UpstreamError ? err.status : 0;
    // Log the reason on the server only. The key and upstream text never go to the browser.
    stats.failures += 1;
    console.error(`[${which}] upstream failure:`, status || err?.name, err?.message?.slice(0, 200));
    if (status === 401 || status === 403) return sendJson(res, 502, { error: 'key-rejected', reason: 'key-rejected' });
    if (status === 402 || status === 429) return sendJson(res, 429, { error: 'upstream-busy', reason: 'quota-or-rate-limit' });
    return sendJson(res, 502, { error: 'upstream-failed', reason: reasonFor(status), failures: (err && err.failures || []).map((f) => ({ provider: f.provider, reason: reasonFor(f.status) })) });
  }

  function serveStatic(req, res, url) {
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    let file = path.join(root, rel);
    if (file !== root && !file.startsWith(root + path.sep)) return send(res, 403, 'Forbidden');
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    if (!fs.existsSync(file)) return send(res, 404, 'Build missing. Run: npm run build');
    const ext = path.extname(file).toLowerCase();
    const immutable = file.includes(`${path.sep}assets${path.sep}`);
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    fs.createReadStream(file).pipe(res);
  }

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://local');
      if (url.pathname === '/api/health') return sendJson(res, 200, { ok: true });
      if (url.pathname === '/api/voice/status') {
        return sendJson(res, 200, {
          provider: providers[0] || (ttsOn ? 'sarvam' : null),
          stt: sttOn,
          tts: ttsOn,
          sttProviders: providers,
          keys: { sarvam: Boolean(cfg.apiKey), groq: Boolean(cfg.groqApiKey) },
          last: stats.last || null,
          models: cloudOn ? modelsInfo() : null,
        });
      }
      if (url.pathname === '/api/voice/selftest') {
        if (!cloudOn) return sendJson(res, 503, { ok: false, error: 'cloud-voice-off' });
        const ip = req.socket.remoteAddress || 'unknown';
        if (!allow(ip)) return sendJson(res, 429, { error: 'rate-limited' });
        return sendJson(res, 200, { ...(await runSelfTest()), models: modelsInfo() });
      }
      if (url.pathname === '/api/voice/stats') {
        return sendJson(res, 200, { ...stats, uptimeS: Math.round((Date.now() - stats.startedAt) / 1000) });
      }
      if (url.pathname.startsWith('/api/')) {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'method' });
        if (!cloudOn) return sendJson(res, 503, { error: 'cloud-voice-off' });
        const ip = req.socket.remoteAddress || 'unknown';
        if (!allow(ip)) return sendJson(res, 429, { error: 'rate-limited' });
        if (url.pathname === '/api/stt') {
          if (!sttOn) return sendJson(res, 503, { error: 'cloud-voice-off' });
          return await handleStt(req, res, url);
        }
        if (url.pathname === '/api/tts') {
          if (!ttsOn) return sendJson(res, 503, { error: 'cloud-voice-off' });
          return await handleTts(req, res);
        }
        return sendJson(res, 404, { error: 'not-found' });
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
      return serveStatic(req, res, url);
    } catch (err) {
      console.error('server error', err);
      if (!res.headersSent) sendJson(res, 500, { error: 'server' });
      else res.end();
    }
  });
}
