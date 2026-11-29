import { useEffect } from 'react';
import { speak, stopSpeaking } from '../lib/speech.js';

/**
 * Single-tap Start screen after language selection.
 * Speaks the close-mic hint; never starts listening before the user taps Start.
 */
export default function StartScreen({ lang, onStart, onBack }) {
  useEffect(() => {
    let cancelled = false;
    async function hint() {
      if (cancelled) return;
      await speak(lang.ui.startHint, lang.speechCode);
    }
    hint();
    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [lang.code]);

  return (
    <div className="flex flex-col items-center justify-center gap-6 py-8 text-center">
      <div className="rounded-full bg-[#1F7A4D]/10 p-6 text-[#1F7A4D]" aria-hidden="true">
        <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="22" />
        </svg>
      </div>

      <p className="max-w-xs text-2xl font-bold leading-snug text-[#17231C]">
        {lang.ui.startHint}
      </p>

      <button
        type="button"
        onClick={() => {
          stopSpeaking();
          onStart();
        }}
        className="min-h-[80px] w-full rounded-2xl bg-[#1F7A4D] px-8 py-5 text-3xl font-bold text-[#FAFAF7] shadow-md transition-transform hover:opacity-95 active:scale-95"
      >
        {lang.ui.startButton}
      </button>

      <button
        type="button"
        onClick={() => {
          stopSpeaking();
          onBack();
        }}
        className="min-h-[56px] px-4 py-2 text-xl font-medium text-[#17231C] underline underline-offset-4"
      >
        {lang.ui.back}
      </button>
    </div>
  );
}
