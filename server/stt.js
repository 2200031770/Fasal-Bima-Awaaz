/**
 * Speech-to-text chain: Sarvam first (built for Indian languages), Groq Whisper as the backup.
 * Any upstream failure (bad key, busy, down, network) moves on to the next configured provider.
 * The order can be changed with STT_PROVIDER_ORDER=groq,sarvam.
 */
import { UpstreamError, transcribeDetailed } from './sarvam.js';
import { transcribeGroq } from './groq.js';

export function sttProviders(cfg) {
  const have = { sarvam: Boolean(cfg.apiKey), groq: Boolean(cfg.groqApiKey) };
  const order = cfg.sttOrder && cfg.sttOrder.length ? cfg.sttOrder : ['sarvam', 'groq'];
  const list = order.filter((p) => have[p]);
  // A configured provider that was left out of the order is still appended as a last resort.
  for (const p of ['sarvam', 'groq']) if (have[p] && !list.includes(p)) list.push(p);
  return list;
}

// A provider whose key was rejected (401/403) is skipped for a few minutes, so every answer is not
// delayed by a call that is certain to fail. State is kept per config object, so tests stay independent.
const BLOCK_MS = 5 * 60 * 1000;
const blocked = new WeakMap();
const isBlocked = (cfg, p) => (blocked.get(cfg)?.[p] || 0) > Date.now();
const block = (cfg, p) => blocked.set(cfg, { ...(blocked.get(cfg) || {}), [p]: Date.now() + BLOCK_MS });

export async function transcribeChain({ audio, lang, keyterms = [], filename, mime }, cfg, fetchImpl = fetch) {
  const all = sttProviders(cfg);
  const usable = all.filter((p) => !isBlocked(cfg, p));
  const providers = usable.length ? usable : all; // if every provider is blocked, still try them all
  if (!providers.length) throw new UpstreamError(503, 'no speech-to-text provider configured');
  const failures = [];
  for (const provider of providers) {
    try {
      const r =
        provider === 'sarvam'
          ? await transcribeDetailed({ audio, lang, keyterms, filename, mime }, cfg, fetchImpl)
          : await transcribeGroq({ audio, lang, filename, mime }, cfg, fetchImpl);
      return { ...r, provider, fellBack: failures.length > 0, failures };
    } catch (err) {
      if (!(err instanceof UpstreamError)) throw err;
      failures.push({ provider, status: err.status });
      if ((err.status === 401 || err.status === 403) && all.length > 1) block(cfg, provider);
      console.error(`[stt] ${provider} failed (${err.status}); ${provider === providers[providers.length - 1] ? 'no backup left' : 'trying the next provider'}`);
    }
  }
  const last = failures[failures.length - 1];
  const err = new UpstreamError(last.status, `all speech providers failed: ${failures.map((f) => `${f.provider}=${f.status}`).join(', ')}`);
  err.failures = failures;
  throw err;
}
