// Pure: no I/O. Tested in recommend.test.ts.
import { localeOf, type Lang } from "./i18n.ts";

export type Role = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
export const ROLES: Role[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

// ---- Build data contract (vault/Projet/Master prompt UI V1.md) ----
type Stat = { games: number; winRate: number; share: number };
/** Enemy-profile thresholds: every key must be met ("at least N"). */
export type When = Partial<Record<ProfileKey, number>>;
export type Option<T> = T & Stat;
export type Situational = {
  item: number;
  when: When;
  reason: string;
  games: number;
  winRate: number;
  deltaWinRate: number;
  /** Buy before the core when triggered. */
  rush?: boolean;
};
export type RoleBuild = {
  games: number;
  winRate: number;
  pickRate: number;
  starter: Option<{ items: number[] }>[];
  boots: Option<{ item: number; when?: When; reason?: string }>[];
  core: Option<{ items: number[] }>[];
  situational: Situational[];
  runes: Option<{
    primary: number; keystone: number; perks: number[];
    secondary: number; perks2: number[]; shards: number[];
  }>[];
  skillOrder: Option<{ order: string; priority?: string }>[];
  spells: Option<{ spells: number[] }>[];
  vs: Record<string, { games: number; winRate: number; note: string }>;
};
export type ChampionBuild = { patch: string; updated?: string; champion: string; roles: Partial<Record<Role, RoleBuild>> };

// ---- Enemy profile, derived from Data Dragon tags/info ----
export type ProfileKey = "enemyAD" | "enemyAP" | "enemyTanks" | "enemyAssassins" | "enemyHealers" | "enemyHeavyCC";
export type ChampInfo = { key: string; id: string; name: string; tags: string[]; info: { attack: number; magic: number; defense: number } };

// Data Dragon has no healing or CC field. shortcut: curated lists, replace with stats from match data (heal/CC totals) once the data session ships them.
const HEALERS = new Set(["Aatrox", "Vladimir", "Soraka", "Yuumi", "Sona", "Nami", "Seraphine", "Sylas", "Warwick", "Fiddlesticks", "DrMundo", "Swain", "Illaoi", "Briar", "Olaf", "Kayn", "Nasus", "Renekton", "Volibear", "Senna", "Milio", "Maokai", "Trundle", "Udyr", "RenataGlasc", "Gwen", "Irelia", "Samira", "Belveth", "Sett", "Zac"]);
const HEAVY_CC = new Set(["Leona", "Nautilus", "Morgana", "Lux", "Thresh", "Blitzcrank", "Amumu", "Sejuani", "Malphite", "Ornn", "Rell", "Alistar", "Zac", "Maokai", "Lissandra", "Ashe", "Rammus", "Skarner", "Warwick", "Vi", "Annie", "Veigar", "Neeko", "Galio", "Leblanc", "Braum", "Poppy", "Zyra", "Taric", "Jax", "Sion", "Nunu", "Elise", "Rakan", "Pyke", "Varus", "Taliyah", "TwistedFate", "Fiddlesticks", "Kennen", "Mordekaiser"]);

export function profileOf(c: ChampInfo): Record<ProfileKey, boolean> {
  const ap = c.info.magic > c.info.attack || (c.tags[0] === "Mage" && c.info.magic >= c.info.attack);
  return {
    enemyAP: ap,
    enemyAD: !ap,
    enemyTanks: c.tags[0] === "Tank" || (c.tags.includes("Tank") && c.info.defense >= 7),
    enemyAssassins: c.tags.includes("Assassin"),
    enemyHealers: HEALERS.has(c.id),
    enemyHeavyCC: HEAVY_CC.has(c.id) || c.tags[0] === "Tank",
  };
}

export const PROFILE_LABEL: Record<ProfileKey, [string, string]> = {
  enemyAD: ["AD threat", "AD threats"],
  enemyAP: ["AP threat", "AP threats"],
  enemyTanks: ["tank", "tanks"],
  enemyAssassins: ["assassin", "assassins"],
  enemyHealers: ["healer", "healers"],
  enemyHeavyCC: ["hard-CC champion", "hard-CC champions"],
};
const PROFILE_LABEL_FR: Record<ProfileKey, [string, string]> = {
  enemyAD: ["menace AD", "menaces AD"],
  enemyAP: ["menace AP", "menaces AP"],
  enemyTanks: ["tank", "tanks"],
  enemyAssassins: ["assassin", "assassins"],
  enemyHealers: ["soigneur", "soigneurs"],
  enemyHeavyCC: ["champion à gros CC", "champions à gros CC"],
};
/** The data files write their reasons in English, from this short list: the French for each. */
const REASON_FR: Record<string, string> = {
  "vs magic damage": "Contre les dégâts magiques", "vs physical damage": "Contre les dégâts physiques", "vs tanks": "Contre les tanks",
  "vs crowd control": "Contre les contrôles", "vs burst": "Contre le burst", "Anti-heal": "Anti-heal", "Fits this comp": "Adapté à cette compo",
};
const reasonIn = (lang: Lang, r: string) => (lang === "fr" ? REASON_FR[r] ?? r : r);
/** Data notes read "vs <name>: 59% win rate over 41 high-elo games": rewritten from the numbers in other languages. */
function noteIn(lang: Lang, note: string, games: number, winRate: number) {
  if (lang === "en") return note;
  const name = /^vs (.+?):/.exec(note)?.[1];
  const wr = new Intl.NumberFormat(localeOf(lang), { style: "percent", maximumFractionDigits: 0 }).format(winRate);
  return `${name ? `Contre ${name} : ` : ""}${wr} de victoires sur ${games.toLocaleString(localeOf(lang))} parties high-elo`;
}

// ---- Recommendation ----
export type Reason = { text: string; champions: string[] };
export type Picks = {
  role: Role;
  data: RoleBuild;
  /** Situational items triggered by this composition, best delta first. Rushed ones are flagged. */
  active: (Situational & { reason: string; champions: string[] })[];
  /** The rest, still shown: the player decides. */
  other: Situational[];
  /** Boots options with the composition-matched one first. */
  boots: (RoleBuild["boots"][number] & { matched?: string })[];
  /** Matchup notes for enemies we have data on. */
  matchups: { championId: string; games: number; winRate: number; note: string }[];
};

function matches(when: When | undefined, counts: Record<ProfileKey, number>) {
  if (!when) return false;
  const keys = Object.keys(when) as ProfileKey[];
  return keys.length > 0 && keys.every((k) => counts[k] >= (when[k] ?? 0));
}

function describe(when: When, enemies: ChampInfo[], profiles: Record<ProfileKey, boolean>[], lang: Lang = "en"): Reason {
  const keys = Object.keys(when) as ProfileKey[];
  const champions = new Set<string>();
  const parts = keys.map((k) => {
    const hit = enemies.filter((_, i) => profiles[i][k]);
    hit.forEach((c) => champions.add(c.name));
    const [one, many] = (lang === "fr" ? PROFILE_LABEL_FR : PROFILE_LABEL)[k];
    return lang === "fr" ? `${hit.length} ${hit.length === 1 ? one : many} en face` : `${hit.length} enemy ${hit.length === 1 ? one : many}`;
  });
  return { text: parts.join(", "), champions: [...champions] };
}

/** Best role available for a champion when the asked one has no data. */
export function pickRole(build: ChampionBuild, myRole: Role | null): Role | null {
  if (myRole && build.roles[myRole]) return myRole;
  let best: Role | null = null;
  for (const r of ROLES) if (build.roles[r] && (!best || build.roles[r]!.games > build.roles[best]!.games)) best = r;
  return best;
}

export function recommend(build: ChampionBuild, myRole: Role | null, enemies: ChampInfo[], lang: Lang = "en"): { picks: Picks; reasons: Reason[] } | null {
  const role = pickRole(build, myRole);
  if (!role) return null;
  const data = build.roles[role]!;
  const profiles = enemies.map(profileOf);
  const counts = Object.fromEntries(
    (Object.keys(PROFILE_LABEL) as ProfileKey[]).map((k) => [k, profiles.filter((p) => p[k]).length]),
  ) as Record<ProfileKey, number>;

  const active: Picks["active"] = [];
  const other: Situational[] = [];
  for (const s of data.situational) {
    if (matches(s.when, counts)) {
      const d = describe(s.when, enemies, profiles, lang);
      active.push({ ...s, reason: `${reasonIn(lang, s.reason)}${lang === "fr" ? " : " : ": "}${d.text}`, champions: d.champions });
    } else other.push(s);
  }
  active.sort((a, b) => Number(!!b.rush) - Number(!!a.rush) || b.deltaWinRate - a.deltaWinRate);
  other.sort((a, b) => b.deltaWinRate - a.deltaWinRate);

  let boots: Picks["boots"] = data.boots.map((b) => {
    if (!matches(b.when, counts)) return b;
    return { ...b, matched: `${reasonIn(lang, b.reason ?? "Fits this comp")}${lang === "fr" ? " : " : ": "}${describe(b.when!, enemies, profiles, lang).text}` };
  });
  // Matched boots float up, ties keep popularity order (stable sort).
  boots = [...boots].sort((a, b) => Number(!!b.matched) - Number(!!a.matched));

  const matchups = enemies
    .filter((c) => data.vs[c.key])
    .map((c) => ({ championId: c.key, ...data.vs[c.key], note: noteIn(lang, data.vs[c.key].note, data.vs[c.key].games, data.vs[c.key].winRate) }));

  const reasons: Reason[] = [
    ...active.map((a) => ({ text: a.rush ? `${a.reason} → ${lang === "fr" ? "à rush" : "rush it"}` : a.reason, champions: a.champions })),
    ...boots.filter((b) => b.matched).slice(0, 1).map((b) => ({ text: b.matched!, champions: [] })),
    ...matchups.map((m) => ({ text: m.note, champions: [] })),
  ];

  return { picks: { role, data, active, other, boots, matchups }, reasons };
}

/** Under this many games a stat gets a "low sample" badge. */
export const LOW_SAMPLE = 30;
