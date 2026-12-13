// Error-rate maths for the speech benchmark. Pure functions, tested in tests/pure/metrics.mjs.
const norm = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** Word error rate: edits / words in the reference. 0 is perfect; can exceed 1. */
export function wer(reference, hypothesis) {
  const r = norm(reference).split(' ').filter(Boolean);
  const h = norm(hypothesis).split(' ').filter(Boolean);
  if (!r.length) return h.length ? 1 : 0;
  return editDistance(r, h) / r.length;
}

/** Character error rate over grapheme clusters, so Indic conjuncts count as one character. */
export function cer(reference, hypothesis) {
  const seg = (s) => [...new Intl.Segmenter('und', { granularity: 'grapheme' }).segment(norm(s).replace(/\s/g, ''))].map((x) => x.segment);
  const r = seg(reference);
  const h = seg(hypothesis);
  if (!r.length) return h.length ? 1 : 0;
  return editDistance(r, h) / r.length;
}

/** Exact match of the digits only (phone, survey, policy numbers). */
export const digitsMatch = (reference, hypothesis) => String(reference).replace(/\D/g, '') === String(hypothesis).replace(/\D/g, '');
