import { useEffect } from 'react';
import { flowStrings } from '../config/flowStrings.js';
import { RULES } from '../config/rules.js';
import { CONFIRM_ORDER } from '../lib/extract.js';
import { DIGIT_FIELDS, fieldText } from '../lib/display.js';
import { speak, speakDigits, spokenDigits, stopSpeaking } from '../lib/speech.js';

/**
 * "What you said / what we understood / Correct or Change". Also the checklist of what is still missing,
 * so the farmer sees that nothing he already said will be asked again.
 */
export default function UnderstoodScreen({ state, lang, dispatch }) {
  const t = flowStrings(lang.code);
  const labels = lang.ui.summary.fieldLabels;
  const { answers, heard, skipped, insured } = state;

  useEffect(() => () => stopSpeaking(), []);

  const rows = CONFIRM_ORDER.filter((k) => RULES.reportFields.some((f) => f.key === k))
    .filter((k) => !(k === 'policy' && insured === false))
    .map((key) => {
      const value = fieldText(key, answers, lang);
      const status = heard[key]?.status === 'confirmed' ? 'confirmed' : heard[key] && value ? 'heard' : skipped.includes(key) ? 'unknown' : 'missing';
      return { key, value, status };
    });
  const waiting = rows.filter((r) => r.status === 'heard').length;

  const say = (r) => (DIGIT_FIELDS.has(r.key) ? speakDigits(r.value, lang.speechCode, spokenDigits(r.value)) : speak(`${labels[r.key]}: ${r.value}`, lang.speechCode));
  const dot = { confirmed: '✓', heard: '?', missing: '–', unknown: '–' };
  const word = { missing: t.st_missing, unknown: t.st_unknown, heard: t.st_confirm };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-3xl font-extrabold text-stone-950">{t.understood}</h2>
      {state.story.transcript ? (
        <details className="rounded-xl border-2 border-stone-300 bg-white">
          <summary className="min-h-[56px] cursor-pointer px-4 py-3 text-xl font-semibold text-stone-800">{t.youSaid}</summary>
          <p className="px-4 pb-4 text-xl text-stone-900">{state.story.transcript}</p>
        </details>
      ) : null}

      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.key} className={`flex flex-col gap-2 rounded-2xl border-2 p-4 ${r.status === 'heard' ? 'border-amber-700 bg-amber-50' : r.status === 'confirmed' ? 'border-emerald-800 bg-emerald-50' : 'border-stone-300 bg-white'}`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xl font-semibold text-stone-700">{dot[r.status]} {labels[r.key]}</span>
              {r.status !== 'confirmed' && r.status !== 'heard' ? <span className="text-lg font-bold text-stone-600">{word[r.status]}</span> : null}
            </div>
            {r.value ? (
              <div className="flex items-center justify-between gap-3">
                <span className="break-words text-2xl font-extrabold text-stone-950">{DIGIT_FIELDS.has(r.key) ? spokenDigits(r.value).replace(/, /g, ' ') : r.value}</span>
                <button type="button" aria-label={lang.ui.listenAgain} onClick={() => say(r)} className="min-h-[52px] min-w-[52px] rounded-xl border-2 border-stone-400 bg-white text-2xl">🔊</button>
              </div>
            ) : null}
            {r.status === 'heard' ? (
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => dispatch({ type: 'HEARD_CONFIRM', key: r.key })} className="min-h-[60px] rounded-xl border-2 border-emerald-950 bg-emerald-800 px-3 text-xl font-bold text-white">{lang.ui.confirmYes}</button>
                <button type="button" onClick={() => dispatch({ type: 'HEARD_CHANGE', key: r.key })} className="min-h-[60px] rounded-xl border-2 border-red-900 bg-white px-3 text-xl font-bold text-red-950">{t.change}</button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={waiting > 0}
        onClick={() => dispatch({ type: 'STORY_CONTINUE' })}
        className="min-h-[68px] w-full rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-2xl font-bold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {rows.some((r) => r.status === 'missing') ? t.stillNeed : t.ok} →
      </button>
    </div>
  );
}
