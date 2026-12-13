/**
 * Decides when the farmer has finished speaking, from a stream of loudness readings.
 * Pure logic (no browser APIs) so it can be unit tested.
 *
 * push(level, tMs) -> null while listening, or { reason } once finished.
 *   reasons: 'silence' (spoke, then went quiet), 'no-speech' (never spoke), 'max' (time limit)
 */
export function createEndpointer({
  noSpeechMs = 10000,
  endSilenceMs = 1500,
  maxMs = 15000,
  minSpeechMs = 220,
  calibrateMs = 350,
  minThreshold = 0.012,
  noiseFactor = 3,
  maxThreshold = 0.05,
} = {}) {
  const noiseReadings = [];
  let threshold = minThreshold;
  let calibrated = false;
  let lastT = 0;
  let speechMs = 0;
  let lastVoiceT = 0;
  let heard = false;

  return {
    get heard() {
      return heard;
    },
    get threshold() {
      return threshold;
    },
    push(level, t) {
      const dt = Math.max(0, t - lastT);
      lastT = t;
      if (!calibrated) {
        noiseReadings.push(level);
        if (t >= calibrateMs) {
          // Use the quieter half of the readings, so a farmer who starts talking at once
          // does not raise the bar above his own voice.
          const sorted = [...noiseReadings].sort((a, b) => a - b);
          const lower = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)));
          const noise = lower.reduce((a, b) => a + b, 0) / lower.length;
          threshold = Math.min(maxThreshold, Math.max(minThreshold, noise * noiseFactor));
          calibrated = true;
        }
      } else if (level > threshold) {
        speechMs += dt;
        lastVoiceT = t;
        if (speechMs >= minSpeechMs) heard = true;
      }
      if (t >= maxMs) return { reason: 'max' };
      if (heard && t - lastVoiceT >= endSilenceMs) return { reason: 'silence' };
      if (!heard && t >= noSpeechMs) return { reason: 'no-speech' };
      return null;
    },
  };
}
