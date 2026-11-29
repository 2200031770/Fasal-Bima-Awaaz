/**
 * Shows a number filling up digit by digit while the farmer speaks it.
 * Works without reading: the boxes fill, and the next empty box pulses while listening.
 */
export default function DigitBoxes({ count, digits, active }) {
  const chars = String(digits || '').slice(0, count).split('');
  const boxes = Array.from({ length: count }, (_, i) => chars[i] ?? '');
  const groups = [];
  for (let i = 0; i < boxes.length; i += 5) groups.push(boxes.slice(i, i + 5));
  const nextIndex = chars.length;

  return (
    <div
      role="img"
      aria-label={chars.join(' ') || '—'}
      className="flex flex-wrap justify-center gap-x-4 gap-y-2 py-1"
    >
      {groups.map((group, gi) => (
        <div key={gi} className="flex gap-1">
          {group.map((d, i) => {
            const index = gi * 5 + i;
            const filled = d !== '';
            const isNext = active && index === nextIndex;
            return (
              <span
                key={index}
                className={`flex h-14 w-8 items-center justify-center rounded-lg border-2 text-3xl font-extrabold ${
                  filled
                    ? 'border-[#1F7A4D] bg-[#1F7A4D]/10 text-[#17231C]'
                    : isNext
                    ? 'animate-pulse border-[#F5B700] bg-[#F5B700]/15'
                    : 'border-stone-300 bg-white'
                }`}
              >
                {d}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
