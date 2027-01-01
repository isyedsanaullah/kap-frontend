const RIBBON_PATHS = [
  'M -24 510 L 82 504 C 114 502, 130 486, 146 450 C 188 356, 250 192, 294 88 C 308 54, 324 36, 358 34 L 414 32',
  'M -24 548 L 106 542 C 138 540, 154 524, 170 488 C 212 394, 274 230, 318 126 C 332 92, 348 74, 382 72 L 414 70',
  'M -24 586 L 130 580 C 162 578, 178 562, 194 526 C 236 432, 298 268, 342 164 C 356 130, 372 112, 404 110 L 414 108',
];

const DEFAULT_GRADIENTS = [
  ['var(--mbg-l1-a)', 'var(--mbg-l1-b)', 'var(--mbg-l1-c)'],
  ['var(--mbg-l2-a)', 'var(--mbg-l2-b)', 'var(--mbg-l2-c)'],
  ['var(--mbg-l3-a)', 'var(--mbg-l3-b)', 'var(--mbg-l3-c)'],
];

/**
 * Full-viewport sweeping 3-line background SVG for Phone Home.
 * Each line uses a single solid stroke painted with its own smooth light multi-color
 * linear gradient, driven by editable CSS variables (--mbg-l{1..3}-{a..c}) or `gradients` prop.
 */
export default function MobileHomeBg({ gradients = DEFAULT_GRADIENTS }) {
  return (
    <div className="mhome-bg" aria-hidden="true">
      <svg
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          {RIBBON_PATHS.map((_, idx) => {
            const stops = gradients[idx] || DEFAULT_GRADIENTS[idx];
            return (
              <linearGradient
                key={idx}
                id={`mbg-grad-${idx}`}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="620"
                x2="390"
                y2="30"
              >
                <stop offset="0%" style={{ stopColor: stops[0] }} />
                <stop offset="50%" style={{ stopColor: stops[1] }} />
                <stop offset="100%" style={{ stopColor: stops[2] }} />
              </linearGradient>
            );
          })}
        </defs>

        {RIBBON_PATHS.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={`url(#mbg-grad-${idx})`}
            style={{
              strokeWidth: 'var(--mbg-stroke-width, 24)',
              strokeOpacity: 'var(--mbg-line-opacity, 0.38)',
            }}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  );
}
