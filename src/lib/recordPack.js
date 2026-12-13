import { downsample, encodeWav, trimSilence } from './wav.js';

export const PACK_RATE = 22050;

/** Raw microphone samples -> trimmed 22.05 kHz mono WAV bytes, or null if nothing was said. */
export function toPackWav(samples, sampleRate) {
  const small = downsample(samples, sampleRate, PACK_RATE);
  const rate = sampleRate < PACK_RATE ? sampleRate : PACK_RATE;
  const trimmed = trimSilence(small, rate);
  if (trimmed.length < rate * 0.25) return null; // shorter than a quarter second: treat as empty
  return new Uint8Array(encodeWav(trimmed, rate));
}
