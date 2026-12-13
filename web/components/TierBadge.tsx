import type { Tier } from "@/lib/tiers";

/**
 * A tier as a solid emblem with the letter in dark ink, one soft colour per tier:
 * gold for S+, green for S, teal blue for A, orange for B, light red for C, dark red for D.
 * Four shapes, compared on /tier-lab: "shield" (default, our own drawing: flat top, pointed base), "medal", "hex", "tile".
 * No hooks: usable from server and client components.
 */
export type TierBadgeStyle = "medal" | "hex" | "shield" | "tile";

const TONE: Record<Tier, { fill: string; edge: string; ink: string }> = {
  // One colour per tier, from best to worst: gold, green, teal blue, orange, light red, dark red. No greys.
  "S+": { fill: "#f0d06c", edge: "#a98a32", ink: "#2b1d04" },
  S: { fill: "#9ed48a", edge: "#4f8443", ink: "#12220e" },
  A: { fill: "#7cc3d6", edge: "#3b7686", ink: "#0b2027" },
  B: { fill: "#e9975a", edge: "#8d5222", ink: "#2a1505" },
  C: { fill: "#ee8389", edge: "#96414a", ink: "#2c0a0e" },
  D: { fill: "#a3323f", edge: "#5c151f", ink: "#fde8ea" },
};

/** The tier's own colour, for accents beside a badge. */
export const tierColor = (tier: Tier) => TONE[tier].fill;

const SHAPE: Record<Exclude<TierBadgeStyle, "medal">, string> = {
  hex: "M16 1.5 28.6 8.75v14.5L16 30.5 3.4 23.25V8.75Z",
  shield: "M7.5 2.5h17a3.5 3.5 0 0 1 3.500 3.500v11.200a3.500 3.500 0 0 1-1.700 3L17.800 29.500a3.500 3.500 0 0 1-3.600 0L5.700 20.200a3.500 3.500 0 0 1-1.700-3V6a3.500 3.500 0 0 1 3.500-3.500Z",
  tile: "M8 2h16a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Z",
};

export function TierBadge({ tier, size = 28, variant = "shield", className = "" }: { tier: Tier; size?: number; variant?: TierBadgeStyle; className?: string }) {
  const c = TONE[tier];
  const plus = tier === "S+";
  return (
    <span role="img" aria-label={`Tier ${tier}`} className={`shrink-0 ${className}`}
      // S+ is drawn like every other tier: flat gold, no shine, no glow. Only its two characters are set a touch smaller to fit the ring.
      style={{ position: "relative", display: "inline-grid", placeItems: "center", width: size, height: size, flexShrink: 0 }}>
      <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden style={{ position: "absolute", inset: 0 }}>
        {variant === "medal" ? (
          <>
            <circle cx="16" cy="16" r="15" fill={c.fill} stroke={c.edge} strokeWidth="1.5" />
            <circle cx="16" cy="16" r="11.6" fill="none" stroke={c.edge} strokeOpacity=".55" strokeWidth="1" />
          </>
        ) : (
          <>
            <path d={SHAPE[variant]} fill={c.fill} stroke={c.edge} strokeWidth="1.5" strokeLinejoin="round" />
            <path d={SHAPE[variant]} fill="none" stroke={c.edge} strokeOpacity=".5" strokeWidth="1" transform="translate(16 16) scale(.78) translate(-16 -16)" strokeLinejoin="round" />
          </>
        )}
      </svg>
      {/* The letter as HTML text, so it uses the site font (Inter, extra bold) like every other label. */}
      <span className="font-sans"
        style={{ position: "relative", color: c.ink, fontSize: size * (plus ? 0.39 : 0.42), fontWeight: 800, lineHeight: 1, letterSpacing: plus ? "-0.07em" : "-0.03em", transform: variant === "shield" ? `translateY(${-size * 0.1}px)` : undefined }}>
        {tier}
      </span>
    </span>
  );
}
