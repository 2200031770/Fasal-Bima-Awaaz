/**
 * Thin Sarvam AI client used ONLY on the server. The API key never reaches the browser.
 *
 * Contract (checked against docs.sarvam.ai on 12 Dec 2026):
 *   POST {base}/speech-to-text   multipart: file, model, mode, language_code, keyterms
 *        -> { request_id, transcript, language_code }
 *        model: saaras:v4 (default, latest) or saaras:v3 (legacy). mode only on these two.
 *        keyterms: JSON array in one form field, saaras:v4 only. REST audio limit: 30 s.
 *   POST {base}/text-to-speech   json: text (1-2500 chars), language_code (required),
 *        model (bulbul:v3 | bulbul:v4-flash), speaker (must match the model),
 *        pace 0.5-2, speech_sample_rate in {8000,16000,22050,24000,32000,44100,48000}
 *        -> { request_id, audios: [base64 wav] }
 * Auth header: api-subscription-key
 *
 * Robustness added on top of the plain calls:
 *   - If the main STT model is rejected (400/404/422), retry once on the fallback model.
 *   - If the TTS speaker is rejected (400), retry once with the API's own default speaker.
 *   - One retry on 429, 5xx and network errors, with a short pause.
 */

export class UpstreamError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'UpstreamError';
    this.status = status;
  }
}

export const SUPPORTED_LANGS = new Set([
  'te-IN', 'hi-IN', 'en-IN', 'mr-IN', 'ta-IN', 'kn-IN', 'bn-IN', 'gu-IN', 'ml-IN', 'pa-IN',
]);

/** Remove things that break keys when a .env is edited on Windows or copied from a chat: BOM, CR, quotes, spaces. */
export const cleanKey = (v) =>
  String(v || '')
    .replace(/^\uFEFF/, '')
    .replace(/[\r\n]/g, '')
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .trim();

export function loadConfig(env = process.env) {
  const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);
  return {
    apiKey: cleanKey(env.SARVAM_API_KEY),
    baseUrl: (env.SARVAM_BASE_URL || 'https://api.sarvam.ai').replace(/\/+$/, ''),
    sttModel: env.SARVAM_STT_MODEL || 'saaras:v4',
    sttFallbackModel: env.SARVAM_STT_FALLBACK_MODEL || 'saaras:v3',
    sttMode: env.SARVAM_STT_MODE || 'transcribe',
    ttsModel: env.SARVAM_TTS_MODEL || 'bulbul:v3',
    ttsSpeaker: env.SARVAM_TTS_SPEAKER || 'shubh',
    ttsPace: num(env.SARVAM_TTS_PACE, 0.95),
    // Groq Whisper: the backup listener (free tier). Used when Sarvam fails, or alone if there is no Sarvam key.
    groqApiKey: cleanKey(env.GROQ_API_KEY),
    groqBaseUrl: (env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
    groqModel: env.GROQ_STT_MODEL || 'whisper-large-v3',
    sttOrder: String(env.STT_PROVIDER_ORDER || 'sarvam,groq')
      .split(',')
      .map((x) => x.trim().toLowerCase())
      .filter((x) => x === 'sarvam' || x === 'groq'),
    timeoutMs: num(env.SARVAM_TIMEOUT_MS, 12000),
    retryDelayMs: num(env.SARVAM_RETRY_DELAY_MS, 250),
    rateLimitPerMin: num(env.RATE_LIMIT_PER_MIN, 90),
    disabled: env.DISABLE_CLOUD_VOICE === '1' || env.DISABLE_CLOUD_VOICE === 'true',
    port: num(env.PORT, 3001),
  };
}

function authHeaders(cfg) {
  return { 'api-subscription-key': cfg.apiKey };
}

