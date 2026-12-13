// Generate the recorded voice pack with Sarvam (needs SARVAM_API_KEY). Run it ONCE, commit the files.
//   SARVAM_API_KEY=xxxx node scripts/gen-audio-sarvam.mjs                 (all 10 languages)
//   SARVAM_API_KEY=xxxx node scripts/gen-audio-sarvam.mjs te-IN,ta-IN     (choose languages)
import fs from 'node:fs';
import path from 'node:path';
import { collect } from './phrases.mjs';
import { loadConfig } from '../server/sarvam.js';

const cfg = loadConfig(process.env);
if (!cfg.apiKey) {
  console.error('Set SARVAM_API_KEY first.');
  process.exit(1);
}
const wanted = (process.argv[2] || 'te-IN,hi-IN,en-IN,mr-IN,ta-IN,kn-IN,bn-IN,gu-IN,ml-IN,pa-IN').split(',');
const root = path.resolve('public/audio');
fs.mkdirSync(root, { recursive: true });
const manifestFile = path.join(root, 'manifest.json');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};

function packHash(text) {
  let h = 0x811c9dc5;
  for (const b of Buffer.from(String(text).trim(), 'utf8')) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

async function ttsRequest(text, lang, codec, rate) {
  const body = {
    text, language_code: lang, model: cfg.ttsModel, speaker: cfg.ttsSpeaker, pace: cfg.ttsPace,
    speech_sample_rate: rate, output_audio_codec: codec,
  };
  const res = await fetch(`${cfg.baseUrl}/text-to-speech`, {
    method: 'POST',
    headers: { 'api-subscription-key': cfg.apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    const err = new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return Buffer.from((data.audios || []).join(''), 'base64');
}

// MP3 keeps the pack small (about 15 KB per sentence). If the API refuses mp3 we fall back to a
// 16 kHz WAV (bigger, but it plays everywhere). Retries once on 429 / 5xx.
async function tts(text, lang) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return { buf: await ttsRequest(text, lang, 'mp3', 24000), ext: 'mp3' };
    } catch (e) {
      if (e.status === 400) return { buf: await ttsRequest(text, lang, 'wav', 16000), ext: 'wav' };
      if (e.status === 429 || e.status >= 500 || !e.status) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  throw new Error('gave up after 3 tries');
}

const all = collect();
let made = 0;
let failed = 0;
for (const lang of wanted) {
  if (!all[lang]) { console.error('Unknown language', lang); continue; }
  fs.mkdirSync(path.join(root, lang), { recursive: true });
  manifest[lang] ||= {};
  for (const text of all[lang].phrases) {
    const h = packHash(text);
    if (manifest[lang][h] && fs.existsSync(path.join(root, lang, manifest[lang][h]))) continue;
    try {
      const { buf, ext } = await tts(text, lang);
      if (buf.length < 500) throw new Error('audio too small');
      const file = `${h}.${ext}`;
      fs.writeFileSync(path.join(root, lang, file), buf);
      manifest[lang][h] = file;
      made += 1;
      console.log('ok  ', lang, text.slice(0, 40));
    } catch (e) {
      failed += 1;
      console.error('FAIL', lang, text.slice(0, 40), e.message);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
}
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1));
console.log(`done: ${made} made, ${failed} failed. Now commit public/audio/.`);
