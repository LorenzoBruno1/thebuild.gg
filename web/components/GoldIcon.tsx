/**
 * Gold, as the game draws it: one solid coin resting on a second one seen as a ring, in a single flat dark gold. Always
 * placed before the amount, never the word "gold" or "PO". Drawn as SVG so it stays sharp at every size. No hooks:
 * usable from server and client components.
 */
export function GoldIcon({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 22 18" width={(size * 22) / 18} height={size} aria-hidden className={`shrink-0 ${className}`}>
      {/* The ring below and to the left, then the solid coin over its top right. */}
      <ellipse cx="8.1" cy="11.7" rx="6.3" ry="4.5" fill="none" stroke="#a37d38" strokeWidth="2.7" transform="rotate(-8 8.1 11.7)" />
      <ellipse cx="13.3" cy="7.1" rx="7.3" ry="5.7" fill="#a37d38" transform="rotate(-8 13.3 7.1)" />
    </svg>
  );
}

/** An amount of gold: the coins, then the number. */
export function Coins({ value, size = 14, className = "" }: { value: string | number; size?: number; className?: string }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap tabular-nums ${className}`}><GoldIcon size={size} />{value}</span>;
}
