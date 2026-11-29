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
  const hoursLeft = Math.max(0, Math.min(72, info.hoursLeft ?? 0));
  const pct = Math.round((hoursLeft / 72) * 100);
  const radius = 26;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;

  const ringColor =
    info.status === 'expired'
      ? '#B93A26'
      : info.status === 'urgent'
      ? '#F5B700'
      : '#1F7A4D';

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
      className="flex items-center justify-between gap-4 rounded-2xl border border-[#17231C]/15 bg-[#FAFAF7] p-4"
    >
      <div className="flex items-center gap-3">
        <svg className="h-16 w-16 shrink-0 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r={radius} fill="none" stroke="#E5E5E0" strokeWidth="6" />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="6"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div>
          <p className="text-3xl font-bold tracking-tight text-[#17231C]">{leftText}</p>
          <p className="text-xl text-[#17231C]/75">{labels.leftSuffix}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSpeak}
        aria-label={labels.readTimeLeft}
        className="min-h-[56px] min-w-[56px] shrink-0 rounded-xl border border-[#17231C]/20 bg-white px-3 py-2 text-xl font-bold text-[#17231C]"
      >
        <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
        </svg>
      </button>
    </section>
  );
}
