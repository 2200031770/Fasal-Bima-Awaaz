export default function App() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-between bg-stone-50 px-4 py-6 text-stone-950">
      <section className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight text-emerald-900">
          Fasal Bima Awaaz
        </h1>
        <p className="text-xl leading-relaxed text-stone-800">
          A voice-first helper that prepares your PMFBY 72-hour crop damage report.
        </p>
      </section>
      <footer
        role="note"
        className="mt-8 rounded-xl border-2 border-amber-700 bg-amber-50 p-4 text-xl font-semibold text-amber-950"
      >
        This is a guide. It does not file your claim and is not an official insurance app.
      </footer>
    </main>
  );
}
