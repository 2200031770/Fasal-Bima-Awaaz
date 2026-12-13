import { backoffMs, MAX_ATTEMPTS } from '../../src/lib/outbox.js';
import { splitAtPauses } from '../../src/lib/wav.js';
import { mixToMono } from '../../src/lib/cloudVoice.js';
import { wavSeconds, reasonFor } from '../../server/app.js';
import { keytermsFor, KEYTERM_LANGS } from '../../server/keyterms.js';

test('backoff grows and is capped', () => {
  eq(backoffMs(1), 2000); eq(backoffMs(2), 4000); eq(backoffMs(20), 300000);
  eq(MAX_ATTEMPTS, 6);
});

test('long audio is cut at pauses, in order, nothing lost, each piece <= 25 s', () => {
  const sr = 16000;
  const a = new Float32Array(sr * 61).map((_, i) => (Math.floor(i / sr) % 12 === 11 ? 0 : 0.3));
  const parts = splitAtPauses(a, sr);
  eq(parts.reduce((n, p) => n + p.length, 0), a.length);
  if (parts.some((p) => p.length > 25 * sr)) throw new Error('piece too long');
  if (parts.length < 3) throw new Error('should be at least 3 pieces');
});

test('stereo is averaged, not reduced to the left channel', () => {
  eq(Array.from(mixToMono([new Float32Array([1, 1]), new Float32Array([0, 0])])), [0.5, 0.5]);
});

test('server reads WAV duration and maps upstream status to safe reasons', () => {
  const b = Buffer.alloc(44 + 16000 * 2 * 3);
  b.write('RIFF', 0); b.write('WAVE', 8); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt16LE(16, 34);
  eq(Math.round(wavSeconds(b)), 3);
  eq(wavSeconds(Buffer.from('not a wav at all, definitely not, padding padding padding')), null);
  eq([reasonFor(401), reasonFor(429), reasonFor(422), reasonFor(503), reasonFor(0)], ['key-rejected', 'quota-or-rate-limit', 'invalid-request', 'provider-outage', 'network-or-timeout']);
});

test('keyterms are per language, in that script, within the 50 x 64 limit; no English leaking into Tamil', () => {
  eq(KEYTERM_LANGS.length, 10);
  for (const l of KEYTERM_LANGS) {
    const t = keytermsFor('story', l);
    if (!t.length || t.length > 50 || t.some((x) => x.length > 64)) throw new Error(`${l} bad size ${t.length}`);
  }
  const ta = keytermsFor('crop', 'ta-IN');
  if (ta.some((x) => /^[A-Za-z ]+$/.test(x))) throw new Error('english hint in tamil list');
  eq(keytermsFor('crop', 'xx-IN'), []);
  eq(keytermsFor('nope', 'ta-IN'), []);
});

test('a WAV-looking buffer with a nonsense header is not rejected by the server as too short', () => {
  const b = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE'), Buffer.alloc(3000, 1)]);
  eq(wavSeconds(b), null);
});
