import { ALL_LANGUAGES } from '../config/languages.js';
import { flowStrings } from '../config/flowStrings.js';

/** Every fixed sentence the app should be able to speak from a recorded clip, per language. */
export function collectPhrases(languages = ALL_LANGUAGES) {
  const out = {};
  for (const lang of languages) {
    const set = new Set();
    const add = (t) => {
      const v = String(t ?? '').trim();
      if (v && !v.includes('{')) set.add(v);
    };
    add(lang.greeting);
    Object.values(lang.questions || {}).forEach(add);
    add(lang.confirm);
    add(lang.retry);
    add(lang.ui?.invalidPhone);
    add(lang.ui?.invalidLast4);
    Object.values(lang.ui?.summary?.damageLabels || {}).forEach(add);
    (lang.ui?.summary?.cropChips || []).forEach((c) => add(c.label));
    // Sentences of the new journey that are spoken aloud.
    const f = flowStrings(lang.code);
    ['askLanguage', 'modeTitle', 'modeSub', 'storyPrompt', 'fieldTitle', 'allCorrectQ', 'savedPhone', 'notFiled', 'offlineVoice'].forEach((k) => add(f[k]));
    add(`${f.modeTitle} ${f.modeSub}`); // spoken as one sentence on the mode screen
    for (let d = 0; d <= 9; d += 1) add(String(d));
    out[lang.speechCode] = { name: lang.code, phrases: [...set] };
  }
  return out;
}
