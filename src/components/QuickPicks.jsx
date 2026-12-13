import { useEffect, useState } from 'react';

/**
 * Big one-tap answers for the three questions that have a short list of answers
 * (what happened, when, which crop). Shown right under the microphone, so a farmer
 * can answer by tapping even when the microphone or the phone's voice does not work.
 */
export const CHOICE_KEYS = new Set(['damageType', 'when', 'crop', 'area']);

export default function QuickPicks({ questionKey, lang, onSubmit }) {
  const [whenPeriod, setWhenPeriod] = useState('');
  useEffect(() => setWhenPeriod(''), [questionKey]);

  const summary = lang?.ui?.summary;
  const dl = summary?.damageLabels;
  const wl = summary?.whenLabels;
  const cropChips = summary?.cropChips || [];

  return (
    <div className="space-y-4" data-testid="quickpicks">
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

      {questionKey === 'area' ? (
        <div className="space-y-2">
          <p className="text-xl font-semibold text-stone-700">{lang.ui.quickPickHint}</p>
          <div className="grid grid-cols-2 gap-2">
            {['0.5 acre', '1 acre', '2 acre', '5 acre'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onSubmit(t)}
                className="min-h-[56px] rounded-xl border-2 border-emerald-800 bg-emerald-50 px-3 py-2 text-xl font-bold text-stone-950 hover:bg-emerald-100"
              >
                {t.replace('0.5', '½')}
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
    </div>
  );
}
