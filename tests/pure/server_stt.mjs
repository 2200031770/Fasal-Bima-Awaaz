import { createApp } from '../../server/app.js';
import { loadConfig } from '../../server/sarvam.js';

function wav(seconds, rate = 16000) {
  const n = seconds * rate * 2;
  const b = Buffer.alloc(44 + n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}

async function withServer(fetchImpl, env, fn) {
  const cfg = loadConfig({ SARVAM_API_KEY: 'sk_test', ...env });
  const server = createApp(cfg, { fetchImpl });
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { return await fn(base); } finally { server.close(); }
}
const post = (base, lang, body, hint = 'story') =>
  fetch(`${base}/api/stt?lang=${lang}&hint=${hint}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body });

test('default port is 3001 (matches the Vite proxy)', () => eq(loadConfig({}).port, 3001));

test('success: provider, model, language and fallback flag come back; Tamil gets Tamil keyterms', async () => {
  let sent = null;
  const f = async (url, init) => {
    sent = { url: String(url), form: init.body };
    return new Response(JSON.stringify({ transcript: 'நேற்று வெள்ளம்', language_code: 'ta-IN' }), { status: 200 });
  };
  await withServer(f, {}, async (base) => {
    const r = await post(base, 'ta-IN', wav(2));
    const j = await r.json();
    eq([j.transcript, j.provider, j.model, j.languageCode, j.fallbackUsed], ['நேற்று வெள்ளம்', 'sarvam', 'saaras:v4', 'ta-IN', false]);
    eq(sent.form.get('language_code'), 'ta-IN');
    const terms = JSON.parse(sent.form.get('keyterms'));
    if (!terms.length || terms.some((x) => /^[A-Za-z ]+$/.test(x))) throw new Error('keyterms not Tamil: ' + terms.slice(0, 3));
    if (!terms.includes('நெல்')) throw new Error('missing நெல்');
  });
});

test('all 10 language codes are accepted and passed to Sarvam unchanged', async () => {
  const seen = [];
  const f = async (url, init) => { seen.push(init.body.get('language_code')); return new Response(JSON.stringify({ transcript: 'x' }), { status: 200 }); };
  const codes = ['te-IN', 'hi-IN', 'en-IN', 'mr-IN', 'ta-IN', 'kn-IN', 'bn-IN', 'gu-IN', 'ml-IN', 'pa-IN'];
  await withServer(f, {}, async (base) => { for (const c of codes) eq((await post(base, c, wav(1))).status, 200, c); });
  eq(seen, codes);
});

test('audio over 30 s is refused with a clear error and never sent upstream', async () => {
  let called = false;
  await withServer(async () => { called = true; return new Response('{}'); }, {}, async (base) => {
    const r = await post(base, 'hi-IN', wav(31));
    eq(r.status, 413);
    eq((await r.json()).error, 'audio-too-long');
  });
  eq(called, false);
});

test('a rejected key is reported as key-rejected, not hidden behind a generic failure; no secret in the reply', async () => {
  await withServer(async () => new Response('bad key sk_test', { status: 403 }), {}, async (base) => {
    const r = await post(base, 'te-IN', wav(2));
    const text = await r.text();
    eq(r.status, 502);
    if (!text.includes('key-rejected')) throw new Error(text);
    if (text.includes('sk_test')) throw new Error('secret leaked');
  });
});

test('Sarvam down + Groq working: the answer says Groq was used as a fallback', async () => {
  const f = async (url) => String(url).includes('groq')
    ? new Response(JSON.stringify({ text: 'వరద వచ్చింది', segments: [] }), { status: 200 })
    : new Response('down', { status: 500 });
  await withServer(f, { GROQ_API_KEY: 'gsk_test', SARVAM_RETRY_DELAY_MS: '1' }, async (base) => {
    const j = await (await post(base, 'te-IN', wav(2))).json();
    eq([j.provider, j.fallbackUsed, j.failures[0].provider, j.failures[0].reason], ['groq', true, 'sarvam', 'provider-outage']);
  });
});
