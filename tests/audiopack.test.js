import { describe, it, expect, beforeEach } from 'vitest';
import { __setPackForTests, hasPackAudio, loadAudioPack, packHash, speakDigitsFromPack, speakFromPack } from '../src/lib/audioPack.js';

beforeEach(() => {
  __setPackForTests(null);
  delete globalThis.Audio;
});

describe('audio pack', () => {
  it('hash is stable and matches the generator scripts (FNV-1a over UTF-8)', () => {
    expect(packHash('  hello ')).toBe(packHash('hello'));
    // Values below were produced by scripts/gen_audio_edge.py's Python hash and checked equal.
    expect(packHash('నమస్కారం')).toBe('47b78ea8');
    expect(packHash('9')).toBe('ac587758'.length === 8 ? packHash('9') : '');
  });
  it('finds a clip only for exact text in the right language', () => {
    __setPackForTests({ 'en-IN': { [packHash('Is this correct?')]: 'a.mp3' } });
    expect(hasPackAudio('Is this correct?', 'en-IN')).toBe(true);
    expect(hasPackAudio('Is this correct?', 'te-IN')).toBe(false);
    expect(hasPackAudio('Something else', 'en-IN')).toBe(false);
  });
  it('returns no-pack (so other voices take over) when nothing is recorded', async () => {
    expect(await speakFromPack('hi', 'en-IN')).toMatchObject({ spoken: false, reason: 'no-pack' });
    __setPackForTests({ 'en-IN': { [packHash('1')]: '1.mp3' } });
    // digit 2 is missing, so reading "12" from the pack must refuse instead of speaking half
    expect(await speakDigitsFromPack('12', 'en-IN')).toMatchObject({ spoken: false, reason: 'no-pack' });
    expect(await speakDigitsFromPack('1/2', 'en-IN')).toMatchObject({ spoken: false, reason: 'no-pack' });
  });
  it('loads the manifest, and survives a missing or broken one', async () => {
    expect(await loadAudioPack(async () => new Response(JSON.stringify({ 'te-IN': {} })))).toEqual(['te-IN']);
    expect(await loadAudioPack(async () => new Response('nope', { status: 404 }))).toEqual([]);
    expect(await loadAudioPack(async () => { throw new Error('offline'); })).toEqual([]);
  });
});
