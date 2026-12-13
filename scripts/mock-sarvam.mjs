/**
 * A strict stand-in for the Sarvam API, built from the published reference (docs.sarvam.ai).
 * It REJECTS anything the real API would reject: unknown fields, wrong enum values, a speaker
 * that does not belong to the model, keyterms on the wrong model, out-of-range numbers.
 * So when our server passes against this, its requests are shaped the way the real API wants.
 *
 * It cannot recognise real speech. For the loopback check it hides the spoken text inside the
 * WAV it returns from /text-to-speech (an extra "sTXT" chunk), and /speech-to-text reads it back.
 * That proves wiring, formats and error handling. It does NOT prove recognition accuracy:
 * only a run with a real key does (npm run verify:sarvam).
 */
import http from 'node:http';

export const STT_MODELS = ['saaras:v3', 'saaras:v4'];
export const STT_MODES = ['transcribe', 'translate', 'verbatim', 'translit', 'codemix'];
export const STT_LANGS = [
  'unknown', 'hi-IN', 'bn-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN', 'en-IN', 'gu-IN',
  'as-IN', 'ur-IN', 'ne-IN', 'kok-IN', 'ks-IN', 'sd-IN', 'sa-IN', 'sat-IN', 'mni-IN', 'brx-IN', 'mai-IN', 'doi-IN',
];
export const TTS_LANGS = [
  'hi-IN', 'bn-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN', 'en-IN', 'gu-IN',
];
export const TTS_MODELS = ['bulbul:v3', 'bulbul:v4-flash'];
export const V3_SPEAKERS = [
  'shubh', 'aditya', 'ritu', 'priya', 'neha', 'rahul', 'pooja', 'rohan', 'simran', 'kavya', 'amit', 'dev', 'ishita',
  'shreya', 'ratan', 'varun', 'manan', 'sumit', 'roopa', 'kabir', 'aayan', 'ashutosh', 'advait', 'anand', 'tanya',
  'tarun', 'sunny', 'mani', 'gokul', 'vijay', 'shruti', 'suhani', 'mohit', 'kavitha', 'rehan', 'soham', 'rupali',
];
const TTS_RATES = [8000, 16000, 22050, 24000, 32000, 44100, 48000];
const TTS_CODECS = ['wav', 'mp3', 'opus', 'flac', 'aac', 'linear16', 'mulaw', 'alaw'];
const TTS_KEYS = new Set([
  'text', 'language_code', 'speaker', 'pitch', 'pace', 'loudness', 'speech_sample_rate', 'enable_preprocessing',
  'model', 'output_audio_codec', 'temperature', 'dict_id', 'enable_cached_responses',
]);
const STT_FIELDS = new Set([
  'file', 'model', 'mode', 'language_code', 'with_timestamps', 'timestamp_granularity', 'input_audio_codec', 'keyterms',
]);

function wavWithText(text, rate = 16000) {
  const n = Math.floor(rate * 0.3);
  const payload = Buffer.from(text, 'utf8');
  const pad = payload.length % 2;
  const dataSize = n * 2;
  const total = 4 + (8 + 16) + (8 + dataSize) + (8 + payload.length + pad);
  const b = Buffer.alloc(8 + total);
  b.write('RIFF', 0); b.writeUInt32LE(total, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(dataSize, 40);
  let o = 44 + dataSize;
  b.write('sTXT', o); b.writeUInt32LE(payload.length, o + 4); payload.copy(b, o + 8);
  return b;
}

export function readHiddenText(buf) {
  const i = buf.indexOf('sTXT');
  if (i < 0) return '';
  const len = buf.readUInt32LE(i + 4);
  return buf.subarray(i + 8, i + 8 + len).toString('utf8');
}

const json = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
};
const bad = (res, status, message) => json(res, status, { error: { message, code: 'invalid_request_error' } });

