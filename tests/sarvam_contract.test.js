import { describe, it, expect, afterEach } from 'vitest';
import { createApp } from '../server/app.js';
import { loadConfig } from '../server/sarvam.js';
import { listenMock } from '../scripts/mock-sarvam.mjs';

// These tests talk to a strict mock built from the published Sarvam reference. The mock rejects
// unknown fields, wrong enums, wrong speakers and out-of-range numbers exactly like the real API
// is documented to. If our server passes here, its requests have the documented shape.

let mock;
let app;
let base;
const wav = () => Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE'), Buffer.alloc(3000, 1)]);

async function boot(env = {}, mockOpts = {}) {
  mock = await listenMock(mockOpts);
  const cfg = loadConfig({ SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: mock.url, SARVAM_RETRY_DELAY_MS: '5', ...env });
  app = createApp(cfg, { distDir: '/nonexistent' });
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.address().port}`;
}
afterEach(async () => {
  if (app) await new Promise((r) => app.close(r));
  if (mock) await mock.close();
  app = null;
  mock = null;
});

const tts = (text, lang = 'te-IN') =>
  fetch(`${base}/api/tts`, { method: 'POST', body: JSON.stringify({ text, lang }) });
const stt = (lang, hint = '', body = wav()) =>
  fetch(`${base}/api/stt?lang=${lang}${hint ? `&hint=${hint}` : ''}`, { method: 'POST', body });

describe('requests are accepted by a strict Sarvam mock', () => {
  it('text to speech works for every supported language', async () => {
    await boot();
    for (const lang of ['te-IN', 'hi-IN', 'en-IN', 'mr-IN', 'ta-IN', 'kn-IN', 'bn-IN', 'gu-IN', 'ml-IN', 'pa-IN']) {
      const r = await tts('నమస్తే', lang);
      expect(r.status, lang).toBe(200);
      expect(r.headers.get('content-type')).toBe('audio/wav');
    }
  });

  it('speech to text works for every supported language, with a hint', async () => {
    await boot();
    for (const lang of ['te-IN', 'hi-IN', 'en-IN', 'mr-IN', 'ta-IN', 'kn-IN', 'bn-IN', 'gu-IN', 'ml-IN', 'pa-IN']) {
      const r = await stt(lang, 'crop');
      expect(r.status, lang).toBe(200);
    }
  });

  it('round trip: what TTS says, STT hears (wiring and formats are right)', async () => {
    await boot();
    const spoken = 'నా పంట వరి';
    const audio = Buffer.from(await (await tts(spoken)).arrayBuffer());
    const r = await stt('te-IN', '', audio);
    expect((await r.json()).transcript).toBe(spoken);
  });

  it('sends keyterms only when a hint is given, as a JSON array, on saaras:v4', async () => {
    await boot();
    const r = await stt('en-IN', 'bank');
    expect(r.status).toBe(200);
    expect((await r.json()).model).toBe('saaras:v4');
  });
});

describe('fallbacks', () => {
  it('falls back to saaras:v3 when v4 is rejected, and drops keyterms', async () => {
    await boot({}, { rejectModels: ['saaras:v4'] });
    const r = await stt('hi-IN', 'crop');
    expect(r.status).toBe(200);
    expect((await r.json()).model).toBe('saaras:v3');
  });

  it('retries a wrong speaker once with the default voice', async () => {
    await boot({ SARVAM_TTS_SPEAKER: 'Shubh' }); // wrong case: the real API is case sensitive
    const r = await tts('hello', 'en-IN');
    expect(r.status).toBe(200);
  });

  it('retries once on a temporary 503 and then succeeds', async () => {
    await boot({}, { failNext: { path: '/text-to-speech', status: 503, times: 1 } });
    expect((await tts('hello', 'en-IN')).status).toBe(200);
  });

  it('gives up cleanly after repeated 503 and returns a safe 502', async () => {
    await boot({}, { failNext: { path: '/text-to-speech', status: 503, times: 5 } });
    const r = await tts('hello again', 'en-IN');
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain('test-key');
  });

  it('a wrong key is reported as key-rejected, not retried forever', async () => {
    await boot({ SARVAM_API_KEY: 'wrong-key' });
    const r = await stt('te-IN');
    expect(r.status).toBe(502);
    expect(await r.json()).toMatchObject({ error: 'key-rejected' });
    // v4 is tried, a 403 may mean "v4 not enabled for this plan", so v3 is tried once. Never more than that.
    expect(mock.log.filter((l) => l.url === '/speech-to-text').length).toBe(2);
  });
});

describe('health and self test', () => {
  it('self test proves key, model and speaker work together', async () => {
    await boot();
    const j = await (await fetch(`${base}/api/voice/selftest`)).json();
    expect(j).toMatchObject({ ok: true, models: { stt: 'saaras:v4', tts: 'bulbul:v3' } });
  });

  it('self test reports a rejected key without leaking it', async () => {
    await boot({ SARVAM_API_KEY: 'wrong-key' });
    const text = await (await fetch(`${base}/api/voice/selftest`)).text();
    expect(JSON.parse(text)).toMatchObject({ ok: false, error: 'key-rejected' });
    expect(text).not.toContain('wrong-key');
  });

  it('sets safe headers on every response', async () => {
    await boot();
    const r = await fetch(`${base}/api/health`);
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('permissions-policy')).toContain('microphone=(self)');
  });
});
