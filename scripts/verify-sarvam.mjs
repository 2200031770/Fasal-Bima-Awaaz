/**
 * One-command proof that the voice calls really work with YOUR Sarvam key.
 *
 *   SARVAM_API_KEY=xxxx npm run verify:sarvam              # real API, te/hi/en
 *   SARVAM_API_KEY=xxxx node scripts/verify-sarvam.mjs te-IN,ta-IN
 *   npm run verify:sarvam:mock                              # offline, against the strict mock
 *
 * It needs no microphone. For each language it:
 *   1. asks Sarvam to SPEAK a farmer sentence (text to speech),
 *   2. checks the audio is a real WAV with a sensible length,
 *   3. feeds that same audio back to Sarvam to LISTEN (speech to text),
 *   4. scores how close the transcript is to the original sentence,
 *   5. repeats with a 10-digit phone number and checks every digit.
 * Then it prints a table you can paste into the pitch. Exit code 1 means something failed.
 *
 * Honest limit: this uses clean synthetic speech. Real farmers in a noisy field will score lower.
 */
import fs from 'node:fs';
import { loadConfig, synthesize, transcribeDetailed } from '../server/sarvam.js';
import { checkGroqKey, transcribeGroq } from '../server/groq.js';
import { keytermsFor } from '../server/keyterms.js';

function loadDotEnv(file = '.env') {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (!m || line.trim().startsWith('#')) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const args = process.argv.slice(2);
const useMock = args.includes('--mock');
const langArg = args.find((a) => /^[a-z]{2}-IN(,|$)/.test(a));
const ALL = 'te-IN,hi-IN,en-IN,mr-IN,ta-IN,kn-IN,bn-IN,gu-IN,ml-IN,pa-IN';
const langs = (langArg || (args.includes('--all') ? ALL : 'te-IN,hi-IN,en-IN')).split(',');

const SENTENCES = {
  'te-IN': 'నా వరి పంట వడగళ్ల వానతో దెబ్బతింది',
  'hi-IN': 'मेरी धान की फसल ओलावृष्टि से खराब हो गई',
  'en-IN': 'My paddy crop was damaged by the hailstorm',
  'ta-IN': 'என் நெல் பயிர் ஆலங்கட்டி மழையால் சேதமடைந்தது',
  'kn-IN': 'ನನ್ನ ಭತ್ತದ ಬೆಳೆ ಆಲಿಕಲ್ಲು ಮಳೆಯಿಂದ ಹಾನಿಯಾಗಿದೆ',
  'mr-IN': 'माझे भाताचे पीक गारपिटीमुळे खराब झाले',
  'bn-IN': 'আমার ধান ফসল শিলাবৃষ্টিতে নষ্ট হয়েছে',
  'gu-IN': 'મારો ડાંગરનો પાક કરાથી બગડી ગયો',
  'ml-IN': 'എന്റെ നെൽകൃഷി ആലിപ്പഴ വർഷത്തിൽ നശിച്ചു',
  'pa-IN': 'ਮੇਰੀ ਝੋਨੇ ਦੀ ਫ਼ਸਲ ਗੜੇਮਾਰੀ ਨਾਲ ਖ਼ਰਾਬ ਹੋ ਗਈ',
};
const PHONE = '9840950950';

const norm = (s) => String(s).toLowerCase().replace(/[\p{P}\p{S}]/gu, '').replace(/\s+/g, ' ').trim();
function similarity(a, b) {
  const x = [...norm(a)];
  const y = [...norm(b)];
  if (!x.length && !y.length) return 1;
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= x.length; i += 1) {
    for (let j = 1; j <= y.length; j += 1) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
  }
  return 1 - d[x.length][y.length] / Math.max(x.length, y.length);
}

function wavInfo(buf) {
  if (buf.length < 44 || buf.subarray(0, 4).toString() !== 'RIFF' || buf.subarray(8, 12).toString() !== 'WAVE') return null;
  const rate = buf.readUInt32LE(24);
  const bytesPerSec = buf.readUInt32LE(28);
  const dataAt = buf.indexOf('data');
  const dataLen = dataAt > 0 ? buf.readUInt32LE(dataAt + 4) : 0;
  return { rate, seconds: bytesPerSec ? Math.min(dataLen, buf.length) / bytesPerSec : 0 };
}

const rows = [];
let hardFail = 0;
const pad = (s, n) => String(s).padEnd(n).slice(0, n);

async function timed(fn) {
  const t0 = Date.now();
  try {
    return { value: await fn(), ms: Date.now() - t0 };
  } catch (error) {
    return { error, ms: Date.now() - t0 };
  }
}

