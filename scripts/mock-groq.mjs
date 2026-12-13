/**
 * A strict stand-in for Groq's OpenAI-compatible speech endpoint, built from console.groq.com/docs/speech-to-text.
 * It rejects unknown fields, unknown models, bad response formats and a missing or wrong Bearer key (401),
 * the way the documented API does. Like mock-sarvam it cannot recognise speech: it reads back the text that
 * mock-sarvam hides inside the WAV it creates (so a speak-then-listen loop works offline).
 */
import http from 'node:http';
import { readHiddenText } from './mock-sarvam.mjs';

const MODELS = ['whisper-large-v3', 'whisper-large-v3-turbo'];
const FORMATS = ['json', 'verbose_json', 'text'];
const LANGS = ['te', 'hi', 'en', 'mr', 'ta', 'kn', 'bn', 'gu', 'ml', 'pa', 'ur', 'ne', 'or', 'as'];
const FIELDS = new Set(['file', 'url', 'model', 'language', 'prompt', 'response_format', 'temperature', 'timestamp_granularities[]']);

const json = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
};
const bad = (res, status, message) => json(res, status, { error: { message, type: 'invalid_request_error' } });

export function createMockGroq({ apiKey = 'groq-key', failNext = null, hallucinate = false, wrongText = null, log = [] } = {}) {
  const state = { failNext };
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    log.push({ method: req.method, url: req.url, headers: req.headers });

    if (req.headers.authorization !== `Bearer ${apiKey}`) return bad(res, 401, 'Invalid API Key');
    if (state.failNext && state.failNext.path === req.url && state.failNext.times > 0) {
      state.failNext.times -= 1;
      return bad(res, state.failNext.status, 'injected failure');
    }

    if (req.method === 'GET' && req.url === '/models') {
      return json(res, 200, { object: 'list', data: MODELS.map((id) => ({ id, object: 'model' })) });
    }

    if (req.method === 'POST' && req.url === '/audio/transcriptions') {
      let form;
      try {
        form = await new Request('http://x/', { method: 'POST', headers: { 'content-type': req.headers['content-type'] || '' }, body }).formData();
      } catch {
        return bad(res, 400, 'multipart form expected');
      }
      for (const key of form.keys()) if (!FIELDS.has(key)) return bad(res, 400, `unknown parameter: ${key}`);
      const file = form.get('file');
      if (!file || typeof file === 'string') return bad(res, 400, 'file or url is required');
      const model = form.get('model');
      if (!MODELS.includes(model)) return bad(res, 400, `model must be one of ${MODELS.join(', ')}`);
      const language = form.get('language');
      if (language !== null && !LANGS.includes(language)) return bad(res, 400, 'language must be an ISO-639-1 code');
      const format = form.get('response_format') || 'json';
      if (!FORMATS.includes(format)) return bad(res, 400, 'invalid response_format');
      const temp = form.get('temperature');
      if (temp !== null && !(Number(temp) >= 0 && Number(temp) <= 1)) return bad(res, 400, 'temperature must be between 0 and 1');

      const audio = Buffer.from(await file.arrayBuffer());
      if (audio.subarray(0, 4).toString() !== 'RIFF') return bad(res, 400, 'could not process file');
      const text = wrongText ?? readHiddenText(audio);
      if (format === 'text') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end(text);
      }
      if (format === 'json') return json(res, 200, { text });
      const segments = hallucinate
        ? [{ id: 0, text: ' Thank you for watching', no_speech_prob: 0.93, avg_logprob: -1.4, compression_ratio: 1.1 }]
        : [{ id: 0, text, no_speech_prob: 0.02, avg_logprob: -0.2, compression_ratio: 1.2 }];
      return json(res, 200, { task: 'transcribe', language, duration: 1.2, text: segments.map((s) => s.text).join(''), segments });
    }
    return bad(res, 404, 'not found');
  });
  return { server, state, log };
}

export function listenMockGroq(opts) {
  const m = createMockGroq(opts);
  return new Promise((resolve) => {
    m.server.listen(0, '127.0.0.1', () => resolve({ ...m, url: `http://127.0.0.1:${m.server.address().port}`, close: () => new Promise((r) => m.server.close(r)) }));
  });
}
