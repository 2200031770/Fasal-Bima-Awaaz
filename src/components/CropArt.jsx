/** Abstract wheat line art (no people). Sways gently; stops when the phone asks for reduced motion. */
export default function CropArt({ className = '' }) {
  const stalk = (x, delay) => (
    <g className="crop-sway" style={{ animationDelay: `${delay}ms`, transformOrigin: `${x}px 76px` }}>
      <path d={`M${x} 76 V30`} />
      <path d={`M${x} 30 c-7 -3 -9 -10 -8 -16 c7 2 10 8 8 16 z`} />
      <path d={`M${x} 30 c7 -3 9 -10 8 -16 c-7 2 -10 8 -8 16 z`} />
      <path d={`M${x} 46 c-7 -2 -10 -8 -9 -13 c7 1 10 6 9 13 z`} />
      <path d={`M${x} 46 c7 -2 10 -8 9 -13 c-7 1 -10 6 -9 13 z`} />
      <path d={`M${x} 62 c-6 -2 -9 -7 -8 -11 c6 1 9 5 8 11 z`} />
      <path d={`M${x} 62 c6 -2 9 -7 8 -11 c-6 1 -9 5 -8 11 z`} />
    </g>
  );
  return (
    <svg
      viewBox="0 0 120 84"
      aria-hidden="true"
      focusable="false"
      className={`crop-art ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {stalk(30, 0)}
      {stalk(60, 300)}
      {stalk(90, 600)}
      <path d="M8 78 H112" />
    </svg>
  );
}
