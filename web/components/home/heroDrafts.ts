import { championById, loadBuild } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { recommend } from "@/lib/recommend";
import { TIER_ROLES, type TierRole } from "@/lib/tierlist";
import { fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";

// The home hero's proof: real recommendations for a champion against enemy teams of different kinds.
export type Scene = {
  champion: string; championId: string; role: string; roleLabel: string; enemies: string[]; enemyIds: string[]; wr: number; games: string;
  items: { id: number; name: string; why: string | null }[];
};

/** One situation's build from the site's real data: the core, the boots, then the items this enemy team calls for. */
async function scene(s: { me: string; role: string; enemies: readonly string[] }): Promise<Scene | null> {
  const lang = await getLang();
  const f = fmt(lang);
  const me = championById(s.me), build = await loadBuild(s.me);
  const foes = s.enemies.map(championById).filter((c) => c !== null);
  const rec = build && recommend(build, s.role as TierRole, foes, lang);
  const core = rec?.picks.data.core[0];
  if (!me || !rec || !core) return null;
  const items = new Map<number, string | null>();
  const boots = rec.picks.boots[0];
  core.items.forEach((id) => items.set(id, null));
  if (boots) items.set(boots.item, boots.matched ?? null);
  rec.picks.active.forEach((a) => { if (items.size < 6 || items.has(a.item)) items.set(a.item, a.reason); });
  rec.picks.other.forEach((o) => { if (items.size < 6) items.set(o.item, null); });
  return {
    champion: me.name, championId: me.id, role: s.role, roleLabel: TIER_ROLES.find((x) => x.id === s.role)?.label ?? s.role,
    enemies: foes.map((c) => c.name), enemyIds: foes.map((c) => c.id), wr: core.winRate, games: f.n(core.games),
    items: [...items].slice(0, 6).map(([id, why]) => ({ id, name: itemText(id, lang)?.name ?? "", why })),
  };
}

/** The draft demo: two champions, each against three enemy teams of a different kind. */
const COMPS = [
  { id: "ad", fr: "Équipe physique", en: "Physical team", enemies: ["Renekton", "LeeSin", "Zed", "Jinx", "Pyke"] },
  { id: "ap", fr: "Équipe magique", en: "Magic team", enemies: ["Teemo", "Lillia", "Syndra", "Ezreal", "Lulu"] },
  { id: "tank", fr: "Équipe de tanks", en: "Tank team", enemies: ["Ornn", "Sejuani", "Ahri", "Jinx", "Leona"] },
] as const;
const PLAYED = [{ me: "Mordekaiser", role: "TOP" }, { me: "Kayn", role: "JUNGLE" }] as const;
export type Draft = { comps: { id: string; label: string }[]; champions: { id: string; name: string; roleLabel: string; scenes: Scene[] }[] };
export async function drafts(): Promise<Draft> {
  const lang = await getLang();
  const champions = [];
  for (const p of PLAYED) {
    const list = (await Promise.all(COMPS.map((c) => scene({ ...p, enemies: c.enemies })))).filter((s) => s !== null);
    if (list.length === COMPS.length) champions.push({ id: list[0].championId, name: list[0].champion, roleLabel: list[0].roleLabel, scenes: list });
  }
  return { comps: COMPS.map((c) => ({ id: c.id, label: c[lang] })), champions };
}
