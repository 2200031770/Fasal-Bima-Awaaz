export default function SummaryScreen({ state, lang, onStartNew }) {
  return (
    <section className="space-y-4 rounded-2xl border-2 border-stone-300 bg-white p-5">
      <h2 className="text-2xl font-bold">{lang.ui.summary.title}</h2>
      <pre className="overflow-x-auto text-xl">{JSON.stringify(state.answers, null, 2)}</pre>
      <button
        type="button"
        onClick={onStartNew}
        className="min-h-[56px] w-full rounded-xl border-2 border-emerald-950 bg-emerald-800 px-4 py-3 text-xl font-bold text-white"
      >
        {lang.ui.summary.startNew}
      </button>
    </section>
  );
}
