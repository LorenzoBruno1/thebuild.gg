import data from "@/data/challenges.json";
import type { Lang } from "./i18n";
import type { PlayerChallenges } from "./riot";

// League "challenges" (the tokens of the client's identity screen), from data/challenges.json (scripts/challenges.mjs).

export type Level = "NONE" | "IRON" | "BRONZE" | "SILVER" | "GOLD" | "PLATINUM" | "DIAMOND" | "MASTER" | "GRANDMASTER" | "CHALLENGER";
type Text = { name: string; desc: string; short: string };
export type Challenge = {
  id: number; en: Text; fr: Text; parent: number | null; category: number; source: string;
  leaderboard: boolean; reverse: boolean; retired: boolean; queues: number[];
  levels: { level: Level; value: number; players?: number; title?: { id: number; en: string; fr: string } }[];
  icons: string[];
};
const db = data as unknown as { updated: string; challenges: Record<string, Challenge>; titles: Record<string, { en: string; fr: string; kind: string }> };

export const LEVELS: Level[] = ["NONE", "IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER"];
export const levelRank = (l: string) => Math.max(0, LEVELS.indexOf(l as Level));
/** The five categories of the client, in its order (0 is Crystal, the total). */
export const CATEGORIES = [1, 2, 3, 4, 5] as const;
export const LEVEL_COLOR: Record<Level, string> = {
  NONE: "#5b6079", IRON: "#9a9795", BRONZE: "#c98a5c", SILVER: "#b4c4d4", GOLD: "#e6b94f", PLATINUM: "#4fc8bd",
  DIAMOND: "#86b1ff", MASTER: "#cf8bff", GRANDMASTER: "#ff6b6b", CHALLENGER: "#ffd54a",
};
const LEVEL_NAME: Record<Lang, Record<Level, string>> = {
  en: { NONE: "Locked", IRON: "Iron", BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", PLATINUM: "Platinum", DIAMOND: "Diamond", MASTER: "Master", GRANDMASTER: "Grandmaster", CHALLENGER: "Challenger" },
  fr: { NONE: "Verrouillé", IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", DIAMOND: "Diamant", MASTER: "Maître", GRANDMASTER: "Grand maître", CHALLENGER: "Challenger" },
};
export const levelName = (l: string, lang: Lang) => LEVEL_NAME[lang][(LEVELS.includes(l as Level) ? l : "NONE") as Level];

export const challenge = (id: number | string): Challenge | undefined => db.challenges[String(id)];
export const challengeText = (c: Challenge, lang: Lang) => c[lang];
export const titleName = (id: string | number | undefined, lang: Lang) => (id != null && id !== "" ? db.titles[String(id)]?.[lang] : undefined);

/** Token picture at a level. Locked tokens use the Iron art (shown greyed). */
export function tokenIcon(c: Challenge, level: string) {
  const want = level === "NONE" ? "iron" : level.toLowerCase();
  const l = c.icons.includes(want) ? want : c.icons[0] ?? "iron";
  return `https://raw.communitydragon.org/latest/game/assets/challenges/config/${c.id}/tokens/${l}.png`;
}

/** Every picture of a token, the wanted level first: a fallback list for the few missing files. */
export function tokenIcons(c: Challenge, level: string) {
  const first = tokenIcon(c, level);
  return [first, ...c.icons.map((l) => `https://raw.communitydragon.org/latest/game/assets/challenges/config/${c.id}/tokens/${l}.png`).filter((u) => u !== first).reverse()];
}

/** The levels a player can still reach on a challenge, the next one first. */
export function nextLevel(c: Challenge, level: string) {
  return c.levels.find((l) => levelRank(l.level) > levelRank(level));
}

export type Owned = PlayerChallenges["challenges"][number] & { c: Challenge };
/** The player's challenges joined with their definition: real challenges only (not the category totals or groups). */
export function owned(p: PlayerChallenges): Owned[] {
  const groups = new Set(Object.values(db.challenges).flatMap((c) => (c.parent != null ? [c.parent] : [])));
  return p.challenges.flatMap((x) => {
    const c = challenge(x.challengeId);
    return c && !groups.has(c.id) && c.id > 5 ? [{ ...x, c }] : [];
  });
}
/** Every challenge that can be collected (not a category or a group), for the locked ones the player has never touched. */
export function allChallenges(): Challenge[] {
  const groups = new Set(Object.values(db.challenges).flatMap((c) => (c.parent != null ? [c.parent] : [])));
  return Object.values(db.challenges).filter((c) => !groups.has(c.id) && c.id > 5 && c.levels.length > 0);
}
