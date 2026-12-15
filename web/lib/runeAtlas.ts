import "server-only";
import tree from "@/data/rune-tree.json";
import usage from "@/data/rune-usage.json";
import { rune } from "@/lib/dd";
import type { Lang } from "@/lib/i18n";
import { RUNE_TREES } from "@/lib/runeTrees";

/** Data of the rune pages (/runes, /rune/[id]), written by scripts/rune-pages.mjs. */
const LONG = (tree as unknown as { long: Record<Lang, Record<string, string>> }).long;
type Use = { g: number; w: number; of: number; users: number; by: [champ: string, role: string, games: number, wins: number, roleGames: number][] };
const USE = usage as unknown as { patch: string; games: number; minRole: number; runes: Record<string, Use> };
export const runeData = { patch: USE.patch, games: USE.games, minRole: USE.minRole };

/** The five trees in the game's order, with the colour each one wears on the page and Riot's one-line pitch. */
export const TREES: { id: number; color: string; pitch: Record<Lang, string> }[] = [
  { id: 8000, color: "#d6b56a", pitch: { en: "Improved attacks and sustained damage", fr: "Attaques améliorées et dégâts soutenus" } },
  { id: 8100, color: "#e2584f", pitch: { en: "Burst damage and target access", fr: "Dégâts en rafale et accès aux cibles" } },
  { id: 8200, color: "#9aa7f7", pitch: { en: "Empowered abilities and resource manipulation", fr: "Sorts renforcés et gestion des ressources" } },
  { id: 8400, color: "#8ed27c", pitch: { en: "Durability and crowd control", fr: "Résistance et contrôle de foule" } },
  { id: 8300, color: "#55c1cb", pitch: { en: "Creative tools and rule bending", fr: "Outils créatifs et règles contournées" } },
];
const WHERE = new Map<number, { tree: number; row: number }>();
for (const [t, rows] of Object.entries(RUNE_TREES)) rows.forEach((ids, row) => ids.forEach((id) => WHERE.set(id, { tree: +t, row })));
export const allRuneIds = [...WHERE.keys()];
export const rowsOf = (treeId: number) => RUNE_TREES[treeId];

export function useOf(id: number) {
  const u = USE.runes[id];
  return u ? { games: u.g, share: u.g / u.of, wr: u.g ? u.w / u.g : 0, users: u.users, by: u.by.map(([champ, role, g, w, rg]) => ({ champ, role, share: g / rg, wr: g ? w / g : 0, games: g })) } : { games: 0, share: 0, wr: 0, users: 0, by: [] };
}
/** The most taken keystone of a tree (the page opens on it when a tree is asked for, not a rune). */
const topKeystone = (treeId: number) => [...RUNE_TREES[treeId][0]].sort((a, b) => useOf(b).games - useOf(a).games)[0];
/** A rune id, a tree id or nothing → the rune the page shows, or null when the id is unknown. */
export function resolveRune(id?: number) {
  if (id === undefined) return topKeystone(8000);
  if (RUNE_TREES[id]) return topKeystone(id);
  return WHERE.has(id) ? id : null;
}
export function runeInfo(id: number, lang: Lang) {
  const w = WHERE.get(id)!, r = rune(id, lang)!;
  const t = TREES.find((x) => x.id === w.tree)!;
  return { id, name: r.name, short: r.desc ?? "", long: LONG[lang]?.[id] || LONG.en[id] || r.desc || "", tree: t, treeName: rune(t.id, lang)!.name, row: w.row, mates: RUNE_TREES[w.tree][w.row] };
}
