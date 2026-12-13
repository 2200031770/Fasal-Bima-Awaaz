/**
 * Big microphone button with four clear states, readable without words:
 *  - speaking  : blue, speaker icon (the app is talking, do not speak yet)
 *  - listening : red, pulsing ring (speak now; tap to finish early)
 *  - waiting   : green, pulsing ring (tap and speak; used when auto-start was blocked)
 *  - idle      : green
 */
export default function MicButton({
  listening,
  speaking = false,
  pulse = false,
  disabled,
  tapLabel,
  listeningLabel,
  onClick,
}) {
  const state = disabled ? 'disabled' : listening ? 'listening' : speaking ? 'speaking' : 'idle';
  const palette = {
    disabled: 'cursor-not-allowed border-stone-300 bg-stone-200 text-stone-600',
    listening: 'border-red-900 bg-red-700 text-white focus:ring-red-300',
    speaking: 'border-sky-900 bg-sky-700 text-white focus:ring-sky-300',
    idle: 'border-emerald-950 bg-emerald-800 text-white hover:bg-emerald-900 focus:ring-emerald-300',
  }[state];
  const icon = { disabled: '●', listening: '🎙️', speaking: '🔊', idle: '●' }[state];
  const ring = state === 'listening' || (state === 'idle' && pulse);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={listening}
      className={`mic-button mic-button--${state} relative flex min-h-[88px] w-full items-center justify-center gap-3 rounded-3xl border-2 px-5 py-5 text-xl font-bold shadow-sm transition focus:outline-none focus:ring-4 ${palette}`}
    >
      {ring ? (
        <span
          aria-hidden="true"
          className={`absolute inset-0 -z-10 animate-ping rounded-3xl ${
            state === 'listening' ? 'bg-red-400' : 'bg-emerald-400'
          } opacity-60`}
        />
      ) : null}
      {state === 'listening' || state === 'speaking' ? (
        <span className={`voice-wave voice-wave--${state}`} aria-hidden="true">
          <span /><span /><span /><span /><span />
        </span>
      ) : (
        <span aria-hidden="true" className="text-4xl">
          {icon}
        </span>
      )}
      <span>{state === 'listening' ? listeningLabel : state === 'speaking' ? '' : tapLabel}</span>
    </button>
  );
}