async function main() {
  let mock = null;
  let groqMock = null;
  if (useMock) {
    const { listenMock } = await import('./mock-sarvam.mjs');
    const { listenMockGroq } = await import('./mock-groq.mjs');
    mock = await listenMock();
    groqMock = await listenMockGroq();
    process.env.SARVAM_API_KEY = 'test-key';
    process.env.SARVAM_BASE_URL = mock.url;
    process.env.GROQ_API_KEY = 'groq-key';
    process.env.GROQ_BASE_URL = groqMock.url;
    console.log(`(mock mode: strict fake Sarvam on ${mock.url}. This proves wiring, not accuracy.)\n`);
  } else {
    loadDotEnv();
  }
  const cfg = loadConfig(process.env);
  if (!cfg.apiKey) {
    console.error('No SARVAM_API_KEY. Put it in .env or run:  SARVAM_API_KEY=xxxx npm run verify:sarvam');
    process.exit(1);
  }
  const haveGroq = Boolean(cfg.groqApiKey);
  if (haveGroq) {
    const g = await timed(() => checkGroqKey(cfg));
    rows.push({ lang: '-', step: 'groq key', ok: !g.error, note: g.error ? g.error.message.slice(0, 70) : `valid, ${g.value.count} models, ${cfg.groqModel} ${g.value.modelListed ? 'listed' : 'NOT listed'}`, ms: g.ms });
    if (g.error) hardFail += 1;
  } else {
    console.log('(No GROQ_API_KEY: the Groq backup is not being checked.)');
  }
  console.log(`STT model ${cfg.sttModel} (fallback ${cfg.sttFallbackModel}), TTS ${cfg.ttsModel} / speaker ${cfg.ttsSpeaker}`);
  console.log(`Base URL ${cfg.baseUrl}\n`);

  let audioSeconds = 0;
  let ttsChars = 0;

  for (const lang of langs) {
    const sentence = SENTENCES[lang];
    if (!sentence) {
      console.log(`skip ${lang}: no test sentence`);
      continue;
    }
    // ---- speak the sentence
    const spoken = await timed(() => synthesize({ text: sentence, lang, sampleRate: 16000 }, cfg));
    if (spoken.error) {
      hardFail += 1;
      rows.push({ lang, step: 'speak', ok: false, note: spoken.error.message.slice(0, 70), ms: spoken.ms });
      continue;
    }
    ttsChars += sentence.length;
    const info = wavInfo(spoken.value);
    const okAudio = Boolean(info) && (useMock || info.seconds >= 0.8);
    if (!okAudio) hardFail += 1;
    audioSeconds += info ? info.seconds : 0;
    rows.push({ lang, step: 'speak', ok: okAudio, note: info ? `${info.seconds.toFixed(1)} s @ ${info.rate} Hz` : 'not a WAV', ms: spoken.ms });
    if (!okAudio) continue;

    // ---- listen to it again
    const heard = await timed(() => transcribeDetailed({ audio: spoken.value, lang, keyterms: keytermsFor('crop', lang) }, cfg));
    if (heard.error) {
      hardFail += 1;
      rows.push({ lang, step: 'listen', ok: false, note: heard.error.message.slice(0, 70), ms: heard.ms });
      continue;
    }
    const sim = similarity(sentence, heard.value.transcript);
    const ok = sim >= 0.6;
    if (!ok) hardFail += 1;
    rows.push({ lang, step: 'listen', ok, note: `match ${(sim * 100).toFixed(0)}% via ${heard.value.model}: ${heard.value.transcript.slice(0, 40)}`, ms: heard.ms });

    // ---- the same audio through the Groq backup
    if (haveGroq) {
      const gh = await timed(() => transcribeGroq({ audio: spoken.value, lang }, cfg));
      if (gh.error) {
        hardFail += 1;
        rows.push({ lang, step: 'groq', ok: false, note: gh.error.message.slice(0, 70), ms: gh.ms });
      } else {
        const gsim = similarity(sentence, gh.value.transcript);
        // Whisper is a general model; a low match is a warning (it is only the backup), not a failure.
        rows.push({ lang, step: 'groq', ok: gsim >= 0.6, warn: gsim < 0.6, note: `match ${(gsim * 100).toFixed(0)}% via ${gh.value.model}: ${gh.value.transcript.slice(0, 40)}`, ms: gh.ms });
      }
    }

    // ---- a phone number
    const num = await timed(async () => {
      const wav = await synthesize({ text: PHONE.split('').join(' '), lang, sampleRate: 16000 }, cfg);
      audioSeconds += wavInfo(wav)?.seconds || 0;
      ttsChars += PHONE.length * 2;
      return transcribeDetailed({ audio: wav, lang }, cfg);
    });
    if (num.error) {
      hardFail += 1;
      rows.push({ lang, step: 'digits', ok: false, note: num.error.message.slice(0, 70), ms: num.ms });
    } else {
      const got = num.value.transcript.replace(/\D/g, '');
      const ok2 = useMock ? true : got === PHONE;
      // Digits are worth reporting but a miss is a warning: the app reads them back and asks to confirm.
      rows.push({ lang, step: 'digits', ok: ok2, warn: !ok2, note: `heard "${num.value.transcript.slice(0, 30)}" -> ${got || 'no digits'}`, ms: num.ms });
    }
  }

  console.log(`${pad('lang', 6)} ${pad('step', 7)} ${pad('result', 6)} ${pad('ms', 6)} detail`);
  console.log('-'.repeat(86));
  for (const r of rows) {
    console.log(`${pad(r.lang, 6)} ${pad(r.step, 7)} ${pad(r.ok ? 'PASS' : r.warn ? 'WARN' : 'FAIL', 6)} ${pad(r.ms, 6)} ${r.note}`);
  }
  const sttRupees = (audioSeconds / 3600) * 30;
  const ttsRupees = (ttsChars / 10000) * 30;
  console.log(`\nThis run used about ${audioSeconds.toFixed(0)} s of audio and ${ttsChars} characters: roughly Rs ${(sttRupees + ttsRupees).toFixed(2)} at list price.`);
  const warns = rows.filter((r) => r.warn).length;
  console.log(hardFail ? `\nRESULT: ${hardFail} step(s) FAILED. Read the detail column.` : `\nRESULT: all hard checks passed${warns ? ` (${warns} warning${warns > 1 ? 's' : ''})` : ''}.`);
  if (mock) await mock.close();
  if (groqMock) await groqMock.close();
  process.exit(hardFail ? 1 : 0);
}

main().catch((e) => {
  console.error('verify failed:', e.message);
  process.exit(1);
});
