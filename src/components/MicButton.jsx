export default function MicButton({
  listening,
  disabled,
  tapLabel,
  listeningLabel,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={listening}
      className={`flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl border-2 px-5 py-4 text-xl font-bold shadow-sm transition focus:outline-none focus:ring-4 ${
        disabled
          ? 'cursor-not-allowed border-stone-300 bg-stone-200 text-stone-600'
          : listening
          ? 'border-red-900 bg-red-700 text-white focus:ring-red-300'
          : 'border-emerald-950 bg-emerald-800 text-white hover:bg-emerald-900 focus:ring-emerald-300'
      }`}
    >
      <span aria-hidden="true" className="text-2xl">
        {listening ? '■' : '●'}
      </span>
      <span>{listening ? listeningLabel : tapLabel}</span>
    </button>
  );
}
