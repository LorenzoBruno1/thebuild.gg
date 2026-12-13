// Shared with the browser: no data, no secrets.
export type Tier = "S+" | "S" | "A" | "B" | "C" | "D";
export const TIERS: Tier[] = ["S+", "S", "A", "B", "C", "D"];
export type TierRole = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
export const TIER_ROLES: { id: TierRole; label: string; slug: string }[] = [
  { id: "TOP", label: "Top", slug: "top" },
  { id: "JUNGLE", label: "Jungle", slug: "jungle" },
  { id: "MIDDLE", label: "Mid", slug: "mid" },
  { id: "BOTTOM", label: "Bot", slug: "bot" },
  { id: "UTILITY", label: "Support", slug: "support" },
];

export const roleBySlug = (slug?: string) => TIER_ROLES.find((r) => r.slug === slug);

/** Text colour and badge style per tier: one green scale from the top down, neutral in the middle, a muted red at the bottom. */
export const TIER_STYLE: Record<Tier, string> = {
  "S+": "bg-accent/25 text-accent-hi ring-1 ring-accent/50",
  S: "bg-accent/10 text-accent ring-1 ring-accent/25",
  A: "bg-label/10 text-label ring-1 ring-label/35",
  B: "bg-white/[0.08] text-ink/80 ring-1 ring-white/20",
  C: "bg-white/[0.06] text-mute ring-1 ring-white/15",
  D: "bg-enemy/10 text-enemy ring-1 ring-enemy/35",
};

/** Tier as a coloured letter, without a box: same colour scale as TIER_STYLE. */
export const TIER_TEXT: Record<Tier, string> = {
  "S+": "text-accent-hi", S: "text-accent", A: "text-label", B: "text-ink/75", C: "text-mute", D: "text-enemy/70",
};
