import "server-only";
import usage from "@/data/spell-usage.json";
import { spell } from "@/lib/dd";
import type { Lang } from "@/lib/i18n";

/** Data of the summoner spell pages (/spells, /spell/[slug]), written by scripts/spell-pages.mjs. */
type Use = { g: number; w: number; users: number; with: Record<string, number>; by: [champ: string, role: string, games: number, wins: number, roleGames: number][] };
const USE = usage as unknown as { patch: string; games: number; minRole: number; spells: Record<string, Use> };
export const spellData = { patch: USE.patch, games: USE.games, minRole: USE.minRole };

/** The nine spells of Summoner's Rift, most taken first, each with the colour it wears on the page. */
const COLOR: Record<number, string> = { 4: "#f0d65c", 14: "#f0743e", 12: "#b384f2", 11: "#f0a23c", 21: "#e9c874", 7: "#74d98f", 3: "#d9a468", 6: "#7fb9f2", 1: "#7fdede" };
export const SPELL_IDS = Object.keys(COLOR).map(Number).filter((id) => spell(id)).sort((a, b) => (USE.spells[b]?.g ?? 0) - (USE.spells[a]?.g ?? 0));
/** "flash", "ignite": the English name, lower case. The page also answers to the game's own id ("dot", "haste"), which the icons link with. */
export const spellSlug = (id: number) => (spell(id)?.name ?? String(id)).toLowerCase().replace(/[^a-z]/g, "");
export function resolveSpell(slug?: string) {
  if (!slug) return SPELL_IDS[0];
  const k = slug.toLowerCase();
  return SPELL_IDS.find((id) => spellSlug(id) === k || spell(id)!.id.replace(/^Summoner/, "").toLowerCase() === k) ?? null;
}
export function spellInfo(id: number, lang: Lang) {
  const s = spell(id, lang)!, u = USE.spells[id];
  return {
    id, icon: s.id, name: s.name, desc: s.desc, cd: s.cd, color: COLOR[id], slug: spellSlug(id),
    games: u?.g ?? 0, share: u ? u.g / USE.games : 0, wr: u?.g ? u.w / u.g : 0, users: u?.users ?? 0,
    mates: Object.entries(u?.with ?? {}).map(([m, g]) => ({ id: +m, share: g / (u?.g || 1) })).sort((a, b) => b.share - a.share),
    by: (u?.by ?? []).map(([champ, role, g, w, rg]) => ({ champ, role, share: g / rg, wr: g ? w / g : 0 })),
  };
}
