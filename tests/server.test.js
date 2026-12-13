import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';
import { loadConfig } from '../server/sarvam.js';

let server;
let base;
let calls;
let upstream; // (url, init) => Response
let dist;

const wavBytes = Buffer.from('RIFFxxxxWAVE-fake-audio');
const b64 = wavBytes.toString('base64');

async function start(env = {}, opts = {}) {
  const cfg = loadConfig({ SARVAM_API_KEY: 'test-key', ...env });
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return upstream(url, init);
  };
  server = createApp(cfg, { fetchImpl, distDir: dist, ...opts });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
}

beforeEach(() => {
  calls = [];
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-'));
  fs.writeFileSync(path.join(dist, 'index.html'), '<title>Fasal Bima Awaaz</title>');
  upstream = (url) =>
    url.endsWith('/speech-to-text')
      ? new Response(JSON.stringify({ transcript: ' 9840950950 ' }), { status: 200 })
      : new Response(JSON.stringify({ audios: [b64] }), { status: 200 });
});
afterEach(async () => {
  await new Promise((r) => server.close(r));
});

const audio = () => Buffer.alloc(4000, 1);

describe('voice status', () => {
  it('is off without a key', async () => {
    await start({ SARVAM_API_KEY: '' });
    const j = await (await fetch(`${base}/api/voice/status`)).json();
    expect(j).toMatchObject({ stt: false, tts: false });
    const r = await fetch(`${base}/api/stt?lang=te-IN`, { method: 'POST', body: audio() });
    expect(r.status).toBe(503);
  });
  it('is on with a key and never leaks it', async () => {
    await start();
    const text = await (await fetch(`${base}/api/voice/status`)).text();
    expect(JSON.parse(text)).toMatchObject({ stt: true, tts: true });
    expect(text).not.toContain('test-key');
  });
  it('can be switched off', async () => {
    await start({ DISABLE_CLOUD_VOICE: '1' });
    expect((await (await fetch(`${base}/api/voice/status`)).json()).stt).toBe(false);
  });
});

describe('speech to text', () => {
  it('forwards audio with the key and returns a trimmed transcript', async () => {
    await start();
    const r = await fetch(`${base}/api/stt?lang=te-IN`, { method: 'POST', body: audio() });
    expect(await r.json()).toMatchObject({ transcript: '9840950950', model: 'saaras:v4', provider: 'sarvam', fellBack: false });
    const c = calls[0];
    expect(c.url).toBe('https://api.sarvam.ai/speech-to-text');
    expect(c.init.headers['api-subscription-key']).toBe('test-key');
    expect(c.init.body.get('language_code')).toBe('te-IN');
    expect(c.init.body.get('model')).toBe('saaras:v4');
    expect(c.init.body.get('mode')).toBe('transcribe');
    expect(c.init.body.get('file')).toBeInstanceOf(Blob);
  });
  it('rejects unknown languages, tiny and huge bodies', async () => {
    await start();
    expect((await fetch(`${base}/api/stt?lang=xx-YY`, { method: 'POST', body: audio() })).status).toBe(400);
    expect((await fetch(`${base}/api/stt?lang=hi-IN`, { method: 'POST', body: Buffer.alloc(10) })).status).toBe(400);
    const big = await fetch(`${base}/api/stt?lang=hi-IN`, { method: 'POST', body: Buffer.alloc(3 * 1024 * 1024) }).catch(() => ({ status: 413 }));
    expect(big.status).toBe(413);
    expect(calls.length).toBe(0);
  });
  it('maps a rejected key to a safe 502', async () => {
    upstream = () => new Response('{"message":"bad key test-key"}', { status: 403 });
    await start();
    const r = await fetch(`${base}/api/stt?lang=en-IN`, { method: 'POST', body: audio() });
    const text = await r.text();
    expect(r.status).toBe(502);
    expect(text).toContain('key-rejected');
    expect(text).not.toContain('test-key');
  });
  it('reports a network failure as 502', async () => {
    upstream = () => {
      throw new Error('socket hang up');
    };
    await start();
    expect((await fetch(`${base}/api/stt?lang=en-IN`, { method: 'POST', body: audio() })).status).toBe(502);
  });
});

describe('text to speech', () => {
  it('returns wav bytes and caches repeated text', async () => {
    await start();
    const send = () =>
      fetch(`${base}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Which crop?', lang: 'en-IN' }),
      });
    const a = await send();
    expect(a.headers.get('content-type')).toBe('audio/wav');
    expect(a.headers.get('x-cache')).toBe('MISS');
    expect(Buffer.from(await a.arrayBuffer()).equals(wavBytes)).toBe(true);
    const b = await send();
    expect(b.headers.get('x-cache')).toBe('HIT');
    expect(calls.length).toBe(1);
    const sent = JSON.parse(calls[0].init.body);
    expect(sent).toMatchObject({ language_code: 'en-IN', model: 'bulbul:v3', speaker: 'shubh' });
  });
  it('validates text and language', async () => {
    await start();
    const post = (body) => fetch(`${base}/api/tts`, { method: 'POST', body: JSON.stringify(body) });
    expect((await post({ text: '', lang: 'en-IN' })).status).toBe(400);
    expect((await post({ text: 'x'.repeat(601), lang: 'en-IN' })).status).toBe(400);
    expect((await post({ text: 'hi', lang: 'fr-FR' })).status).toBe(400);
  });
});

describe('protection and static files', () => {
  it('rate limits per client', async () => {
    await start({ RATE_LIMIT_PER_MIN: '3' });
    const codes = [];
    for (let i = 0; i < 5; i += 1) {
      codes.push((await fetch(`${base}/api/tts`, { method: 'POST', body: JSON.stringify({ text: 'a', lang: 'en-IN' }) })).status);
    }
    expect(codes.filter((c) => c === 429).length).toBe(2);
  });
  it('serves the app and falls back to index.html, but blocks path escapes', async () => {
    await start();
    expect(await (await fetch(`${base}/`)).text()).toContain('Fasal Bima Awaaz');
    expect(await (await fetch(`${base}/some/route`)).text()).toContain('Fasal Bima Awaaz');
    const esc = await fetch(`${base}/..%2f..%2fetc%2fpasswd`);
    expect(await esc.text()).not.toContain('root:');
  });
});
