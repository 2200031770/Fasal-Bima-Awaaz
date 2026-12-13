import { useEffect, useState } from 'react';
import { getCountdown, formatLeft } from '../lib/countdown.js';
import { speak } from '../lib/speech.js';

export default function CountdownCard({ eventDate, lang, onVoiceNotice }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  if (!eventDate) return null;

  const info = getCountdown(eventDate, now);
  const leftText = formatLeft(info);
  const labels = lang.ui.countdown;

  const toneClass =
    info.status === 'expired'
      ? 'border-red-800 bg-red-50 text-red-950'
      : info.status === 'urgent'
      ? 'border-amber-800 bg-amber-100 text-amber-950'
      : 'border-emerald-800 bg-emerald-50 text-emerald-950';

  const handleSpeak = async () => {
    const message =
      info.status === 'expired'
        ? labels.expired
        : `${leftText} ${labels.leftSuffix}`;
    const res = await speak(message, lang.speechCode);
    if (!res.spoken && res.reason === 'no-voice' && onVoiceNotice) {
      onVoiceNotice(lang.ui.errors['no-voice']);
    }
  };

  return (
    <section
      aria-live="polite"
      className={`countdown-card rounded-2xl border-2 p-4 shadow-sm ${toneClass}`}
      data-status={info.status}
    >
      <p className="text-xl font-semibold">{labels.title}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight">{leftText}</p>
      <p className="mt-1 text-xl">{labels.leftSuffix}</p>
      {info.status === 'urgent' ? (
        <p className="mt-2 text-xl font-bold">{labels.urgent}</p>
      ) : null}
      {info.status === 'expired' ? (
        <p className="mt-2 text-xl font-bold">{labels.expired}</p>
      ) : null}
      <button
        type="button"
        onClick={handleSpeak}
        className="mt-3 min-h-[56px] w-full rounded-xl border-2 border-stone-900 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
      >
        {labels.readTimeLeft}
      </button>
    </section>
  );
}
