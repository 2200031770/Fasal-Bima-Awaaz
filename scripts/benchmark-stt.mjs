/**
 * Speech accuracy benchmark, per language, through YOUR running backend (the real Sarvam call).
 *
 *   1. Put recordings in benchmark/<lang>/ , for example benchmark/ta-IN/phone-01.wav  (16 kHz mono WAV, under 25 s).
 *   2. Describe them in benchmark/manifest.json (see benchmark/README.md).
 *   3. npm run dev   (so the backend is up, with your key in .env)
 *   4. npm run benchmark:stt            -> prints a table and writes benchmark/results.json
 *
 * It never invents numbers: with no recordings it says so and exits. Use recordings by REAL speakers of each
 * language, ideally outdoors, and have a native speaker check the reference text.
 */
import fs from 'node:fs';
import path from 'node:path';
import { cer, digitsMatch, wer } from './metrics.mjs';
import { extractFromStory } from '../src/lib/extract.js';
import { getLanguage } from '../src/config/languages.js';

const base = process.env.BENCH_URL || 'http://localhost:3001';
const dir = path.resolve('benchmark');
const manifestFile = path.join(dir, 'manifest.json');
if (!fs.existsSync(manifestFile)) {
  console.log('No benchmark/manifest.json yet. See benchmark/README.md. Nothing was measured.');
  process.exit(0);
}
const items = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
if (!items.length) {
  console.log('benchmark/manifest.json is empty. Add recordings first (see benchmark/README.md). Nothing was measured.');
  process.exit(0);
}
const rows = [];
for (const it of items) {
  const file = path.join(dir, it.file);
  if (!fs.existsSync(file)) { console.log(`skip (missing audio): ${it.file}`); continue; }
  const res = await fetch(`${base}/api/stt?lang=${it.lang}&hint=${it.hint || 'story'}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: fs.readFileSync(file) });
  const j = await res.json().catch(() => ({}));
  const row = { file: it.file, lang: it.lang, category: it.category || '', status: res.status, provider: j.provider, model: j.model, fallbackUsed: j.fallbackUsed, reference: it.reference, transcript: j.transcript ?? '', error: res.ok ? '' : j.reason || j.error };
  if (res.ok) {
    row.wer = wer(it.reference, row.transcript);
    row.cer = cer(it.reference, row.transcript);
    if (it.digits) row.digitsExact = digitsMatch(it.digits, row.transcript.replace(/\s/g, '')) || digitsMatch(it.digits, extractFromStory(row.transcript, getLanguage(it.lang.split('-')[0])).fields.phone?.value || '');
    if (it.expectFields) {
      const got = extractFromStory(row.transcript, getLanguage(it.lang.split('-')[0])).fields;
      row.fieldHits = Object.fromEntries(Object.entries(it.expectFields).map(([k, v]) => [k, JSON.stringify(got[k]?.value) === JSON.stringify(v)]));
    }
  }
  rows.push(row);
}
const byLang = {};
for (const r of rows.filter((x) => x.status === 200)) (byLang[r.lang] ||= []).push(r);
console.log('\nlang    n   mean WER  mean CER  digits exact  engines');
for (const [lang, list] of Object.entries(byLang)) {
  const mean = (k) => (list.reduce((a, r) => a + r[k], 0) / list.length).toFixed(3);
  const dg = list.filter((r) => 'digitsExact' in r);
  const engines = [...new Set(list.map((r) => `${r.provider}/${r.model}${r.fallbackUsed ? '(fallback)' : ''}`))].join(', ');
  console.log(`${lang.padEnd(7)} ${String(list.length).padStart(2)}   ${mean('wer').padStart(7)}  ${mean('cer').padStart(8)}   ${dg.length ? `${dg.filter((r) => r.digitsExact).length}/${dg.length}` : '-'}           ${engines}`);
}
const failed = rows.filter((r) => r.status !== 200);
if (failed.length) console.log(`\n${failed.length} request(s) failed:`, failed.map((r) => `${r.file}: ${r.error || r.status}`).join('; '));
fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify({ at: new Date().toISOString(), rows }, null, 2));
console.log(`\nWrote benchmark/results.json (${rows.length} clips).`);