export function createMockSarvam({ apiKey = 'test-key', rejectModels = [], failNext = null, log = [] } = {}) {
  const state = { failNext };
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    log.push({ method: req.method, url: req.url });

    if (req.headers['api-subscription-key'] !== apiKey) return json(res, 403, { error: { message: 'Invalid API key', code: 'forbidden' } });
    if (state.failNext && state.failNext.path === req.url && state.failNext.times > 0) {
      state.failNext.times -= 1;
      return json(res, state.failNext.status, { error: { message: 'injected failure' } });
    }

    if (req.method === 'POST' && req.url === '/speech-to-text') {
      let form;
      try {
        form = await new Request('http://x/', { method: 'POST', headers: { 'content-type': req.headers['content-type'] || '' }, body }).formData();
      } catch {
        return bad(res, 400, 'multipart form expected');
      }
      for (const key of form.keys()) if (!STT_FIELDS.has(key)) return bad(res, 422, `unexpected field: ${key}`);
      const file = form.get('file');
      if (!file || typeof file === 'string') return bad(res, 400, 'file is required');
      const audio = Buffer.from(await file.arrayBuffer());
      if (audio.subarray(0, 4).toString() !== 'RIFF') return bad(res, 400, 'unsupported audio');
      const model = form.get('model') || 'saaras:v4';
      if (!STT_MODELS.includes(model) || rejectModels.includes(model)) return bad(res, 400, `model must be one of ${STT_MODELS.join(', ')}`);
      const mode = form.get('mode');
      if (mode !== null && !STT_MODES.includes(mode)) return bad(res, 400, 'invalid mode');
      const lang = form.get('language_code');
      if (lang !== null && !STT_LANGS.includes(lang)) return bad(res, 400, 'invalid language_code');
      const kt = form.get('keyterms');
      if (kt !== null) {
        if (model !== 'saaras:v4') return bad(res, 400, 'keyterms is only supported with model=saaras:v4');
        let arr;
        try { arr = JSON.parse(kt); } catch { return bad(res, 400, 'keyterms must be a JSON array'); }
        if (!Array.isArray(arr) || arr.length > 50 || arr.some((t) => typeof t !== 'string' || !t || t.length > 64)) {
          return bad(res, 400, 'keyterms: up to 50 strings, each up to 64 characters');
        }
      }
      return json(res, 200, { request_id: 'mock-1', transcript: readHiddenText(audio), language_code: lang && lang !== 'unknown' ? lang : 'hi-IN' });
    }

    if (req.method === 'POST' && req.url === '/text-to-speech') {
      let b;
      try { b = JSON.parse(body.toString('utf8')); } catch { return bad(res, 400, 'invalid JSON'); }
      for (const key of Object.keys(b)) if (!TTS_KEYS.has(key)) return bad(res, 422, `unexpected field: ${key}`);
      if (typeof b.text !== 'string' || b.text.length < 1 || b.text.length > 2500) return bad(res, 400, 'text must be 1 to 2500 characters');
      if (!TTS_LANGS.includes(b.language_code)) return bad(res, 400, 'language_code is required and must be a supported code');
      const model = b.model || 'bulbul:v3';
      if (!TTS_MODELS.includes(model)) return bad(res, 400, 'invalid model');
      if (b.speaker !== undefined && model === 'bulbul:v3' && !V3_SPEAKERS.includes(b.speaker)) return bad(res, 400, `speaker not valid for bulbul:v3; valid: ${V3_SPEAKERS.join(', ')}`);
      if (b.pace !== undefined && !(b.pace >= 0.5 && b.pace <= 2)) return bad(res, 400, 'pace must be 0.5 to 2.0');
      if (b.speech_sample_rate !== undefined && !TTS_RATES.includes(b.speech_sample_rate)) return bad(res, 400, 'invalid speech_sample_rate');
      if (b.output_audio_codec !== undefined && !TTS_CODECS.includes(b.output_audio_codec)) return bad(res, 400, 'invalid output_audio_codec');
      const wav = wavWithText(b.text, b.speech_sample_rate || 22050);
      return json(res, 200, { request_id: 'mock-2', audios: [wav.toString('base64')] });
    }
    return json(res, 404, { error: { message: 'not found' } });
  });
  return { server, state, log };
}

export function listenMock(opts) {
  const m = createMockSarvam(opts);
  return new Promise((resolve) => {
    m.server.listen(0, '127.0.0.1', () => resolve({ ...m, url: `http://127.0.0.1:${m.server.address().port}`, close: () => new Promise((r) => m.server.close(r)) }));
  });
}
