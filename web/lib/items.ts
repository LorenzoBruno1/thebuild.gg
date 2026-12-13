import "server-only";
import data from "@/data/items.json";
import { championById, compModel, item as ddItem, profiles } from "./dd";
import type { Lang } from "./i18n";

/** Built by scripts/items.mjs: recipe from Data Dragon, measured use from our builds, French texts. */
type Text = { name: string; plaintext: string; stats: string[]; effects: { kind: string; name: string; text: string }[] };
export type ItemInfo = {
  from: number[]; into: number[]; tags: string[];
  games: number; winRate: number | null;
  champions: { id: string; role: string; games: number; winRate: number; share: number }[];
  /** Comp-model slopes: how each trait of the teams moves the purchase of this item (+ more often, - less often). */
  drivers: { feature: string; w: number }[];
  fr?: Text;
};
const items = (data as unknown as { items: Record<string, ItemInfo> }).items;

export const itemInfo = (id: number): ItemInfo | undefined => items[id];
export const allItemIds = () => Object.keys(items).map(Number);

/** Name, stats and effects in the reader's language (Data Dragon en_US / fr_FR). */
export function itemText(id: number, lang: Lang): Text | undefined {
  const en = ddItem(id);
  if (!en) return undefined;
  return lang === "fr" && items[id]?.fr ? items[id].fr : { name: en.name, plaintext: en.plaintext, stats: en.stats, effects: en.effects };
}

/** A finished item: no further upgrade and not a consumable or trinket. */
export const isFinished = (id: number) => {
  const i = items[id];
  return !!i && !i.into.length && (ddItem(id)?.gold ?? 0) >= 900 && !i.tags.some((t) => t === "Consumable" || t === "Trinket");
};

/** Hand-written guides (data/item-guides.json), sourced. Absent for most items. */
type Guide = { role: string; summary: string; strongVs: string[]; broken: string; avoid: string; tips: string[] };
export type ItemGuide = { sources: { title: string; url: string }[] } & Record<Lang, Guide>;
export async function itemGuide(id: number): Promise<ItemGuide | undefined> {
  try {
    return ((await import("@/data/item-guides.json")).default as unknown as Record<string, ItemGuide>)[id];
  } catch {
    return undefined;
  }
}

const TAG_OF: Record<string, string> = { healers: "Healer", tanks: "Tank", assassins: "Assassin", heavyCC: "HeavyCC" };
const ranged = new Set(compModel.ranged.map(String));

/** Well-known champions that carry a trait: the most played first. For enemyAPShare, `more` means magic damage dealers, else physical. */
export function championsWith(feature: string, more: boolean, n = 6): string[] {
  const all = Object.entries(profiles).filter(([, p]) => p) as [string, NonNullable<(typeof profiles)[string]> & { n?: number }][];
  let pick: string[] = [];
  if (feature === "enemyAPShare") pick = all.filter(([, p]) => (more ? p.apShare >= 0.7 : p.apShare <= 0.3)).map(([id]) => id);
  else if (feature === "ranged") {
    pick = all.map(([id]) => id).filter((id) => ranged.has(championById(id)?.key ?? "") === more);
  } else if (TAG_OF[feature] && more) pick = all.filter(([, p]) => p.tags.includes(TAG_OF[feature])).map(([id]) => id);
  const games = (id: string) => (profiles[id] as { n?: number } | undefined)?.n ?? 0;
  return pick.sort((a, b) => games(b) - games(a)).slice(0, n);
}
