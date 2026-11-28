export default function Banner({ tone = 'info', children, live = false }) {
  const styles = {
    disclaimer: 'border-amber-800 bg-amber-100 text-stone-950 font-semibold',
    warning: 'border-amber-700 bg-amber-50 text-amber-950 font-medium',
    error: 'border-red-800 bg-red-50 text-red-950 font-semibold',
    demo: 'border-sky-800 bg-sky-100 text-sky-950 font-bold',
    info: 'border-stone-400 bg-stone-100 text-stone-900',
  };

  return (
    <div
      role={live ? 'status' : 'note'}
      aria-live={live ? 'polite' : undefined}
      className={`w-full rounded-xl border-2 px-4 py-3 text-xl leading-snug ${styles[tone] || styles.info}`}
    >
      {children}
    </div>
  );
}
