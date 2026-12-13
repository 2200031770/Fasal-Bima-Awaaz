import { describe, it, expect, afterEach } from 'vitest';
import { createApp } from '../server/app.js';
import { loadConfig } from '../server/sarvam.js';
import { cleanGroqResult } from '../server/groq.js';
import { listenMock } from '../scripts/mock-sarvam.mjs';
import { listenMockGroq } from '../scripts/mock-groq.mjs';

// Both vendors are replaced by strict mocks built from their published references.
// Speech is faked: the mocks read back text that was hidden inside the audio by the Sarvam mock's TTS.

let sarvam, groq, app, base;
const quiet = (fn) => fn;

async function boot({ env = {}, sarvamOpts, groqOpts, useSarvam = true, useGroq = true } = {}) {
  if (useSarvam) sarvam = await listenMock(sarvamOpts);
  if (useGroq) groq = await listenMockGroq(groqOpts);
  const cfg = loadConfig({
    ...(useSarvam ? { SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: sarvam.url } : {}),
    ...(useGroq ? { GROQ_API_KEY: 'groq-key', GROQ_BASE_URL: groq.url } : {}),
    SARVAM_RETRY_DELAY_MS: '5',
    ...env,
  });
  app = createApp(cfg, { distDir: '/nonexistent' });
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.address().port}`;
}
afterEach(async () => {
  if (app) await new Promise((r) => app.close(r));
  if (sarvam) await sarvam.close();
  if (groq) await groq.close();
  app = sarvam = groq = null;
});

// Real speech cannot be made here, so use the Sarvam mock's TTS to create a WAV that carries the text.
async function spoken(text, lang = 'te-IN') {
  const m = await listenMock();
  const cfg = loadConfig({ SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: m.url });
  const { synthesize } = await import('../server/sarvam.js');
  const wav = await synthesize({ text, lang, sampleRate: 16000 }, cfg);
  await m.close();
  return wav;
}
const stt = async (lang, text = 'వరి', hint = '') =>
  fetch(`${base}/api/stt?lang=${lang}${hint ? `&hint=${hint}` : ''}`, { method: 'POST', body: await spoken(text, lang) });

describe('Sarvam first, Groq as backup', () => {
  it('uses Sarvam when it works and never touches Groq', async () => {
    await boot();
    const j = await (await stt('te-IN')).json();
    expect(j).toMatchObject({ transcript: 'వరి', provider: 'sarvam', fellBack: false });
    expect(groq.log.filter((l) => l.url === '/audio/transcriptions')).toHaveLength(0);
  });

  it('falls back to Groq when the Sarvam key is rejected', async () => {
    await boot({ env: { SARVAM_API_KEY: 'wrong-key' } });
    const r = await stt('hi-IN', 'धान');
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ transcript: 'धान', provider: 'groq', fellBack: true, model: 'whisper-large-v3' });
  });

  it('falls back to Groq when Sarvam keeps failing with 503', async () => {
    await boot({ sarvamOpts: { failNext: { path: '/speech-to-text', status: 503, times: 10 } } });
    const j = await (await stt('te-IN')).json();
    expect(j).toMatchObject({ provider: 'groq', fellBack: true });
  });

  it('sends Groq a request in its documented shape (Bearer key, ISO-639-1 language, whisper-large-v3)', async () => {
    await boot({ env: { SARVAM_API_KEY: 'wrong-key' } });
    const langs = { 'te-IN': 'te', 'hi-IN': 'hi', 'en-IN': 'en', 'mr-IN': 'mr', 'ta-IN': 'ta', 'kn-IN': 'kn', 'bn-IN': 'bn', 'gu-IN': 'gu', 'ml-IN': 'ml', 'pa-IN': 'pa' };
    for (const code of Object.keys(langs)) {
      const r = await stt(code, 'x');
      expect(r.status, code).toBe(200); // the strict mock would answer 400 for any wrong field or language
    }
    const call = groq.log.find((l) => l.url === '/audio/transcriptions');
    expect(call.headers.authorization).toBe('Bearer groq-key');
  });

  it('returns a safe error when BOTH providers fail, without leaking either key', async () => {
    await boot({ env: { SARVAM_API_KEY: 'wrong-key', GROQ_API_KEY: 'wrong-too' } });
    const r = await stt('te-IN');
    const text = await r.text();
    expect(r.status).toBe(502);
    expect(text).toContain('key-rejected');
    for (const secret of ['wrong-key', 'wrong-too', 'test-key', 'groq-key']) expect(text).not.toContain(secret);
  });

  it('can be told to try Groq first', async () => {
    await boot({ env: { STT_PROVIDER_ORDER: 'groq,sarvam' } });
    expect(await (await stt('te-IN')).json()).toMatchObject({ provider: 'groq', fellBack: false });
  });

  it('counts how often each provider answered', async () => {
    await boot({ env: { SARVAM_API_KEY: 'wrong-key' } });
    await stt('te-IN');
    const s = await (await fetch(`${base}/api/voice/stats`)).json();
    expect(s).toMatchObject({ sttOk: 1, fallbacks: 1, byProvider: { sarvam: 0, groq: 1 } });
  });
});

describe('Groq only (no Sarvam key)', () => {
  it('listens through Groq and says plainly that speaking is not available', async () => {
    await boot({ useSarvam: false });
    const status = await (await fetch(`${base}/api/voice/status`)).json();
    expect(status).toMatchObject({ stt: true, tts: false, sttProviders: ['groq'] });
    expect(status.models).toMatchObject({ stt: 'whisper-large-v3', tts: null });
    expect(await (await stt('te-IN')).json()).toMatchObject({ provider: 'groq' });
    const tts = await fetch(`${base}/api/tts`, { method: 'POST', body: JSON.stringify({ text: 'hi', lang: 'en-IN' }) });
    expect(tts.status).toBe(503);
  });

  it('self test checks the Groq key for free and does not leak it', async () => {
    await boot({ useSarvam: false });
    const text = await (await fetch(`${base}/api/voice/selftest`)).text();
    expect(JSON.parse(text)).toMatchObject({ ok: true, providers: { groq: { ok: true, modelListed: true } } });
    expect(text).not.toContain('groq-key');
  });

  it('self test reports a wrong Groq key', async () => {
    await boot({ useSarvam: false, env: { GROQ_API_KEY: 'nope' } });
    expect(await (await fetch(`${base}/api/voice/selftest`)).json()).toMatchObject({ ok: false, error: 'key-rejected' });
  });
});

describe('both providers on', () => {
  it('reports both in status and in the self test', async () => {
    await boot();
    expect(await (await fetch(`${base}/api/voice/status`)).json()).toMatchObject({ stt: true, tts: true, sttProviders: ['sarvam', 'groq'], models: { stt: 'saaras:v4', backup: 'whisper-large-v3', tts: 'bulbul:v3' } });
    expect(await (await fetch(`${base}/api/voice/selftest`)).json()).toMatchObject({ ok: true, providers: { sarvam: { ok: true }, groq: { ok: true } } });
  });
});

describe('Whisper inventing text on silence', () => {
  it('drops segments Whisper itself marks as not speech', async () => {
    await boot({ useSarvam: false, groqOpts: { hallucinate: true } });
    expect(await (await stt('hi-IN', 'x')).json()).toMatchObject({ transcript: '', provider: 'groq' });
  });

  it('removes well-known invented phrases and keeps real answers', () => {
    expect(cleanGroqResult({ text: 'Thank you for watching!' })).toBe('');
    expect(cleanGroqResult({ text: ' paddy ' })).toBe('paddy');
    expect(cleanGroqResult({ text: 'వరి', segments: [{ text: 'వరి', no_speech_prob: 0.9, avg_logprob: -0.2, compression_ratio: 1 }] })).toBe('వరి'); // not speech needs BOTH signals
    expect(cleanGroqResult({ segments: [{ text: 'aaaa aaaa aaaa', no_speech_prob: 0.1, avg_logprob: -0.3, compression_ratio: 3.9 }] })).toBe('');
  });
});
