import { useState, useEffect } from 'react';

export default function TypedInput({
  questionKey,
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
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        type="text"
        inputMode={isNumeric ? 'numeric' : 'text'}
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
  );
}
