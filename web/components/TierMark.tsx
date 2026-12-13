/** One colour per ranked tier, shared by the small tier marks and the LP curve. */
export const TIER_MARK: Record<string, string> = {
  iron: "#8a8784", bronze: "#c98a5c", silver: "#d5dae3", gold: "#f2c94c", platinum: "#2fb3de", emerald: "#3ed083",
  diamond: "#86b1ff", master: "#cf8bff", grandmaster: "#ff7a7a", challenger: "#ffe08a", unranked: "#7d858c",
};
/**
 * The small mark for a ranked tier (Riot's mini crest; our own drawing for an unranked player), used wherever a rank is named in small (the big emblem stays Riot's art):
 * an orb between two wings that rise to a point, a fang under each, in the tier's colour. Drawn in a 20×16 box; `TierShape` is the bare
 * drawing, for use inside another SVG.
 */
const WING = "M8.900 11.300C6.300 10.900 3.700 8.900 2.700 5.300 2.300 3.700 2.400 2.100 3 .800 3.700 3 5.100 4.700 7.100 5.500 6.500 6.600 6.400 7.900 6.900 9L5.500 9.100 7.500 10.400 7 14 9.300 11.700z";
export function TierShape({ tier }: { tier: string }) {
  const c = TIER_MARK[tier.toLowerCase()] ?? TIER_MARK.unranked;
  return (
    <g fill={c}>
      <path d={WING} />
      <path d={WING} transform="translate(20 0) scale(-1 1)" />
      <circle cx="10" cy="7.600" r="2.700" />
    </g>
  );
}

// Riot's mini crests (public/rank-mini, the same ones the LP curve draws) come in different boxes: each is shown at its own
// box size times one scale, so they all read the same size.
const MINI_BOX: Record<string, [number, number]> = { iron: [17, 12], bronze: [18, 12], silver: [18, 12], gold: [17, 13], platinum: [20, 20], emerald: [20, 20], diamond: [20, 20], master: [17, 15], grandmaster: [17, 15], challenger: [17, 15] };
// Where the drawing really sits inside each box (x, y, width, height, measured on the files): platinum, emerald and diamond
// have empty room above and below. The crest is centred on its drawing, not on its box, so it lines up with the text beside it.
const MINI_INK: Record<string, [number, number, number, number]> = {
  iron: [0.97, 0, 16.03, 11.31], bronze: [0.97, 0.07, 16.05, 11.25], silver: [0.97, 0.07, 16.05, 11.25], gold: [0, 0.15, 16.03, 12.66],
  platinum: [1.95, 3.15, 16.1, 12.81], emerald: [1.95, 3.07, 16.1, 12.81], diamond: [0.97, 3, 18.05, 12.88],
  master: [0.97, 0, 16.03, 14.98], grandmaster: [0.97, 0, 16.03, 14.98], challenger: [0.97, 0, 16.03, 14.98],
};

export function TierMark({ tier, size = 16, className, style }: { tier: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const t = tier.toLowerCase();
  if (!MINI_BOX[t]) return <svg aria-hidden viewBox="0 0 20 16" width={size * 1.25} height={size} className={className} style={{ flex: "none", ...style }}><TierShape tier={tier} /></svg>;
  const [w, h] = MINI_BOX[t], [ix, iy, iw, ih] = MINI_INK[t], k = (size * 1.15) / 13;
  const W = size * 1.35, H = size * 1.15;
  return (
    <span aria-hidden className={className} style={{ position: "relative", display: "inline-block", flex: "none", width: W, height: H, verticalAlign: "middle", ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/rank-mini/${t}.svg`} alt="" width={w * k} height={h * k}
        style={{ position: "absolute", left: W / 2 - (ix + iw / 2) * k, top: H / 2 - (iy + ih / 2) * k, width: w * k, height: h * k, maxWidth: "none" }} />
    </span>
  );
}
