/**
 * thebuild.gg marks. Flat letterforms in the brand gradient, drawn once across the whole mark
 * (userSpaceOnUse) so every piece reads as one object. Gold only where a single point matters.
 */

type P = { className?: string; id?: string };

const Grad = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="4" y1="30" x2="28" y2="2">
      <stop stopColor="#2f8a4f" />
      <stop offset=".55" stopColor="#5db35f" />
      <stop offset="1" stopColor="#b6dc78" />
    </linearGradient>
    <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
      <stop stopColor="#ffe7a3" />
      <stop offset="1" stopColor="#ffb21e" />
    </linearGradient>
  </defs>
);

/**
 * TB — The Build. The T's crossbar over a shared stem; the B's two bowls are two horizontal
 * bars of a chart, the lower one longer. Reads as a monogram first, as stats second.
 */
export function TbMark({ className = "size-7", id = "tb-d" }: P) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`mark mark-tb shrink-0 ${className}`}>
      <Grad id={id} />
      <g fill={`url(#${id})`}>
        {/* The T in the brand green, the B's two bowls in white: same shapes, only the colours differ. */}
        <rect x="3" y="3" width="18" height="5" rx="1.5" />
        <rect x="8.5" y="3" width="5" height="26" rx="1.5" />
        <path className="bar" d="M15 10H21a4 4 0 0 1 0 8H15Z" fill="#f4f6f2" />
        <path className="bar" d="M15 19.5H23.25a4.75 4.75 0 0 1 0 9.5H15Z" fill="#f4f6f2" />
      </g>
    </svg>
  );
}

/** B as a bar chart: a vertical axis and two horizontal bars, the lower one longer. */
export function BarB({ className = "size-7", id = "tb-a" }: P) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`mark mark-tb shrink-0 ${className}`}>
      <Grad id={id} />
      <g fill={`url(#${id})`}>
        <rect x="5" y="4" width="5" height="24" rx="1.5" />
        <path className="bar" d="M11.75 4H19.5a5.25 5.25 0 0 1 0 10.5H11.75Z" />
        <path className="bar" d="M11.75 16.25H21.5a5.875 5.875 0 0 1 0 11.75H11.75Z" />
      </g>
    </svg>
  );
}

/** T as a trend: the crossbar rises left to right toward one gold data point. */
export function TrendT({ className = "size-7", id = "tb-b" }: P) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`mark shrink-0 ${className}`}>
      <Grad id={id} />
      <path fill={`url(#${id})`} d="M4 10.5 23 6v5.5L4 16Z" />
      <rect fill={`url(#${id})`} x="11" y="12" width="5.5" height="16" rx="1.5" />
      <circle cx="27" cy="5.2" r="2.6" fill={`url(#${id}-gold)`} />
    </svg>
  );
}

/** b as a gauge: the bowl is the site's win-rate ring, partly filled. The small tick is the t. */
export function GaugeB({ className = "size-7", id = "tb-c" }: P) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`mark shrink-0 ${className}`}>
      <Grad id={id} />
      <rect fill={`url(#${id})`} x="8" y="3" width="5" height="26" rx="1.5" />
      <rect fill={`url(#${id})`} x="3.5" y="9" width="4" height="4.5" rx="1" />
      <circle cx="19.5" cy="21.5" r="5.75" fill="none" stroke={`url(#${id})`} strokeWidth="4.5" opacity=".35" />
      <path d="M13.75 21.5A5.75 5.75 0 1 1 22.4 26.5" fill="none" stroke={`url(#${id})`} strokeWidth="4.5" />
    </svg>
  );
}
