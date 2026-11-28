import { describe, it, expect } from 'vitest';
import { spokenDigits, isLowConfidence } from '../src/lib/speech.js';

describe('speech helpers', () => {
  it('separates digits with commas and spaces for one-by-one playback', () => {
    expect(spokenDigits('9876')).toBe('9, 8, 7, 6');
    expect(spokenDigits('142/3')).toBe('1, 4, 2, /, 3');
    expect(spokenDigits('')).toBe('');
  });

  it('treats confidence 0 as unknown (not low) and 0 < c < 0.5 as low', () => {
    expect(isLowConfidence(0)).toBe(false);
    expect(isLowConfidence(0.49)).toBe(true);
    expect(isLowConfidence(0.5)).toBe(false);
    expect(isLowConfidence(0.9)).toBe(false);
  });
});