async function readError(res, label = 'Sarvam') {
  let detail = '';
  try {
    detail = (await res.text()).slice(0, 300);
  } catch {
    // Ignore body read errors.
  }
  return new UpstreamError(res.status, `${label} ${res.status}: ${detail}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const retryable = (status) => status === 429 || status >= 500;

/**
 * Run one upstream call. Retries once on network errors, 429 and 5xx.
 * `makeRequest` must build a fresh request each time (a FormData body cannot be reused safely).
 */
export async function callWithRetry(makeRequest, cfg, label = 'Sarvam') {
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await makeRequest();
      if (res.ok) return res;
      lastErr = await readError(res, label);
      if (!retryable(res.status)) throw lastErr;
    } catch (err) {
      if (err instanceof UpstreamError && !retryable(err.status)) throw err;
      lastErr = err instanceof UpstreamError ? err : new UpstreamError(0, err?.message || 'network');
    }
    if (attempt === 0) await sleep(cfg.retryDelayMs ?? 250);
  }
  throw lastErr;
}

// 403 is included: a key that is valid but not enabled for saaras:v4 must still work on saaras:v3.
const MODEL_REJECTED = new Set([400, 403, 404, 422]);

function buildSttForm({ audio, lang, model, mode, keyterms, filename = 'speech.wav', mime = 'audio/wav' }) {
  const form = new FormData();
  form.append('file', new Blob([audio], { type: mime }), filename);
  form.append('model', model);
  form.append('language_code', lang);
  // "mode" is accepted only by the saaras models.
  if (model.startsWith('saaras')) form.append('mode', mode);
  // "keyterms" works only on saaras:v4; one form field holding a JSON array.
  if (model === 'saaras:v4' && keyterms && keyterms.length) {
    form.append('keyterms', JSON.stringify(keyterms.slice(0, 50)));
  }
  return form;
}

async function sttOnce({ audio, lang, model, keyterms, filename, mime }, cfg, fetchImpl) {
  const res = await callWithRetry(
    () =>
      fetchImpl(`${cfg.baseUrl}/speech-to-text`, {
        method: 'POST',
        headers: authHeaders(cfg),
        body: buildSttForm({ audio, lang, model, mode: cfg.sttMode, keyterms, filename, mime }),
        signal: AbortSignal.timeout(cfg.timeoutMs),
      }),
    cfg
  );
  const data = await res.json();
  return String(data.transcript ?? '').trim();
}

/** Returns { transcript, model } so the caller can see which model really answered. */
export async function transcribeDetailed({ audio, lang, keyterms = [], filename, mime }, cfg, fetchImpl = fetch) {
  try {
    const transcript = await sttOnce({ audio, lang, model: cfg.sttModel, keyterms, filename, mime }, cfg, fetchImpl);
    return { transcript, model: cfg.sttModel };
  } catch (err) {
    const canFallBack =
      err instanceof UpstreamError &&
      MODEL_REJECTED.has(err.status) &&
      cfg.sttFallbackModel &&
      cfg.sttFallbackModel !== cfg.sttModel;
    if (!canFallBack) throw err;
    console.error(`[stt] ${cfg.sttModel} rejected (${err.status}), retrying on ${cfg.sttFallbackModel}`);
    const transcript = await sttOnce({ audio, lang, model: cfg.sttFallbackModel, keyterms: [], filename, mime }, cfg, fetchImpl);
    return { transcript, model: cfg.sttFallbackModel };
  }
}

export async function transcribe(args, cfg, fetchImpl = fetch) {
  return (await transcribeDetailed(args, cfg, fetchImpl)).transcript;
}

async function ttsOnce({ text, lang, speaker }, cfg, fetchImpl) {
  const body = {
    text,
    language_code: lang,
    model: cfg.ttsModel,
    pace: cfg.ttsPace,
    speech_sample_rate: cfg.ttsSampleRate ?? 24000,
  };
  if (speaker) body.speaker = speaker;
  const res = await callWithRetry(
    () =>
      fetchImpl(`${cfg.baseUrl}/text-to-speech`, {
        method: 'POST',
        headers: { ...authHeaders(cfg), 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(cfg.timeoutMs),
      }),
    cfg
  );
  const data = await res.json();
  const b64 = Array.isArray(data.audios) ? data.audios.join('') : '';
  if (!b64) throw new UpstreamError(502, 'Sarvam returned no audio');
  return Buffer.from(b64, 'base64');
}

export async function synthesize({ text, lang, sampleRate }, cfg, fetchImpl = fetch) {
  const effective = sampleRate ? { ...cfg, ttsSampleRate: sampleRate } : cfg;
  try {
    return await ttsOnce({ text, lang, speaker: cfg.ttsSpeaker }, effective, fetchImpl);
  } catch (err) {
    // A speaker that does not belong to the chosen model returns 400. Use the API default voice.
    if (err instanceof UpstreamError && err.status === 400 && cfg.ttsSpeaker) {
      console.error(`[tts] speaker "${cfg.ttsSpeaker}" rejected, retrying with the default voice`);
      return ttsOnce({ text, lang, speaker: null }, effective, fetchImpl);
    }
    throw err;
  }
}
