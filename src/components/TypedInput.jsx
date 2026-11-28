import { useState, useEffect } from 'react';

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
  const [whenPeriod, setWhenPeriod] = useState('');

  useEffect(() => {
    setText(initialValue || '');
    setWhenPeriod('');
  }, [questionKey, initialValue]);

  const isNumeric = questionKey === 'phone' || questionKey === 'bankLast4';

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(text);
  };

  const summary = lang?.ui?.summary;
  const dl = summary?.damageLabels;
  const wl = summary?.whenLabels;
  const cropChips = summary?.cropChips || [];

  return (
    <div className="space-y-4">
      {questionKey === 'damageType' && dl ? (
        <div className="space-y-2">
          <p className="text-xl font-semibold text-stone-700">{lang.ui.quickPickHint}</p>
          <div className="grid grid-cols-1 gap-2">
            {[
              { emoji: '🌨️', label: dl.hail },
              { emoji: '🌊', label: dl.flood },
              { emoji: '⛰️', label: dl.landslide },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onSubmit(opt.label)}
                className="flex min-h-[60px] w-full items-center gap-3 rounded-xl border-2 border-emerald-800 bg-emerald-50 px-4 py-3 text-left text-xl font-bold text-stone-950 hover:bg-emerald-100"
              >
                <span aria-hidden="true" className="text-2xl">{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {questionKey === 'when' && wl ? (
        <div className="space-y-3">
          <p className="text-xl font-semibold text-stone-700">{lang.ui.quickPickHint}</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'morning', label: wl.morning },
              { id: 'afternoon', label: wl.afternoon },
              { id: 'evening', label: wl.evening },
              { id: 'night', label: wl.night },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={whenPeriod === p.label}
                onClick={() => setWhenPeriod((cur) => (cur === p.label ? '' : p.label))}
                className={`min-h-[56px] rounded-xl border-2 px-3 py-2 text-xl font-semibold ${
                  whenPeriod === p.label
                    ? 'border-emerald-900 bg-emerald-800 text-white'
                    : 'border-stone-400 bg-stone-50 text-stone-900 hover:bg-stone-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2">
            {[wl.today, wl.yesterday, wl.twoDaysAgo].map((dayLabel) => (
              <button
                key={dayLabel}
                type="button"
                onClick={() => onSubmit(whenPeriod ? `${dayLabel} ${whenPeriod}` : dayLabel)}
                className="min-h-[60px] w-full rounded-xl border-2 border-emerald-800 bg-emerald-50 px-4 py-3 text-xl font-bold text-stone-950 hover:bg-emerald-100"
              >
                {dayLabel}{whenPeriod ? ` — ${whenPeriod}` : ''}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {questionKey === 'crop' && cropChips.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xl font-semibold text-stone-700">{lang.ui.quickPickHint}</p>
          <div className="grid grid-cols-2 gap-2">
            {cropChips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => onSubmit(c.label)}
                className="min-h-[56px] rounded-xl border-2 border-emerald-800 bg-emerald-50 px-3 py-2 text-xl font-bold text-stone-950 hover:bg-emerald-100"
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          inputMode={questionKey === 'phone' ? 'tel' : isNumeric ? 'numeric' : 'text'}
          maxLength={questionKey === 'bankLast4' ? 12 : questionKey === 'phone' ? 16 : 120}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={submitLabel}
          className="min-h-[56px] w-full rounded-xl border-2 border-stone-800 bg-white px-4 py-3 text-xl text-stone-950 focus:border-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-200"
        />
        {errorText ? (
          <p role="alert" className="text-xl font-semibold text-red-900">
            {errorText}
          </p>
        ) : null}
        <button
          type="submit"
          className="min-h-[56px] w-full rounded-xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-xl font-bold text-white hover:bg-emerald-900"
        >
          {submitLabel}
        </button>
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
