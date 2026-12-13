import { describe, it, expect } from 'vitest';
import { downsample, encodeWav, rms } from '../src/lib/wav.js';

describe('wav helpers', () => {
  it('writes a valid 16 kHz mono PCM header', () => {
    const buf = encodeWav(new Float32Array([0, 0.5, -0.5, 1]), 16000);
    const v = new DataView(buf);
    const tag = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
    expect(tag(0)).toBe('RIFF');
    expect(tag(8)).toBe('WAVE');
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getUint32(40, true)).toBe(8);
    expect(buf.byteLength).toBe(44 + 8);
    expect(v.getInt16(46, true)).toBeGreaterThan(16000);
    expect(v.getInt16(48, true)).toBeLessThan(-16000);
  });
  it('clips values outside -1..1', () => {
    const v = new DataView(encodeWav(new Float32Array([5, -5]), 16000));
    expect(v.getInt16(44, true)).toBe(32767);
    expect(v.getInt16(46, true)).toBe(-32768);
  });
  it('downsamples 48k to 16k with the right length', () => {
    const out = downsample(new Float32Array(4800).fill(0.25), 48000, 16000);
    expect(out.length).toBe(1600);
    expect(out[10]).toBeCloseTo(0.25);
  });
  it('rms of silence is 0 and of a constant is that constant', () => {
    expect(rms(new Float32Array(10))).toBe(0);
    expect(rms(new Float32Array(10).fill(0.5))).toBeCloseTo(0.5);
  });
});
