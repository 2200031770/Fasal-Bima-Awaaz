import { describe, it, expect } from 'vitest';
import { crc32, makeZip } from '../src/lib/zip.js';
import { toPackWav } from '../src/lib/recordPack.js';
import { trimSilence } from '../src/lib/wav.js';
import { collectPhrases } from '../src/lib/phrases.js';

describe('zip writer', () => {
  it('crc32 matches the standard check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });
  it('writes a zip with the right end record', async () => {
    const blob = makeZip([{ name: 'a.txt', data: new TextEncoder().encode('hi') }]);
    const b = new Uint8Array(await blob.arrayBuffer());
    expect(b[0]).toBe(0x50); // 'P'
    expect(b[1]).toBe(0x4b); // 'K'
    const end = new DataView(b.buffer, b.length - 22);
    expect(end.getUint32(0, true)).toBe(0x06054b50);
    expect(end.getUint16(10, true)).toBe(1);
  });
});

describe('recording to pack clip', () => {
  const tone = (secs, rate, amp = 0.3) => Float32Array.from({ length: Math.floor(secs * rate) }, (_, i) => amp * Math.sin((2 * Math.PI * 300 * i) / rate));
  it('trims silence and keeps the speech', () => {
    const rate = 16000;
    const s = new Float32Array(rate * 3);
    s.set(tone(1, rate), rate); // 1 s of tone in the middle
    const t = trimSilence(s, rate);
    expect(t.length).toBeGreaterThan(rate * 1.1);
    expect(t.length).toBeLessThan(rate * 1.4);
  });
  it('rejects an empty recording and encodes a real one', () => {
    expect(toPackWav(new Float32Array(48000), 48000)).toBeNull();
    const wav = toPackWav(tone(1.5, 48000), 48000);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
  });
});

describe('phrase list', () => {
  it('has the digits and the question sentences for every language', () => {
    const all = collectPhrases();
    for (const [code, v] of Object.entries(all)) {
      expect(v.phrases, code).toContain('7');
      expect(v.phrases.length, code).toBeGreaterThan(25);
    }
  });
});
