import { describe, it, expect } from 'vitest';
import { ALL_LANGUAGES } from '../src/config/languages.js';
import { parseCrop } from '../src/lib/parse.js';
import { cleanKey, loadConfig } from '../server/sarvam.js';
import { GROQ_PROMPTS } from '../server/groqPrompts.js';

const nonAscii = (s) => /[^\x00-\x7f]/.test(s);
const teCrops = Object.keys(ALL_LANGUAGES.find((l) => l.code === 'te').crops);

describe('every regional language knows the crops in its own script', () => {
  for (const lang of ALL_LANGUAGES.filter((l) => l.code !== 'en')) {
    it(`${lang.code}: all ${teCrops.length} crops have a native word`, () => {
      const missing = teCrops.filter((k) => !(lang.crops[k] || []).some(nonAscii));
      expect(missing).toEqual([]);
    });
    it(`${lang.code}: each crop word is understood inside a longer answer`, () => {
      for (const key of teCrops) {
        const word = lang.crops[key].find(nonAscii);
        const got = parseCrop(`${word} ${word}`.split(' ')[0] + ' x', lang);
        expect(got, `${lang.code} ${key} "${word}"`).toBeTruthy();
      }
    });
  }
});

describe('keys', () => {
  it('cleans quotes, spaces, BOM and CR from a Windows-edited .env', () => {
    expect(cleanKey('\uFEFF "sk_abc_123"\r')).toBe('sk_abc_123');
    expect(cleanKey("'gsk_x'")).toBe('gsk_x');
    expect(cleanKey(undefined)).toBe('');
    expect(loadConfig({ SARVAM_API_KEY: ' "sk_k"\r' }).apiKey).toBe('sk_k');
  });
});

describe('Groq prompts', () => {
  it('exist for all 9 regional languages, in their own script, within the limit', () => {
    for (const code of ['te-IN', 'hi-IN', 'mr-IN', 'ta-IN', 'kn-IN', 'bn-IN', 'gu-IN', 'ml-IN', 'pa-IN']) {
      expect(GROQ_PROMPTS[code]?.length).toBeGreaterThan(20);
      expect(GROQ_PROMPTS[code].length).toBeLessThanOrEqual(400);
      expect(nonAscii(GROQ_PROMPTS[code])).toBe(true);
    }
  });
});
