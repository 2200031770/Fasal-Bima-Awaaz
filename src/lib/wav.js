/** Pure audio helpers: average-downsample and 16-bit PCM WAV encoding. */

export function downsample(samples, fromRate, toRate) {
  if (!samples || samples.length === 0) return new Float32Array(0);
  if (toRate >= fromRate) return Float32Array.from(samples);
  const ratio = fromRate / toRate;
  const outLen = Math.floor(samples.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j += 1) sum += samples[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

export function encodeWav(samples, sampleRate) {
  const n = samples.length;
  const buffer = new ArrayBuffer(44 + n * 2);
  const view = new DataView(buffer);
  const write = (offset, text) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + n * 2, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

export function rms(samples) {
  if (!samples || samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/** Cut quiet start and end (keeps a small margin) so recorded sentences play without dead air. */
export function trimSilence(samples, sampleRate, { threshold = 0.015, marginMs = 120 } = {}) {
  let first = -1;
  let last = -1;
  for (let i = 0; i < samples.length; i += 1) {
    if (Math.abs(samples[i]) > threshold) {
      if (first < 0) first = i;
      last = i;
    }
  }
  if (first < 0) return new Float32Array(0);
  const margin = Math.floor((marginMs / 1000) * sampleRate);
  return samples.slice(Math.max(0, first - margin), Math.min(samples.length, last + margin));
}

/**
 * Split a long recording into pieces of at most `maxSeconds`, cutting at the quietest moment near the
 * end of each piece so a word is not chopped in half. Sarvam's REST endpoint accepts 30 s; we use 25.
 * Order is preserved. Pure function (no browser APIs) so it is unit tested.
 */
export function splitAtPauses(samples, sampleRate, { maxSeconds = 25, searchSeconds = 4, frameMs = 30 } = {}) {
  const maxLen = Math.floor(maxSeconds * sampleRate);
  if (!samples || samples.length <= maxLen) return samples && samples.length ? [samples] : [];
  const frame = Math.max(1, Math.floor((frameMs / 1000) * sampleRate));
  const search = Math.floor(searchSeconds * sampleRate);
  const pieces = [];
  let start = 0;
  while (samples.length - start > maxLen) {
    const hardEnd = start + maxLen;
    let bestAt = hardEnd;
    let bestEnergy = Infinity;
    for (let pos = hardEnd - search; pos + frame <= hardEnd; pos += frame) {
      let e = 0;
      for (let i = pos; i < pos + frame; i += 1) e += samples[i] * samples[i];
      if (e < bestEnergy) {
        bestEnergy = e;
        bestAt = pos + Math.floor(frame / 2);
      }
    }
    pieces.push(samples.slice(start, bestAt));
    start = bestAt;
  }
  if (start < samples.length) pieces.push(samples.slice(start));
  return pieces;
}
