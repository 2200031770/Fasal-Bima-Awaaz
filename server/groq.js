/**
 * Groq Whisper client: the BACKUP listener (and the only listener when there is no Sarvam key).
 *
 * Contract (checked against console.groq.com/docs/speech-to-text, 12 Dec 2026):
 *   POST {base}/audio/transcriptions   multipart: file, model, language (ISO-639-1), response_format,
 *        temperature. Auth: "Authorization: Bearer <key>". Free tier: 25 MB files, about 20 requests/minute
 *        for the whole organisation, 2,000 requests/day, 28,800 audio seconds/day.
 *        Models: whisper-large-v3 (most accurate), whisper-large-v3-turbo (faster, a little less accurate).
 *   GET  {base}/models                 lists models; used only as a free "is my key valid" check.
 *
 * Whisper is a general model and is known to INVENT text ("Thank you for watching") on silence or noise.
 * We ask for verbose_json and drop segments that Whisper itself marks as probably-not-speech.
 */
import { UpstreamError, callWithRetry } from './sarvam.js';
import { GROQ_PROMPTS } from './groqPrompts.js';

export const GROQ_LANG = {
  'te-IN': 'te', 'hi-IN': 'hi', 'en-IN': 'en', 'mr-IN': 'mr', 'ta-IN': 'ta',
  'kn-IN': 'kn', 'bn-IN': 'bn', 'gu-IN': 'gu', 'ml-IN': 'ml', 'pa-IN': 'pa',
};

// Whole-transcript matches that are almost certainly invented by the model, never a real answer here.
const INVENTED = new Set([
  'thank you', 'thanks for watching', 'thank you for watching', 'thanks', 'bye', 'you',
  'subtitles by the amaraorg community', 'please subscribe', 'okay', 'ok thank you',
]);
const squash = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();

/** Turn Groq's verbose_json into clean text. Exported for tests. */
export function cleanGroqResult(data) {
  let text = String(data?.text ?? '');
  const segs = Array.isArray(data?.segments) ? data.segments : null;
  if (segs && segs.length) {
    const kept = segs.filter((s) => {
      const notSpeech = typeof s.no_speech_prob === 'number' && s.no_speech_prob > 0.6 && typeof s.avg_logprob === 'number' && s.avg_logprob < -1;
      const looping = typeof s.compression_ratio === 'number' && s.compression_ratio > 2.4;
      return !notSpeech && !looping;
    });
    text = kept.map((s) => s.text).join('');
  }
  text = text.trim();
  if (INVENTED.has(squash(text))) return '';
  return text;
}

export async function transcribeGroq({ audio, lang, filename = 'speech.wav', mime = 'audio/wav' }, cfg, fetchImpl = fetch) {
  const language = GROQ_LANG[lang];
  if (!language) throw new UpstreamError(400, `Groq: unsupported language ${lang}`);
  const res = await callWithRetry(
    () => {
      const form = new FormData();
      form.append('file', new Blob([audio], { type: mime }), filename);
      form.append('model', cfg.groqModel);
      form.append('language', language);
      form.append('response_format', 'verbose_json');
      form.append('temperature', '0');
      // Farm words in the language's own script: keeps Whisper in the right script and expecting crop/damage words.
      if (GROQ_PROMPTS[lang]) form.append('prompt', GROQ_PROMPTS[lang]);
      return fetchImpl(`${cfg.groqBaseUrl}/audio/transcriptions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.groqApiKey}` },
        body: form,
        signal: AbortSignal.timeout(cfg.timeoutMs),
      });
    },
    cfg,
    'Groq'
  );
  const data = await res.json();
  return { transcript: cleanGroqResult(data), model: cfg.groqModel };
}

/** Free key check: listing models costs nothing and proves the key and the network work. */
export async function checkGroqKey(cfg, fetchImpl = fetch) {
  const res = await callWithRetry(
    () =>
      fetchImpl(`${cfg.groqBaseUrl}/models`, {
        headers: { Authorization: `Bearer ${cfg.groqApiKey}` },
        signal: AbortSignal.timeout(cfg.timeoutMs),
      }),
    cfg,
    'Groq'
  );
  const data = await res.json();
  const ids = Array.isArray(data?.data) ? data.data.map((m) => m.id) : [];
  return { modelListed: ids.includes(cfg.groqModel), count: ids.length };
}
