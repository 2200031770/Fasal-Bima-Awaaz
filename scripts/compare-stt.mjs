/**
 * Which listener is more accurate for YOUR voice? Run both on the same recordings and score them.
 *
 * Real test (recommended, 15 minutes):
 *   1. On your phone, use any voice recorder app. Say 5 to 10 short answers a farmer would give, in Telugu,
 *      Hindi, English. Say each one in a normal room, and a few in a noisy place (fan, traffic, TV on).
 *   2. Copy the recordings into a folder, for example `recordings/`. Name them  <language>_<name>.<ext>
 *        te-IN_crop1.m4a      hi-IN_phone1.mp3      en-IN_damage1.wav
 *      and next to each one a text file with what you ACTUALLY said (same name, .txt):
 *        te-IN_crop1.txt      containing:  వరి
 *   3. Put both keys in .env (SARVAM_API_KEY and GROQ_API_KEY) and run:
 *        npm run compare:stt -- --dir recordings
 *
 * Without --dir it makes synthetic speech with Sarvam and tests that. That is clean, robot-voice audio:
 * useful to check the wiring, NOT a fair accuracy test. Real recordings are the only fair test.
 * `npm run compare:stt:mock` runs everything offline against the strict mocks (wiring only).
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, synthesize, transcribeDetailed } from '../server/sarvam.js';
import { transcribeGroq } from '../server/groq.js';

function loadDotEnv(file = '.env') {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (!m || line.trim().startsWith('#')) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const MIME = { '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'audio/mp4', '.ogg': 'audio/ogg', '.webm': 'audio/webm', '.flac': 'audio/flac', '.aac': 'audio/aac', '.opus': 'audio/ogg' };
const norm = (s) => String(s).toLowerCase().replace(/[\p{P}\p{S}]/gu, '').replace(/\s+/g, ' ').trim();
function similarity(a, b) {
  const x = [...norm(a)];
  const y = [...norm(b)];
  if (!x.length && !y.length) return 1;
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= x.length; i += 1) {
    for (let j = 1; j <= y.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  }
  return 1 - d[x.length][y.length] / Math.max(x.length, y.length);
}
const pad = (s, n) => String(s).padEnd(n).slice(0, n);
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

async function timed(fn) {
  const t0 = Date.now();
  try {
    return { text: await fn(), ms: Date.now() - t0 };
  } catch (e) {
    return { error: `ERROR ${e.status ?? ''} ${String(e.message).slice(0, 50)}`.trim(), ms: Date.now() - t0 };
  }
}

const SYNTH = {
  'te-IN': ['వరి', 'వడగళ్ల వాన', 'ఎస్బీఐ బ్యాంక్'],
  'hi-IN': ['धान', 'ओलावृष्टि', 'स्टेट बैंक ऑफ इंडिया'],
  'en-IN': ['paddy', 'hailstorm damaged my crop', 'State Bank of India'],
};

async function main() {
  const args = process.argv.slice(2);
  const useMock = args.includes('--mock');
  const dirIdx = args.indexOf('--dir');
  const dir = dirIdx >= 0 ? args[dirIdx + 1] : null;
  const mocks = [];
  if (useMock) {
    const { listenMock } = await import('./mock-sarvam.mjs');
    const { listenMockGroq } = await import('./mock-groq.mjs');
    const s = await listenMock();
    const g = await listenMockGroq();
    mocks.push(s, g);
    Object.assign(process.env, { SARVAM_API_KEY: 'test-key', SARVAM_BASE_URL: s.url, GROQ_API_KEY: 'groq-key', GROQ_BASE_URL: g.url });
    console.log('(mock mode: strict fakes of both APIs. Proves wiring only, not accuracy.)\n');
  } else loadDotEnv();

  const cfg = loadConfig(process.env);
  const haveSarvam = Boolean(cfg.apiKey);
  const haveGroq = Boolean(cfg.groqApiKey);
  if (!haveSarvam && !haveGroq) {
    console.error('Put SARVAM_API_KEY and/or GROQ_API_KEY in .env first.');
    process.exit(1);
  }
  if (!haveSarvam || !haveGroq) console.log(`Note: only ${haveSarvam ? 'Sarvam' : 'Groq'} has a key, so there is nothing to compare against.\n`);

  // Build the list of clips: { name, lang, audio, filename, mime, reference }
  const clips = [];
  if (dir) {
    for (const f of fs.readdirSync(dir).sort()) {
      const ext = path.extname(f).toLowerCase();
      const m = f.match(/^([a-z]{2}-IN)_/);
      if (!MIME[ext] || !m) continue;
      const refFile = path.join(dir, f.slice(0, -ext.length) + '.txt');
      if (!fs.existsSync(refFile)) {
        console.log(`skip ${f}: no matching ${path.basename(refFile)} with what you said`);
        continue;
      }
      clips.push({ name: f, lang: m[1], audio: fs.readFileSync(path.join(dir, f)), filename: f, mime: MIME[ext], reference: fs.readFileSync(refFile, 'utf8').trim() });
    }
    if (!clips.length) {
      console.error(`No usable clips in ${dir}. Name them te-IN_name.m4a with a te-IN_name.txt next to each.`);
      process.exit(1);
    }
  } else {
    if (!haveSarvam) {
      console.error('Without --dir this needs a Sarvam key to make test speech. Or pass --dir recordings.');
      process.exit(1);
    }
    for (const [lang, sentences] of Object.entries(SYNTH)) {
      for (const [i, text] of sentences.entries()) {
        clips.push({ name: `synthetic ${lang} #${i + 1}`, lang, audio: await synthesize({ text, lang, sampleRate: 16000 }, cfg), filename: 'speech.wav', mime: 'audio/wav', reference: text });
      }
    }
  }

  const scores = { sarvam: {}, groq: {} };
  const times = { sarvam: [], groq: [] };
  console.log(`${pad('clip', 22)} ${pad('said', 16)} ${pad('Sarvam', 24)} ${pad('Groq', 24)}`);
  console.log('-'.repeat(90));
  for (const c of clips) {
    const row = {};
    if (haveSarvam) row.sarvam = await timed(async () => (await transcribeDetailed({ audio: c.audio, lang: c.lang, filename: c.filename, mime: c.mime }, cfg)).transcript);
    if (haveGroq) row.groq = await timed(async () => (await transcribeGroq({ audio: c.audio, lang: c.lang, filename: c.filename, mime: c.mime }, cfg)).transcript);
    const cell = (k) => {
      const r = row[k];
      if (!r) return '-';
      if (r.error) return r.error;
      const sim = similarity(c.reference, r.text);
      (scores[k][c.lang] ||= []).push(sim);
      times[k].push(r.ms);
      return `${(sim * 100).toFixed(0)}% ${r.text.slice(0, 14)}`;
    };
    console.log(`${pad(c.name, 22)} ${pad(c.reference, 16)} ${pad(cell('sarvam'), 24)} ${pad(cell('groq'), 24)}`);
  }

  console.log('\nAverage match per language (higher is better):');
  const langs = [...new Set(clips.map((c) => c.lang))];
  let sarvamWins = 0;
  let groqWins = 0;
  for (const lang of langs) {
    const a = avg(scores.sarvam[lang] || []);
    const b = avg(scores.groq[lang] || []);
    const fmt = (x) => (Number.isNaN(x) ? 'n/a' : `${(x * 100).toFixed(0)}%`);
    const better = Number.isNaN(a) || Number.isNaN(b) ? '' : a > b + 0.02 ? '<- Sarvam better' : b > a + 0.02 ? '<- Groq better' : '<- about the same';
    if (better.includes('Sarvam')) sarvamWins += 1;
    if (better.includes('Groq')) groqWins += 1;
    console.log(`  ${lang}: Sarvam ${fmt(a)}   Groq ${fmt(b)}   ${better}`);
  }
  if (times.sarvam.length || times.groq.length) {
    console.log(`\nAverage time: Sarvam ${Number.isNaN(avg(times.sarvam)) ? 'n/a' : Math.round(avg(times.sarvam)) + ' ms'}   Groq ${Number.isNaN(avg(times.groq)) ? 'n/a' : Math.round(avg(times.groq)) + ' ms'}`);
  }
  if (haveSarvam && haveGroq) {
    console.log(`\nVerdict: Sarvam better in ${sarvamWins} language(s), Groq better in ${groqWins}.`);
    console.log('If Groq wins a language on real recordings, set STT_PROVIDER_ORDER=groq,sarvam to try it first.');
    if (!dir) console.log('Reminder: this run used synthetic speech. Do not quote these numbers as accuracy.');
  }
  for (const m of mocks) await m.close();
}

main().catch((e) => {
  console.error('compare failed:', e.message);
  process.exit(1);
});
