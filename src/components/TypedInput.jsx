import { useState, useEffect } from 'react';
import QuickPicks from './QuickPicks.jsx';
import DigitPad from './DigitPad.jsx';

/**
 * Fallback input when the user taps "Type / Choose" or after repeated voice misses.
 * For structured questions (damageType, when, crop), offers large 1-tap cards
 * so farmers who read little do not have to spell words on a keyboard.
 */
export default function TypedInput({
  questionKey,
  lang,
  initialValue = '',
  submitLabel,
  micLabel,
  canUseMic,
  onSubmit,
  onUseMic,
  errorText,
}) {
  const [text, setText] = useState(initialValue);

  useEffect(() => {
    setText(initialValue || '');
  }, [questionKey, initialValue]);

  const isNumeric = questionKey === 'phone' || questionKey === 'bankLast4';

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(text);
  };

  return (
    <div className="space-y-4">
      <QuickPicks questionKey={questionKey} lang={lang} onSubmit={onSubmit} />

      {questionKey === 'phone' || questionKey === 'bankLast4' ? (
        <DigitPad
          value={text.replace(/\D/g, '')}
          maxLength={questionKey === 'phone' ? 10 : 4}
          speechCode={lang.speechCode}
          onChange={setText}
          onDone={() => onSubmit(text.replace(/\D/g, ''))}
          doneLabel="✓"
        />
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-3">
        {questionKey === 'phone' || questionKey === 'bankLast4' ? null : (
        <input
          type="text"
          inputMode={questionKey === 'phone' ? 'tel' : isNumeric ? 'numeric' : 'text'}
          maxLength={questionKey === 'bankLast4' ? 12 : questionKey === 'phone' ? 16 : 120}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={submitLabel}
          className="min-h-[56px] w-full rounded-xl border-2 border-stone-800 bg-white px-4 py-3 text-xl text-stone-950 focus:border-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-200"
        />
        )}
        {errorText ? (
          <p role="alert" className="text-xl font-semibold text-red-900">
            {errorText}
          </p>
        ) : null}
        {questionKey === 'phone' || questionKey === 'bankLast4' ? null : (
        <button
          type="submit"
          className="min-h-[56px] w-full rounded-xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-xl font-bold text-white hover:bg-emerald-900"
        >
          {submitLabel}
        </button>
        )}
        {canUseMic ? (
          <button
            type="button"
            onClick={onUseMic}
            className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-semibold text-stone-950 hover:bg-stone-100"
          >
            {micLabel}
          </button>
        ) : null}
      </form>
    </div>
  );
}
