import { speak } from '../lib/speech.js';

/**
 * Big on-screen number pad for phone number and bank digits. Each tap shows the digit and
 * says it (recorded clip when available), so a farmer who reads little still gets feedback.
 */
export default function DigitPad({ value, maxLength, speechCode, onChange, onDone, doneLabel }) {
  const press = (d) => {
    if (value.length >= maxLength) return;
    onChange(value + d);
    speak(d, speechCode);
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const key = 'min-h-[64px] rounded-xl border-2 border-stone-800 bg-white text-3xl font-extrabold active:bg-emerald-100';
  return (
    <div className="space-y-3" data-testid="digitpad">
      <p aria-live="polite" className="min-h-[56px] rounded-xl border-2 border-emerald-800 bg-emerald-50 px-3 py-2 text-center text-3xl font-extrabold tracking-widest">
        {value || '—'}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {keys.map((d) => (
          <button key={d} type="button" onClick={() => press(d)} className={key}>{d}</button>
        ))}
        <button type="button" aria-label="Delete" onClick={() => onChange(value.slice(0, -1))} className={key}>⌫</button>
        <button type="button" onClick={() => press('0')} className={key}>0</button>
        <button type="button" disabled={!value} onClick={onDone} className="min-h-[64px] rounded-xl border-2 border-emerald-950 bg-emerald-800 text-3xl font-extrabold text-white disabled:opacity-40">
          {doneLabel}
        </button>
      </div>
    </div>
  );
}
