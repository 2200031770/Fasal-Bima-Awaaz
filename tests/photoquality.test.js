import { describe, it, expect } from 'vitest';
import { scoreGray } from '../src/lib/photoQuality.js';
import { suggestLanguage } from '../src/lib/suggestLanguage.js';

const W = 64;
const H = 64;
const make = (fn) => Uint8ClampedArray.from({ length: W * H }, (_, i) => fn(i % W, Math.floor(i / W)));

describe('photo quality', () => {
  it('accepts a sharp, well lit picture', () => {
    const g = make((x, y) => ((x >> 2) + (y >> 2)) % 2 ? 190 : 70);
    expect(scoreGray(g, W, H).verdict).toBe('ok');
  });
  it('flags a flat/blurred picture', () => {
    const g = make((x) => 120 + Math.round(x / 8));
    expect(scoreGray(g, W, H).verdict).toBe('blurry');
  });
  it('flags dark and over-bright pictures', () => {
    const edge = (lo, hi) => make((x, y) => ((x >> 2) + (y >> 2)) % 2 ? hi : lo);
    expect(scoreGray(edge(5, 40), W, H).verdict).toBe('dark');
    expect(scoreGray(edge(230, 255), W, H).verdict).toBe('bright');
  });
  it('never throws on bad input', () => {
    expect(scoreGray(null, 0, 0).verdict).toBe('unknown');
  });
});

describe('language suggestion', () => {
  const codes = ['en', 'te', 'hi'];
  it('picks the first supported phone language', () => {
    expect(suggestLanguage(codes, { languages: ['te-IN', 'en'] })).toBe('te');
    expect(suggestLanguage(codes, { languages: ['fr-FR', 'hi'] })).toBe('hi');
  });
  it('returns null when nothing matches', () => {
    expect(suggestLanguage(codes, { languages: ['fr'] })).toBeNull();
    expect(suggestLanguage(codes, null)).toBeNull();
  });
});
