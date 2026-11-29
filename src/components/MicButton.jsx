/**
 * 140px+ Microphone Orb with 4 visual states:
 * - speaking: Field ring with sound waves
 * - listening: Sun (#F5B700) pulsing ring
 * - checking: Spinner
 * - idle: Steady Field (#1F7A4D) tap-to-speak orb
 */
export default function MicButton({
  listening,
  orbState = listening ? 'listening' : 'idle',
  disabled,
  tapLabel,
  listeningLabel,
  onClick,
}) {
  const isListening = orbState === 'listening' || listening;
  const isSpeaking = orbState === 'speaking';
  const isChecking = orbState === 'checking';

  const bgClass = disabled
    ? 'bg-stone-300 text-stone-600 cursor-not-allowed'
    : isListening
    ? 'bg-[#F5B700] text-[#17231C] ring-8 ring-[#F5B700]/40 motion-safe:animate-pulse'
    : isSpeaking
    ? 'bg-[#1F7A4D]/15 text-[#1F7A4D] ring-4 ring-[#1F7A4D]/40'
    : 'bg-[#1F7A4D] text-[#FAFAF7] hover:opacity-95 active:scale-95';

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={isListening}
        aria-label={isListening ? listeningLabel : tapLabel}
        className={`flex h-[144px] w-[144px] items-center justify-center rounded-full shadow-lg transition focus:outline-none focus:ring-4 focus:ring-[#17231C] ${bgClass}`}
      >
        {isChecking ? (
          <svg className="h-14 w-14 motion-safe:animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
            <path d="M21 12a9 9 0 0 0-9-9" />
          </svg>
        ) : isSpeaking ? (
          <svg className="h-14 w-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M19 5a10 10 0 0 1 0 14" />
          </svg>
        ) : isListening ? (
          <svg className="h-14 w-14" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        ) : (
          <svg className="h-14 w-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        )}
      </button>
      <span className="text-xl font-medium text-[#17231C]">
        {isListening ? listeningLabel : tapLabel}
      </span>
    </div>
  );
}
