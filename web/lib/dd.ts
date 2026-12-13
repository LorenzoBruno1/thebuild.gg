import "server-only";
import dd from "@/data/ddragon.json";
import priors from "@/data/roles.json";
import model from "@/data/builds/_comp_model.json";
import profs from "@/data/builds/_profiles.json";
import gankData from "@/data/builds/_junglers.json";
import sheets from "@/data/sheets.json";
import sheetsFr from "@/data/sheets.fr.json";
import ddFr from "@/data/ddragon-fr.json";
import type { Lang } from "./i18n";
import type { CompModel, Ganks, Profiles } from "./plan";
import type { ChampInfo, ChampionBuild } from "./recommend";
import type { RolePriors } from "./roles";

export const ddVersion = dd.version;
export const rolePriors = priors as RolePriors;
type Champ = ChampInfo & { partype: string };
const champs = dd.champions as unknown as Record<string, Omit<Champ, "key">>;

export const championByKey = (key: number | string): Champ | null => {
  const c = champs[String(key)];
  return c ? { key: String(key), ...c } : null;
};
const byId = new Map(Object.entries(champs).map(([key, c]) => [c.id.toLowerCase(), { key, ...c }]));
export const championById = (id: string): Champ | null => byId.get(id.toLowerCase()) ?? null;
export const allChampions = () =>
  [...byId.values()].map((c) => ({ id: c.id, name: c.name })).sort((a, b) => a.name.localeCompare(b.name));

export type Item = { name: string; gold: number; plaintext: string; stats: string[]; effects: { kind: string; name: string; text: string }[] };
export const item = (id: number): Item | undefined => (dd.items as unknown as Record<string, Item>)[id];
const itemIds = new Map<string, number>();
for (const id of Object.keys(dd.items).map(Number).sort((a, b) => a - b)) { const n = item(id)!.name; if (!itemIds.has(n)) itemIds.set(n, id); }
/** Item id for an English Data Dragon name (the Summoner's Rift one when other modes reuse the name). */
export const itemIdByName = (name: string) => itemIds.get(name);
/** True for items that apply Grievous Wounds (anti-heal). */
export const antiHeal = (id: number) => !!item(id)?.effects.some((e) => /Wounds/.test(e.text));
type Named = { name: string; desc?: string };
const fr = ddFr as unknown as { runes: Record<string, Named>; styles: Record<string, Named>; spells: Record<string, Named>; abilities: Record<string, Named[]> };
/** Name and text in the reader's language: Riot's fr_FR Data Dragon over the English entry. */
const local = <T extends Named>(en: T | undefined, tr: Named | undefined, lang: Lang): T | undefined =>
  en && lang === "fr" && tr ? { ...en, name: tr.name, ...(tr.desc !== undefined && { desc: tr.desc }) } : en;
export const rune = (id: number, lang: Lang = "en"): { name: string; desc?: string } | undefined =>
  local((dd.runes as Record<string, { name: string; desc: string }>)[id], fr.runes[id], lang) ?? local((dd.styles as Record<string, { name: string }>)[id], fr.styles[id], lang);
export const spell = (id: number, lang: Lang = "en") => local((dd.spells as Record<string, { id: string; name: string; desc: string; cd: string }>)[id], fr.spells[id], lang);
/** Q, W, E, R of a champion (Data Dragon id), in that order. */
export const abilities = (championId: string, lang: Lang = "en") =>
  ((dd.abilities as Record<string, { name: string; desc: string; cd: string }[]>)[championId] ?? []).map((a, i) => local(a, fr.abilities[championId]?.[i], lang)!);

// Stat shards are not in Data Dragon.
const SHARDS: Record<Lang, Record<number, string>> = {
  en: {
    5001: "Health scaling", 5005: "Attack speed", 5007: "Ability haste", 5008: "Adaptive force",
    5010: "Move speed", 5011: "Health", 5013: "Tenacity & slow resist",
  },
  fr: {
    5001: "PV croissants", 5005: "Vitesse d'attaque", 5007: "Accélération de compétence", 5008: "Force adaptative",
    5010: "Vitesse de déplacement", 5011: "PV", 5013: "Ténacité et résistance aux ralentissements",
  },
};
export const shard = (id: number, lang: Lang = "en") => SHARDS[lang][id] ?? (lang === "fr" ? `Fragment ${id}` : `Shard ${id}`);

/** Build data for a champion, or null while the data session has not produced it. */
export async function loadBuild(championId: string): Promise<ChampionBuild | null> {
  try {
    return (await import(`@/data/builds/${championId}.json`)).default as ChampionBuild;
  } catch {
    return null;
  }
}

export const compModel = model as unknown as CompModel;
export const profiles = profs as unknown as Profiles;

const OFFENSE = /Attack Damage|Ability Power|Attack Speed|Critical|Lethality|Penetration/;
const DEFENSE = /Health|Armor|Magic Resist|Heal and Shield|Regen|Tenacity/;
/** 0..1: share of an item's stat lines that are damage. 0.5 when it has neither (plain boots, wards). */
export function offense(id: number): number {
  const stats = item(id)?.stats ?? [];
  const off = stats.filter((s) => OFFENSE.test(s)).length;
  const def = stats.filter((s) => !OFFENSE.test(s) && DEFENSE.test(s)).length;
  return off + def ? off / (off + def) : 0.5;
}

/** Measured first lane kills of a jungler, overall and per keystone. */
export const gankProfile = (championId: string) => (gankData as unknown as Record<string, Ganks>)[championId];

/** True for champions with an attack range of 350 or more (same list as the comp model). */
const rangedKeys = new Set(compModel.ranged.map(String));
export const isRanged = (championId: string) => rangedKeys.has(championById(championId)?.key ?? "");

/** Editorial "how to play against" notes per champion (data/sheets.json). Ratings are 1 to 5. */
export type Sheet = { kind: string; danger: string; when: string; notes: string[]; jungle?: string; early: number; kill: number; scaling: number };
export const sheet = (championId: string, lang: Lang = "en"): Sheet | undefined =>
  (lang === "fr" ? (sheetsFr as unknown as Record<string, Sheet>)[championId] : undefined) ?? (sheets as Record<string, Sheet>)[championId];
