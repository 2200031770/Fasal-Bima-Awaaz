export default function VoiceCheckScreen({ lang, onBackHome }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold">{lang.ui.voiceCheck.title}</h2>
      <button
        type="button"
        onClick={onBackHome}
        className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-semibold"
      >
        {lang.ui.voiceCheck.backHome}
      </button>
    </section>
  );
}
