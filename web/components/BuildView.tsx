import Link from "next/link";
import { bannerSrc } from "@/lib/skins";
import { RUNE_TREES, SHARD_ROWS } from "@/lib/runeTrees";
import type { ReactNode } from "react";
import { LOW_SAMPLE, ROLES, type ChampInfo, type Role } from "@/lib/recommend";
import { laneBuild, threatAnswers, threatTraits, type LaneState, type Why } from "@/lib/adapt";
import { BuildCoach, type CoachFoe, type CoachItem, type CoachLabels, type CoachNote } from "./BuildCoach";
import { buildSteps, firstBackPlan, gist, lanePlan, type BackPlan, type Build, type Playstyle, type RealRole, type Step, type Tip as PlanTip } from "@/lib/plan";
import { JungleMap, type Camp } from "./JungleMap";
import { abilities, gankProfile, isRanged, item, itemIdByName, profiles, rune, shard, sheet, spell } from "@/lib/dd";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import { itemText } from "@/lib/items";
import { Model3D } from "./Model3D";
import { ITEM_VIEW, LOCAL_3D, PETS, PET_MODEL } from "./models3d";
import { getLang } from "@/lib/lang";
import skinData from "@/data/skins.json";
import { Icon } from "./Icon";
import { SkinArt, SkinName, SkinPicker, SkinProvider } from "./SkinStage";
import { TierBadge, tierColor } from "./TierBadge";
import passiveData from "@/data/passives.json";
import type { Tier } from "@/lib/tiers";
import { Tip } from "./Tip";
import { Coins, GoldIcon } from "./GoldIcon";

const T = dict({
  lang: "en" as Lang,
  gold: (g: string) => `${g} gold`,
  goldAlt: "gold",
  free: "Free",
  item: (id: number) => `Item ${id}`,
  rune: (id: number) => `Rune ${id}`,
  spell: (id: number) => `Spell ${id}`,
  cooldown: (s: number | string) => `${s}s cooldown`,
  lowSample: "Low sample",
  win: "win",
  play: "play",
  games: (n: string) => `${n} games`,
  minute: (m: number) => `${m} min`,
  finalBuild: "Final build",
  forComp: "for this comp",
  kind: {
    ahead: "Winning lane", behind: "Losing lane", comp: "For this comp", ally: "Ally has anti-heal",
    damage: "More damage", safe: "Safer", option: "Also played",
  },
  back: {
    even: ["Even lane", "No kill, no death, or as many of each"],
    kill: ["After a kill", "More kills than deaths"],
    death: ["After a death", "More deaths than kills"],
  } as Record<"even" | "kill" | "death", readonly [string, string]>,
  firstBack: "First back",
  firstBackSub: "by kills and deaths so far",
  of: (share: string, games: string, vs?: string) => `${share} of ${games}${vs ? ` vs ${vs}` : ""}`,
  steps: "Step by step",
  stepsSub: "one card per item, in the order you finish them: buy its parts from left to right",
  buyOrder: "Buy in this order",
  toFinish: "to finish",
  ready: (m: string) => `ready ≈ ${m}`,
  start: "Start of the game",
  forItem: (name: string) => `for ${name}`,
  finished: "Item finished",
  verdict: { favoured: "Favoured", even: "Even", hard: "Hard", unknown: "–" },
  patch: (p: string) => `Patch ${p}`,
  highElo: "High elo",
  baseSkin: "Classic",
  stTier: "Tier",
  stUnranked: "Unranked · too few games",
  stRank: "Rank",
  stPick: "Pick rate",
  role: "Role",
  you: "You",
  with: "with",
  and: "and",
  versus: "versus",
  changeFoe: "Change",
  laneOpponent: "Lane opponent", directOpponent: "Opposing jungler",
  winRate: "Win rate",
  highEloGames: "High-elo games",
  thisLane: "This lane",
  analysed: (n: string) => `${n} games analysed`, overall: (c: string, wr: string, n: string) => `${c} overall: ${wr} over ${n} games`,
  power: "Power", earlyGame: "Early game", killPressure: "Kill pressure", lateGame: "Late game",
  profile: { early: "early game champion", late: "late game champion", always: "strong all game", steady: "steady" },
  read: (foe: string, early: number, late: number) => {
    const e = early > 0 ? "You are stronger early" : early < 0 ? `${foe} is stronger early` : "Even early";
    const l = late > 0 ? "you outscale" : late < 0 ? `${foe} outscales you` : "even late";
    const tip = early < 0 && late > 0 ? " Survive the early game, time is on your side." : early > 0 && late < 0 ? " Get your lead early, a long game favours them." : early < 0 && late < 0 ? " Play around your team, do not look for the 1v1." : "";
    return `${e}, ${l}.${tip}`;
  },
  thisMatchup: "This matchup", winRateVs: (c: string) => `Win rate vs ${c}`, gamesVs: (c: string) => `Games vs ${c}`, winRateAll: "Win rate, all games", tooFew: "Too few games",
  timeline: "The build",
  phase: { early: "Early game", mid: "Mid game", late: "Late game" }, youStronger: "you are stronger", stronger: (c: string) => `${c} is stronger`, evenPhase: "even",
  facing: "Facing you", yourBuild: "Your build", strongerAt: (p: string) => `Stronger: ${p.toLowerCase()}`, evenAt: (p: string) => `Even: ${p.toLowerCase()}`, wrFor: (c: string) => `win rate for ${c}`,
  spent: "{m} min · {g} gold spent", loadout: "Before the game", skillOrder: "Skill order", strong: "strong", weak: "weak", scaleNote: "Ratings from 1 to 5, from each champion's kit.",
  matchup: { favoured: "Favoured matchup", even: "Even matchup", hard: "Hard matchup", unknown: "–" },
  spellsSkills: "Spells and skills",
  summonerSpells: "Summoner spells",
  or: "or",
  maxOrder: "Max order",
  nth: ["1st", "2nd", "3rd"],
  jungle: "Your jungle", jungleSub: (n: string, c: string) => `From ${n} high-elo games of ${c} in the jungle.`, firstKill: "First lane kill", median: "median time", before4: "of games with a kill before 4:00", before4Short: "with a kill before 4:00", firstKillShort: "first kill", topLane: "Most visited lane", ofKills: "of kills", firstGankIn: "First successful gank, before 10:00", petTip: (pet: string, share: string) => `${pet}: the companion taken in ${share} of games`, startAt: "Start", winShort: "win", firstGankShort: "First gank", killsIn: "Lane kills before 10:00", ganksTip: (l: string) => `First kills mostly land ${l}: finish your first clear on that side.`, laneAt: { TOP: "top", MIDDLE: "mid", BOTTOM: "bot" }, laneShort: { TOP: "Top", MIDDLE: "Mid", BOTTOM: "Bot" }, theirJungle: (c: string) => `${c}, across`, camps: { gromp: "Gromp", blue: "Blue buff", wolves: "Wolves", raptors: "Raptors", red: "Red buff", krugs: "Krugs", scuttleTop: "Scuttle", scuttleBot: "Scuttle" }, epics: { baron: "Baron Nashor", dragon: "Dragon" },
  runes: "Runes",
  shard: ["Offense shard", "Flex shard", "Defense shard"],
  lanePlan: "Lane plan",
  noData: (c: string) => `${c}: no build data yet`,
  noDataText: (c: string) => `We're still collecting high-elo games for ${c}. The teams are live; the build will show here as soon as we have enough games.`,
}, {
  fr: {
    lang: "fr",
    gold: (g) => `${g} golds`,
    goldAlt: "or",
    free: "Gratuit",
    item: (id) => `Objet ${id}`,
    rune: (id) => `Rune ${id}`,
    spell: (id) => `Sort ${id}`,
    cooldown: (s) => `${s} s de récupération`,
    lowSample: "Peu de parties",
    win: "victoires",
    play: "joué",
    games: (n) => `${n} parties`,
    minute: (m) => `${m} min`,
    finalBuild: "Build final",
    forComp: "pour cette compo",
    kind: {
      ahead: "Lane gagnée", behind: "Lane perdue", comp: "Pour cette compo", ally: "Un allié a l'anti-heal",
      damage: "Plus de dégâts", safe: "Plus sûr", option: "Aussi joué",
    },
    back: {
      even: ["Lane égale", "Aucun kill ni mort, ou autant de chaque"],
      kill: ["Après un kill", "Plus de kills que de morts"],
      death: ["Après une mort", "Plus de morts que de kills"],
    },
    firstBack: "Premier back",
    firstBackSub: "selon tes kills et tes morts",
    of: (share, games, vs) => `${share} sur ${games}${vs ? ` contre ${vs}` : ""}`,
    steps: "Étape par étape",
    stepsSub: "une carte par objet, dans l'ordre où tu les termines : achète ses composants de gauche à droite",
    buyOrder: "Achète dans cet ordre",
    toFinish: "pour finir",
    ready: (m) => `prêt vers ${m}`,
    start: "Début de partie",
    forItem: (name) => `pour ${name}`,
    finished: "Objet terminé",
    verdict: { favoured: "Favorable", even: "Égale", hard: "Difficile", unknown: "–" },
    patch: (p) => `Patch ${p}`,
    highElo: "High elo",
    baseSkin: "Classique",
    stTier: "Niveau",
    stUnranked: "Non classé · trop peu de parties",
    stRank: "Rang",
    stPick: "Taux de pick",
    role: "Rôle",
    you: "Toi",
    with: "avec",
    and: "et",
    versus: "contre",
    changeFoe: "Changer",
    laneOpponent: "Adversaire de lane", directOpponent: "Jungler adverse",
    winRate: "Taux de victoire",
    highEloGames: "Parties high-elo",
    thisLane: "Cette lane",
    analysed: (n) => `${n} parties analysées`, overall: (c, wr, n) => `${c} en général : ${wr} sur ${n} parties`,
    power: "Rapport de force", earlyGame: "Début de partie", killPressure: "Potentiel de kill", lateGame: "Fin de partie",
    profile: { early: "champion d'early", late: "champion de late game", always: "fort toute la partie", steady: "régulier" },
    read: (foe, early, late) => {
      const e = early > 0 ? "Tu es plus fort en début de partie" : early < 0 ? `${foe} est plus fort en début de partie` : "Début de partie équilibré";
      const l = late > 0 ? "tu scales mieux" : late < 0 ? `${foe} scale mieux que toi` : "fin de partie équilibrée";
      const tip = early < 0 && late > 0 ? " Survis au début de partie, le temps joue pour toi." : early > 0 && late < 0 ? " Prends ton avance tôt, une partie longue l'avantage." : early < 0 && late < 0 ? " Joue avec ton équipe, ne cherche pas le 1v1." : "";
      return `${e}, ${l}.${tip}`;
    },
    thisMatchup: "Ce match-up", winRateVs: (c) => `Victoires contre ${c}`, gamesVs: (c) => `Parties contre ${c}`, winRateAll: "Victoires, toutes parties", tooFew: "Trop peu de parties",
    timeline: "Le build",
    phase: { early: "Début de partie", mid: "Milieu de partie", late: "Fin de partie" }, youStronger: "tu es plus fort", stronger: (c) => `${c} est plus fort`, evenPhase: "équilibré",
    facing: "En face", yourBuild: "Ton build", strongerAt: (p) => `Plus fort · ${p.toLowerCase()}`, evenAt: (p) => `Égal · ${p.toLowerCase()}`, wrFor: (c) => `de victoires pour ${c}`,
    spent: "{m} min · {g} golds dépensés", loadout: "Avant la partie", skillOrder: "Ordre des compétences", strong: "fort", weak: "faible", scaleNote: "Notes de 1 à 5, d'après le kit de chaque champion.",
    matchup: { favoured: "Match-up favorable", even: "Match-up équilibré", hard: "Match-up difficile", unknown: "–" },
    spellsSkills: "Sorts et compétences",
    summonerSpells: "Sorts d'invocateur",
    or: "ou",
    maxOrder: "Ordre de montée",
    nth: ["1er", "2e", "3e"],
    jungle: "Ta jungle", jungleSub: (n: string, c: string) => `D’après ${n} parties de ${c} en jungle, high elo.`, firstKill: "Premier kill en lane", median: "temps médian", before4: "des parties avec un kill avant 4:00", before4Short: "avec un kill avant 4:00", firstKillShort: "premier kill", topLane: "Lane la plus visitée", ofKills: "des kills", firstGankIn: "Premier gank réussi, avant 10:00", petTip: (pet: string, share: string) => `${pet} : le compagnon pris dans ${share} des parties`, startAt: "Départ", winShort: "victoires", firstGankShort: "1er gank", killsIn: "Kills en lane avant 10:00", ganksTip: (l: string) => `Les premiers kills tombent surtout ${l} : finis ton premier tour de camps de ce côté.`, laneAt: { TOP: "en top", MIDDLE: "au mid", BOTTOM: "en bot" }, laneShort: { TOP: "Top", MIDDLE: "Mid", BOTTOM: "Bot" }, theirJungle: (c: string) => `${c}, en face`, camps: { gromp: "Gromp", blue: "Buff bleu", wolves: "Loups", raptors: "Raptors", red: "Buff rouge", krugs: "Krugs", scuttleTop: "Crabe", scuttleBot: "Crabe" }, epics: { baron: "Baron Nashor", dragon: "Dragon" },
    runes: "Runes",
    shard: ["Fragment offensif", "Fragment flexible", "Fragment défensif"],
    lanePlan: "Plan de lane",
    noData: (c) => `${c} : pas encore de données de build`,
    noDataText: (c) => `On récolte encore des parties high-elo pour ${c}. Les équipes sont en direct, le build s'affichera ici dès qu'on aura assez de parties.`,
  },
});

/** The reader's language, its strings and number format. Cached per request: cheap in every icon. */
async function L() {
  const lang = await getLang();
  const f = fmt(lang);
  return { lang, t: T[lang], pct: f.pct, n: f.n, roles: COMMON[lang].roles };
}
/** "Passive" / "Active" in the reader's language. */
const kindName = (k: string, lang: Lang) => (lang === "fr" ? ({ Passive: "Passif", Active: "Actif" } as Record<string, string>)[k] ?? k : k);
const itemName = (id: number, t: (typeof T)["en"]) => itemText(id, t.lang)?.name ?? t.item(id);

export async function ItemIcon({ id, size = 32, className = "", end }: { id: number; size?: number; className?: string; /** Open the hover card leftward (icons near the right edge). */ end?: boolean }) {
  const { t, n } = await L();
  const it = item(id);
  const tx = itemText(id, t.lang);
  return (
    <Tip end={end} title={itemName(id, t)} aside={it && (it.gold > 0 ? <Coins value={n(it.gold)} /> : t.free)}
      card={<>
        {tx?.stats.length ? <span className="mt-2 block text-mute">{tx.stats.map((s) => <span key={s} className="block">{s}</span>)}</span> : null}
        {tx?.effects.map((e, i) => (
          <span key={i} className="mt-2 block">
            {e.name && <span className="font-semibold text-accent-hi">{e.name === e.kind ? kindName(e.kind, t.lang) : `${kindName(e.kind, t.lang)} · ${e.name}`}: </span>}
            {e.text}
          </span>
        ))}
        {tx && !tx.effects.length && tx.plaintext && <span className="mt-2 block">{tx.plaintext}</span>}
      </>}>
      <Link href={`/item/${id}`} tabIndex={-1} className="inline-flex">
        <Icon kind="item" id={id} alt={itemName(id, t)} size={size} className={className} tip />
      </Link>
    </Tip>
  );
}

/** `link` (default): the icon opens the rune's page. Off inside a label or a button, where the click already does something. */
async function RuneIcon({ id, size, className = "!rounded-full !bg-transparent", link = true }: { id: number; size: number; className?: string; link?: boolean }) {
  const { t } = await L();
  const r = rune(id, t.lang);
  return (
    <Tip title={r?.name ?? t.rune(id)} card={r?.desc && <span className="mt-2 block">{r.desc}</span>}>
      <Icon link={link} kind="rune" id={id} alt={r?.name ?? ""} size={size} className={className} tip />
    </Tip>
  );
}

async function SpellIcon({ id, size }: { id: number; size: number }) {
  const { t } = await L();
  const sp = spell(id, t.lang);
  return (
    <Tip end title={sp?.name ?? t.spell(id)} aside={sp?.cd ? t.cooldown(sp.cd) : undefined} card={sp?.desc && <span className="mt-2 block">{sp.desc}</span>}>
      <Icon link kind="spell" id={sp?.id ?? id} alt={sp?.name ?? ""} size={size} tip />
    </Tip>
  );
}

/** The champion's kit under its name: passive, Q, W, E, R, each with its key below and a card on hover that says what it does. */
async function Kit({ championId }: { championId: string }) {
  const { lang } = await L();
  const p = (passiveData as Record<string, Record<string, { name: string; desc: string }>>)[championId]?.[lang];
  const list = [
    ...(p ? [{ k: "P", name: p.name, desc: p.desc, cd: "" }] : []),
    ...abilities(championId, lang).slice(0, 4).map((a, i) => ({ k: "QWER"[i], name: a.name, desc: a.desc, cd: a.cd })),
  ];
  if (!list.length) return null;
  return (
    <ul className="mt-3 flex gap-2">
      {list.map((a) => (
        <li key={a.k}>
          <Tip title={`${a.k} · ${a.name}`} aside={a.cd && a.cd !== "0" ? `${a.cd}s` : undefined} card={<span className="mt-2 block text-mute">{a.desc}</span>}>
            <span className="relative block cursor-help pb-2">
              <Icon kind="ability" id={`${championId}${a.k}`} alt={`${a.k}: ${a.name}`} size={44} tip className="rounded-lg ring-1 ring-white/15" />
              <span aria-hidden className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-md bg-night px-1.5 text-[11px] font-bold leading-4 text-ink ring-1 ring-white/15">{a.k}</span>
            </span>
          </Tip>
        </li>
      ))}
    </ul>
  );
}

/** A champion ability (Q, W, E or R) with its key in the corner. */
async function AbilityIcon({ championId, k, size = 34 }: { championId: string; k: string; size?: number }) {
  const { lang } = await L();
  const a = abilities(championId, lang)["QWER".indexOf(k)];
  if (!a) return <span className="cap text-base font-bold">{k}</span>;
  return (
    <Tip end title={`${k} · ${a.name}`} aside={a.cd ? `${a.cd}s` : undefined} card={<span className="mt-2 block">{a.desc}</span>}>
      <span className="relative inline-flex">
        <Icon kind="ability" id={`${championId}${k}`} alt={`${k}: ${a.name}`} size={size} tip />
        <span aria-hidden className="cap absolute -bottom-1 -right-1 bg-deep px-1 text-[11px] font-bold leading-4 text-ink ring-1 ring-line">{k}</span>
      </span>
    </Tip>
  );
}

async function LowSample({ games }: { games: number }) {
  const { t } = await L();
  return games < LOW_SAMPLE ? <span className="ml-1.5 rounded-full bg-enemy/15 px-1.5 py-0.5 text-[10px] font-bold text-enemy">{t.lowSample}</span> : null;
}

/** The five rune trees, in the colours the game gives them. */
const TREE: Record<number, string> = { 8000: "#d9b86c", 8100: "#f0566a", 8200: "#a3a8ff", 8300: "#4fd0dc", 8400: "#8fdb84" };
const treeColor = (id: number) => TREE[id] ?? "var(--color-label)";
/** Same items counted once: [id, how many]. */
const stack = (ids: number[]) => [...ids.reduce((m, id) => m.set(id, (m.get(id) ?? 0) + 1), new Map<number, number>())];

/** Text colour per kind of swap; the names are in T.kind. */
const KIND = {
  ahead: "text-ally", behind: "text-enemy", comp: "text-accent", ally: "text-label", damage: "text-accent", safe: "text-label", option: "text-label",
} as const;

async function Note({ id, title, tone, text }: { id?: number; title: string; tone: string; text: string }) {
  const { t } = await L();
  return (
    <span className="mt-1 flex min-w-0 items-center gap-2 text-xs leading-tight">
      {id !== undefined && <ItemIcon id={id} size={24} />}
      <span className="min-w-0">
        <span className="block"><span className={`font-bold ${tone}`}>{title}</span>{id !== undefined && <span className="font-semibold"> → {itemName(id, t)}</span>}</span>
        <span className="block text-[11px] text-mute">{text}</span>
      </span>
    </span>
  );
}

const Gold = async ({ g }: { g: number }) => {
  const { n, t } = await L();
  return (
  <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent/10 py-0.5 pl-2 pr-2 font-display text-xs font-bold text-accent ring-1 ring-accent/25">
    <GoldIcon size={13} /><span className="sr-only">{t.goldAlt}</span>{n(g)}
  </span>
  );
};
const minute = (x: number) => `${Math.max(1, Math.round(x))} min`;
const Count = ({ k }: { k: number }) => (k > 1 ? <span aria-hidden className="absolute -bottom-1 -right-1 rounded-md bg-deep px-1 text-[10px] font-bold leading-4 ring-1 ring-white/20">{k}</span> : null);

/** Small marks for the three first-back states: a shield (even), crossed swords (kill), a cartoon skull (death). */
const MARK = {
  even: <><path d="M12 2.5 20 5.5v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="currentColor" fillOpacity=".25" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M8.5 11.5h7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></>,
  kill: <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 3.5 15 14.5M12.5 17.5l5-5M17 17l3.5 3.5M20 3.5 9 14.5M6.5 12.5l5 5M7 17l-3.5 3.5" /></g>,
  death: <><path d="M12 2.5c-5 0-8.5 3.4-8.5 8 0 2.8 1.300 4.900 3.5 6.300V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2.2c2.2-1.4 3.5-3.5 3.5-6.300 0-4.6-3.5-8-8.5-8z" fill="currentColor" /><circle cx="8.6" cy="11" r="2.2" fill="#12131f" /><circle cx="15.4" cy="11" r="2.2" fill="#12131f" /><path d="m12 13.6-1.2 2.2h2.4z" fill="#12131f" /><path d="M10 18.2V21M12 18.2V21M14 18.2V21" stroke="#12131f" strokeWidth="1" /></>,
} as const;

/** Colour per first-back state; the names are in T.back. */
const BACK = {
  even: ["var(--color-label)", "text-label"],
  kill: ["var(--color-ally)", "text-ally"],
  death: ["var(--color-enemy)", "text-enemy"],
} as const;

/** The build drawn over the game clock: one bar per item, from its first component to the minute it is finished, cascading down the page. */
async function Timeline({ build, steps, backs, phases, coach }: { build: Build; steps: Step[]; backs: BackPlan[]; phases?: { early: number; late: number; foe: string }; /** The build that follows the game: shown in place of the fixed final build. */ coach?: ReactNode }) {
  const { t, pct, n, lang } = await L();
  // Each part goes to the item it builds into; a part with no target joins the next finished item.
  const cards: { done: Step; parts: Step[] }[] = [];
  const parts = new Map<number, Step[]>();
  let loose: Step[] = [];
  for (const x of steps) {
    if (x.slot) {
      cards.push({ done: x, parts: [...loose, ...(parts.get(x.item) ?? [])] });
      loose = [];
    } else if (x.into !== undefined) parts.set(x.into, [...(parts.get(x.into) ?? []), x]);
    else loose.push(x);
  }
  if (!cards.length) return null;
  // The three phases of a game, tinted by who is stronger when the champion sheets say so. Each finished item sits in the phase where it is completed.
  const tone = (s: number | undefined) => (s === undefined || s === 0 ? "" : s > 0 ? "is-me" : "is-foe");
  const who = (s: number | undefined) => (s === undefined || !phases ? "" : s > 0 ? t.youStronger : s < 0 ? t.stronger(phases.foe) : t.evenPhase);
  const numbered = cards.map((c, i) => ({ ...c, i }));
  const finalGold = cards.reduce((g, c) => g + c.done.gold + c.parts.reduce((x, y) => x + y.gold, 0), 0);
  const lastAt = Math.max(...cards.map((c) => c.done.at));
  const groups = [
    { key: "early", name: t.phase.early, tone: tone(phases?.early), note: who(phases?.early), cards: numbered.filter((c) => c.done.at < 14) },
    { key: "mid", name: t.phase.mid, tone: "", note: "", cards: numbered.filter((c) => c.done.at >= 14 && c.done.at < 25) },
    { key: "late", name: t.phase.late, tone: tone(phases?.late), note: who(phases?.late), cards: numbered.filter((c) => c.done.at >= 25) },
  ];
  return (
    <section id="build" className="card rise bp" style={{ "--i": 3 } as React.CSSProperties}>
      <div className="px-5 pt-5">
        <h3 className="hud"><span className="hud-n auto" />{t.timeline}</h3>
      </div>
      {/* The build that follows the game when there is one; else the fixed answer: what sits in the inventory at the end. */}
      {coach ?? (
        <div className="bp-final">
          <p className="bp-label">{lang === "fr" ? "Build final" : "Final build"}</p>
          <ol className="bp-inv">
            {numbered.map(({ done, i }) => (
              <li key={`${done.item}-${i}`}><ItemIcon id={done.item} size={50} /><span>{itemName(done.item, t)}</span></li>
            ))}
          </ol>
          <p className="bp-sum"><Coins value={n(finalGold)} size={12} /><span>{lang === "fr" ? `complet vers ${minute(lastAt)}` : `complete around ${minute(lastAt)}`}</span></p>
        </div>
      )}
      {/* The adaptive build above already shows every item, its minute and its parts: the fixed step-by-step grid is only drawn without it. */}
      {!coach && (
        <>
          <p className="bp-label px-5">{lang === "fr" ? "Étape par étape" : "Step by step"}</p>
        {/* One regular grid: every purchase gets the same column, the phases are thin rules spanning their columns. The first back, which depends on the lane, has its own line below. */}
        <div className="bp-grid" style={{ "--n": cards.length + (build.starter ? 1 : 0) } as React.CSSProperties}>
          {groups.map((g) => {
            const span = g.cards.length + (g.key === "early" && build.starter ? 1 : 0);
            return span > 0 && (
              <p key={g.key} className={`bp-head ${g.tone}`} style={{ gridColumn: `span ${span}` }}><b>{g.name}</b>{g.note && span > 1 && <em>{g.note}</em>}</p>
            );
          })}
          {build.starter && (
            <div className="bp-step is-start">
              <span className="bp-ic">
                {stack(build.starter.items).map(([id, k]) => <span key={id} className="relative inline-flex"><ItemIcon id={id} size={36} /><Count k={k} /></span>)}
              </span>
              <p className="bp-min">{lang === "fr" ? "Départ" : "Start"}</p>
              <p className="bp-meta">{pct(build.starter.share, 0)} {t.play}</p>
            </div>
          )}
          {numbered.map(({ done, parts: ps, i }) => {
            const sl = done.slot!;
            const end = i >= numbered.length - 2;
            const total = done.gold + ps.reduce((x, y) => x + y.gold, 0);
            return (
              <div key={`${done.item}-${i}`} className={`bp-step ${sl.adapted ? "is-comp" : ""}`}>
                <span className="bp-ic"><span className="bp-done"><ItemIcon id={done.item} size={52} end={end} /><b aria-hidden>{i + 1}</b></span></span>
                <p className="bp-min">{minute(done.at)}</p>
                <p className="bp-name">{itemName(done.item, t)}</p>
                <p className="bp-parts">
                  {ps.map((x, k) => <ItemIcon key={`${x.item}-${k}`} id={x.item} size={20} end={end} />)}
                  <Coins value={n(total)} size={10} />
                </p>
                {/* Why and what else: one short line each, the full sentence on hover, so a narrow column never wraps a paragraph. */}
                {sl.adapted && <p className="bp-alt" title={sl.adapted}><b className="text-accent">{t.kind.comp}</b></p>}
                {sl.swaps.map((w) => (
                  <p key={w.kind} className="bp-alt" title={`${itemName(w.item, t)} · ${w.text}`}>
                    <b className={KIND[w.kind]}>{t.kind[w.kind]}</b><ItemIcon id={w.item} size={22} end={end} />
                  </p>
                ))}
              </div>
            );
          })}
        </div>
        </>
      )}
      {backs.length > 0 && (
        <div className="bp-back">
          <p className="bp-back-title">
            <span className="bp-recall">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/dd/ui/recall.png" alt="" width={22} height={22} />
            </span>
            {t.firstBack} <span>≈ {minute(backs[0].minute)}</span>
          </p>
          <ul className="bp-forks">
            {backs.map((p) => {
              const [title, sub] = t.back[p.state];
              const gold = p.items.reduce((s, id) => s + (item(id)?.gold ?? 0), 0);
              return (
                <li key={p.state} title={`${sub} · ${t.of(pct(p.share, 0), n(p.games), p.vs)}`} style={{ "--c": BACK[p.state][0] } as React.CSSProperties}>
                  <span className="bp-fork-title"><svg aria-hidden viewBox="0 0 24 24" fill="none" className="size-[14px]">{MARK[p.state]}</svg>{title}</span>
                  <span className="bp-fork-items">
                    {stack(p.items).map(([id, k]) => <span key={id} className="relative inline-flex shrink-0"><ItemIcon id={id} size={24} /><Count k={k} /></span>)}
                    <Coins value={n(gold)} size={10} className="text-[11px] font-semibold text-ink/80" />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}


const COACH = dict<{ labels: CoachLabels; ord: (n: number) => string; lane: Record<Exclude<LaneState, "even">, string>; laneTail: (nth: string) => string;
  laneWhy: (share: string, was: string, wasShare: string, state: Exclude<LaneState, "even">) => string; laneSame: (me: string) => string;
  fed: (name: string) => string; now: string; boots: string; why: Record<Why, string>; damage: Record<"ap" | "ad" | "mixed", string>; tags: Record<string, string>;
  played: (rate: string, me: string) => string; none: (me: string) => string }>({
  labels: {
    ask: "How is your game going?", states: { behind: "Behind", even: "Even", ahead: "Ahead" }, who: "Who is taking over on their side?", nobody: "Nobody", fedOne: "{n} is taking over", fedMany: "{n} are taking over", and: "and", after: "right after",
    so: "so", now: "Now", nowBuy: "At the shop now", done: "Bought", then: "Next", here: "I am on this item", boots: "Boots", gold: "gold",
    clock: "Game time", ready: "≈ {m} min", instead: "instead", already: "already bought", total: "in all", order: "Buy in this order", finish: "To finish the item",
  },
  ord: (n) => `${n}${["th", "st", "nd", "rd"][n > 3 ? 0 : n]}`,
  lane: { ahead: "You are ahead", behind: "You are behind" },
  laneTail: (nth) => `as your ${nth} item`,
  laneWhy: (share, was, wasShare, st) => `${share} of players who are ${st} buy it there, against ${wasShare} for ${was}.`,
  laneSame: (me) => `The build stays: ${me} players keep the same order, ahead or behind.`,
  fed: (name) => `${name} is taking over`, now: "as your next buy", boots: "for boots",
  why: { armor: "armor against physical damage", mr: "magic resist against spells", antiheal: "cuts healing by 40%", pen: "cuts through resistances", tenacity: "crowd control lasts 30% less" },
  damage: { ap: "Magic damage", ad: "Physical damage", mixed: "Mixed damage" },
  tags: { Tank: "tank", Assassin: "assassin", Healer: "healer", HeavyCC: "heavy crowd control" },
  played: (rate, me) => `built by ${rate} of ${me} players`,
  none: (me) => `${me} players have no item for this: keep your build.`,
}, { fr: {
  labels: {
    ask: "Comment se passe ta partie ?", states: { behind: "En retard", even: "Égalité", ahead: "En avance" }, who: "Qui prend le dessus en face ?", nobody: "Personne", fedOne: "{n} prend le dessus", fedMany: "{n} prennent le dessus", and: "et", after: "juste après",
    so: "donc", now: "Maintenant", nowBuy: "À la boutique maintenant", done: "Acheté", then: "Ensuite", here: "J'en suis à cet objet", boots: "Bottes", gold: "or",
    clock: "Temps de jeu", ready: "≈ {m} min", instead: "à la place", already: "déjà acheté", total: "en tout", order: "Achète dans cet ordre", finish: "Pour finir l'objet",
  },
  ord: (n) => `${n}ᵉ`,
  lane: { ahead: "Tu es en avance", behind: "Tu es en retard" },
  laneTail: (nth) => `en ${nth} objet`,
  laneWhy: (share, was, wasShare, st) => `${share} des joueurs ${st === "ahead" ? "en avance" : "en retard"} le prennent à cette place, contre ${wasShare} pour ${was}.`,
  laneSame: (me) => `Le build ne bouge pas : les joueurs de ${me} gardent le même ordre, en avance comme en retard.`,
  fed: (name) => `${name} prend le dessus`, now: "dès ton prochain achat", boots: "pour tes bottes",
  why: { armor: "de l'armure contre les dégâts physiques", mr: "de la résistance magique contre les sorts", antiheal: "coupe les soins de 40 %", pen: "traverse les résistances", tenacity: "les contrôles durent 30 % moins longtemps" },
  damage: { ap: "Dégâts magiques", ad: "Dégâts physiques", mixed: "Dégâts mixtes" },
  tags: { Tank: "tank", Assassin: "assassin", Healer: "soigneur", HeavyCC: "gros contrôles" },
  played: (rate, me) => `joué par ${rate} des ${me}`,
  none: (me) => `Les joueurs de ${me} n'ont pas d'objet pour ça : garde ton build.`,
} });

/** Everything the adaptive build needs, worked out here so the browser only has to choose: the build for each lane state, and the answer to each enemy. */
/** Trinkets and potions do not make a different start: two sets that only differ by them count as one. */
const TRINKETS = new Set([3340, 3363, 3364]), CONSUMABLES = new Set([2003, 2010, 2031, 2033, 2055, 2138, 2139, 2140]);

/**
 * The starting sets worth showing: the most played one, and a second one when you can start either way, that is when it
 * is played often enough (15% of starts, 100 games) and wins about as often (2 points at most below the first).
 */
function startOptions(list: RealRole["starter"]): { items: number[]; winRate: number }[] {
  const groups = new Map<string, { items: number[]; top: number; games: number; wins: number }>();
  for (const s of list) {
    const items = s.items.filter((i) => !TRINKETS.has(i));
    const key = items.filter((i) => !CONSUMABLES.has(i)).sort((x, y) => x - y).join(",") || "-";
    const g = groups.get(key) ?? { items, top: 0, games: 0, wins: 0 };
    if (s.games > g.top) { g.items = items; g.top = s.games; }
    g.games += s.games; g.wins += s.winRate * s.games;
    groups.set(key, g);
  }
  const total = list.reduce((n, s) => n + s.games, 0);
  const [a, b] = [...groups.values()].map((g) => ({ items: g.items, games: g.games, winRate: g.wins / g.games })).sort((x, y) => y.games - x.games);
  return !a ? [] : b && b.games / total >= 0.15 && b.games >= 100 && b.winRate >= a.winRate - 0.02 ? [a, b] : [a];
}

async function Coach({ build, data, me, enemies, start, pickFoes }: { build: Build; data: RealRole; me: string; enemies: ChampInfo[]; start?: number; pickFoes?: { added: string[]; champions: { id: string; name: string }[] } }) {
  const { lang, t, pct } = await L();
  const c = COACH[lang];
  const base = build.slots.map((s) => s.item);
  if (base.length < 2) return null;
  const items: Record<number, CoachItem> = {};
  const add = (id: number) => { items[id] ??= { id, name: itemName(id, t), gold: item(id)?.gold ?? 0, parts: (data.parts?.[id] ?? []).map(([p]) => ({ id: p, name: itemName(p, t), gold: item(p)?.gold ?? 0 })) }; return id; };
  const builds = Object.fromEntries((["behind", "even", "ahead"] as const).map((st) => {
    const r = laneBuild(data, base, st);
    r.slots.forEach(add);
    const notes: CoachNote[] = st === "even" ? [] : r.changes.length
      ? r.changes.map((x) => ({ cause: c.lane[st], so: x.item, tail: c.laneTail(c.ord(x.at + 1)), why: c.laneWhy(pct(x.share, 0), itemName(x.was, t), pct(x.wasShare, 0), st) }))
      : [{ cause: c.lane[st], why: c.laneSame(me) }];
    return [st, { slots: r.slots, notes }];
  })) as unknown as Record<LaneState, { slots: number[]; notes: CoachNote[] }>;
  const feet = build.boots?.item;
  if (feet !== undefined) add(feet);
  const foes: CoachFoe[] = enemies.map((e) => {
    const tr = threatTraits(e, profiles);
    const kind = [c.damage[tr.damage], ...tr.tags.map((x) => c.tags[x]).filter(Boolean)].join(", ");
    const ans = threatAnswers(data, e, profiles, itemIdByName).filter((a) => !(a.boots && a.item === feet));
    ans.forEach((a) => add(a.item));
    return {
      id: e.id, name: e.name,
      items: ans.filter((a) => !a.boots).map((a) => a.item),
      boots: ans.find((a) => a.boots)?.item,
      notes: ans.length
        ? ans.map((a) => ({ cause: c.fed(e.name), so: a.item, tail: a.boots ? c.boots : c.now, why: `${kind}${lang === "fr" ? " : " : ": "}${c.why[a.why]}${a.rate ? ` · ${c.played(pct(a.rate, 0), me)}` : ""}.`,
            plain: `${c.why[a.why][0].toUpperCase()}${c.why[a.why].slice(1)}${a.rate ? ` · ${c.played(pct(a.rate, 0), me)}` : ""}.` }))
        : [{ cause: c.fed(e.name), why: `${kind}. ${c.none(me)}` }],
    };
  });
  const fr = lang === "fr";
  const starts = startOptions(data.starter ?? []);
  return <BuildCoach start={start} pace={data.pace ?? []} items={items} boots={feet} builds={builds} foes={foes} t={c.labels}
    pick={pickFoes && !start ? { ...pickFoes, labels: fr
      ? { add: "Ajouter un adversaire", hint: "Ajoute les champions d'en face", search: "Cherche un champion adverse", none: "Aucun champion ne correspond à « {q} ».", close: "Fermer", remove: "Retirer {c}" }
      : { add: "Add an enemy", hint: "Add the champions you are facing", search: "Search an enemy champion", none: "No champion matches “{q}”.", close: "Close", remove: "Remove {c}" } } : undefined}
    starter={starts.length ? { label: fr ? "Départ" : "Start", or: fr ? "ou" : "or", win: t.win,
      options: starts.map((o) => ({ items: stack(o.items), winRate: pct(o.winRate), good: o.winRate >= 0.5 })) } : undefined} />;
}

/** Marks for tips that are not about one champion: a wave, a rising curve. */
const TIP_MARK: Partial<Record<keyof typeof TIP, ReactNode>> = {
  wave: <path d="M2 8c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2.5 5-2M2 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2.5 5-2" />,
  win: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
};
const TIP = { wave: "var(--color-label)", danger: "var(--color-enemy)", team: "var(--color-ally)", jungle: "var(--color-accent)", win: "#a78bfa" } as const;

/**
 * A lane seen from the side, for readers who do not know what "the push" is: my tower on the left, theirs on the right,
 * and the two minion waves fighting where the tip wants them (`at`). `caption`: say it in words under the drawing.
 */
function LaneSketch({ at, fr, caption }: { at: "me" | "mid" | "them"; fr: boolean; caption?: boolean }) {
  const x = at === "me" ? 82 : at === "them" ? 126 : 104;
  const words = fr
    ? { me: "Les vagues se battent près de ta tour : tu farmes à l'abri.", mid: "Les vagues se battent au milieu de la lane.", them: "Ta vague avance jusqu'à leur tour : c'est ça, push." }
    : { me: "The waves fight near your tower: you farm in safety.", mid: "The waves fight in the middle of the lane.", them: "Your wave walks up to their tower: that is pushing." };
  const tower = (tx: number, c: string) => <g fill={c}><rect x={tx - 5.500} y="14" width="11" height="20" rx="1.5" /><path d={`M${tx - 9} 14h18l-3.500-7h-11z`} /></g>;
  // The arrow says which wave is walking forward: theirs toward my tower, mine toward theirs.
  const arrow = at === "me" ? `M${x + 30} 16h-18m5-4-5 4 5 4` : at === "them" ? `M${x - 30} 16h18m-5-4 5 4-5 4` : "";
  return (
    <span className="lp-sketch">
      <svg viewBox="0 0 200 50" role="img" aria-label={words[at]}>
        <path d="M4 35h192" stroke="rgb(255 255 255 / 0.18)" strokeWidth="1.5" strokeLinecap="round" />
        {tower(14, "var(--color-ally)")}{tower(186, "var(--color-enemy)")}
        <text x="4" y="47" fontSize="8" fontWeight="700" fill="var(--color-ally)">{fr ? "Ta tour" : "Your tower"}</text>
        <text x="196" y="47" fontSize="8" fontWeight="700" textAnchor="end" fill="var(--color-enemy)">{fr ? "Leur tour" : "Their tower"}</text>
        {[0, 1, 2].map((k) => <circle key={`a${k}`} cx={x - 6 - k * 9} cy="30" r="3.5" fill="var(--color-ally)" />)}
        {[0, 1, 2].map((k) => <circle key={`e${k}`} cx={x + 6 + k * 9} cy="30" r="3.5" fill="var(--color-enemy)" />)}
        {/* You, behind your minions. */}
        <circle cx={x - 40} cy="27" r="6" fill="none" stroke="var(--color-ally)" strokeWidth="2" /><circle cx={x - 40} cy="27" r="2.2" fill="var(--color-ally)" />
        {arrow && <path d={arrow} fill="none" stroke={at === "me" ? "var(--color-enemy)" : "var(--color-ally)"} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
      {caption && <span>{words[at]}</span>}
    </span>
  );
}

type Spot = [x: number, y: number];
type LaneArt = {
  src: string;
  /** Where the tip wants the player: centre and the lane's slope there, in degrees. */
  zones: Record<"me" | "mid" | "them", [x: number, y: number, deg: number]>;
  /** A tower in the picture (circled), or, when the picture stops before it, the edge the lane leaves by (an arrow). */
  ally: { at: Spot } | { edge: Spot; deg: number };
  enemy: { at: Spot } | { edge: Spot; deg: number };
  /** The stretch to stand in: half length and half width. */
  r: [number, number];
};
/**
 * The three lanes seen from my side, all on a 922 x 721 picture (public/map). Bot and mid are top-down, my tower bottom left
 * and theirs top right. Top is a close, tilted view of the corner with no tower in it: the lane comes up from my tower at the
 * bottom and leaves to the right toward theirs, so arrows on those edges stand for the towers.
 */
const LANE_ART: Record<"TOP" | "MIDDLE" | "BOTTOM", LaneArt> = {
  BOTTOM: {
    src: "/map/botlane.webp", r: [190, 118],
    zones: { me: [362, 558, -45], mid: [512, 425, -45], them: [672, 262, -45] },
    ally: { at: [190, 686] }, enemy: { at: [772, 112] },
  },
  MIDDLE: {
    src: "/map/midlane.webp", r: [165, 100],
    zones: { me: [328, 398, -29], mid: [490, 345, -29], them: [570, 266, -29] },
    ally: { at: [176, 482] }, enemy: { at: [722, 176] },
  },
  TOP: {
    src: "/map/toplane.webp", r: [140, 92],
    zones: { me: [440, 590, -75], mid: [545, 430, -32], them: [735, 245, -12] },
    ally: { edge: [600, 690], deg: 90 }, enemy: { edge: [906, 190], deg: -8 },
  },
};

/** A tower: circled when the picture shows it, else an arrow on the edge the lane leaves by. */
function LaneEnd({ end, color }: { end: LaneArt["ally"]; color: string }) {
  if ("at" in end) return <circle cx={end.at[0]} cy={end.at[1]} r="34" fill="none" stroke={color} strokeWidth="7" />;
  const [x, y] = end.edge;
  return <path d="M-34 -30 0 0-34 30" transform={`translate(${x} ${y}) rotate(${end.deg})`} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" className="lm-arrow" />;
}

/**
 * A lane seen from my side (LANE_ART), with the stretch where the wave tip wants the player lit up. The player's champion
 * stands in it on their own side, the lane opponent (`foe`) faces them on the other side. The towers are rings in each side's colour.
 */
function LaneMap({ lane, at, champ, foe, fr }: { lane: keyof typeof LANE_ART; at: "me" | "mid" | "them"; champ: string; foe?: string; fr: boolean }) {
  const art = LANE_ART[lane];
  const [zx, zy, deg] = art.zones[at];
  // Along the lane toward their tower (the zone's slope points that way): me a step back from the middle, them a step ahead.
  const k = foe ? art.r[0] * 0.42 : 0, ux = Math.cos((deg * Math.PI) / 180), uy = Math.sin((deg * Math.PI) / 180);
  const [cx, cy] = [Math.round(zx - k * ux), Math.round(zy - k * uy)];
  const [fx, fy] = [Math.round(zx + k * ux), Math.round(zy + k * uy)];
  const words = fr
    ? { me: "Reste ici, près de ta tour : laisse leur vague venir à toi.", mid: "Tiens le milieu de la lane : ni sous ta tour, ni sous la leur.", them: "Avance jusqu'ici : ta vague arrive sous leur tour." }
    : { me: "Stay here, near your tower: let their wave come to you.", mid: "Hold the middle of the lane: under neither tower.", them: "Walk up to here: your wave reaches their tower." };
  const id = `lm-${lane}-${at}`;
  return (
    <span className="lm">
      <svg viewBox="0 0 922 721" role="img" aria-label={words[at]}>
        <defs>
          <clipPath id={`${id}-c`}><circle cx={cx} cy={cy} r="50" /></clipPath>
          {foe && <clipPath id={`${id}-f`}><circle cx={fx} cy={fy} r="50" /></clipPath>}
          <radialGradient id={`${id}-g`}><stop offset="0" stopColor="var(--c)" stopOpacity="0.5" /><stop offset="1" stopColor="var(--c)" stopOpacity="0.2" /></radialGradient>
        </defs>
        <image href={art.src} width="922" height="721" preserveAspectRatio="xMidYMid slice" className="lm-img" />
        <rect width="922" height="721" className="lm-veil" />
        {/* The towers, so the picture has a "mine" and a "theirs". */}
        <LaneEnd end={art.ally} color="var(--color-ally)" /><LaneEnd end={art.enemy} color="var(--color-enemy)" />
        {/* The stretch to stand in, along the lane. */}
        <ellipse cx={zx} cy={zy} rx={art.r[0]} ry={art.r[1]} transform={`rotate(${deg} ${zx} ${zy})`} fill={`url(#${id}-g)`} stroke="var(--c)" strokeWidth="6" strokeDasharray="20 14" strokeLinecap="round" className="lm-zone" />
        <image href={`/dd/champion/${champ}.webp`} x={cx - 50} y={cy - 50} width="100" height="100" clipPath={`url(#${id}-c)`} />
        <circle cx={cx} cy={cy} r="50" fill="none" stroke="var(--c)" strokeWidth="7" />
        {foe && <>
          <image href={`/dd/champion/${foe}.webp`} x={fx - 50} y={fy - 50} width="100" height="100" clipPath={`url(#${id}-f)`} />
          <circle cx={fx} cy={fy} r="50" fill="none" stroke="var(--color-enemy)" strokeWidth="7" />
        </>}
      </svg>
    </span>
  );
}

/** Colour per lane verdict; the words are in T.verdict. */
const VERDICT_TONE = { favoured: "text-ally", even: "text-ink", hard: "text-enemy", unknown: "text-mute" } as const;

type Face = { id: string; name: string };
const Chip = ({ c, pre }: { c: Face; pre: string }) => (
  <Link href={`/build/${c.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-black/45 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-ink ring-1 ring-white/15 backdrop-blur transition hover:ring-white/40">
    <Icon kind="champion" id={c.id} alt="" size={22} className="rounded-full" />{pre} {c.name}
  </Link>
);

/** One headline number with a thin bar under it. `mid`: the bar grows from the middle (50 %) to the right in blue or to the left in red. */
function Meter({ label, value, fill, color, tone = "text-ink", mid }: { label: string; value: string; fill: number; color: string; tone?: string; mid?: boolean }) {
  const f = Math.max(-1, Math.min(1, fill));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <dt className="cap text-[10px] font-bold text-mute">{label}</dt>
        <dd className={`font-display text-xl font-bold leading-none tracking-tight tabular-nums ${tone}`}>{value}</dd>
      </div>
      <span aria-hidden className="relative mt-1.5 block h-1 overflow-hidden rounded-full bg-white/[0.09]">
        {mid
          ? <span className="absolute inset-y-0 rounded-full" style={{ background: color, left: f >= 0 ? "50%" : `${50 + f * 50}%`, width: `${Math.max(2, Math.abs(f) * 50)}%` }} />
          : <span className="absolute inset-y-0 left-0 rounded-full" style={{ background: color, width: `${Math.max(3, f * 100)}%` }} />}
        {mid && <span className="absolute inset-y-0 left-1/2 w-px bg-white/60" />}
      </span>
    </div>
  );
}

/** Where the champion stands in its role's tier list. */
export type Standing = { tier: Tier; rank: number; of: number; pr: number; prMax: number; gMax: number };


/** The role switch, drawn with the game's own position icons (public/dd/position, used as masks so they take the text colour). The name stays for screen readers and on hover. */
type RoleShare = Partial<Record<Role, number>>;
function RoleLinks({ role, roles, roleHref, names, share }: { role: Role; roles: Role[]; roleHref: (r: Role) => string; names: Record<Role, string>; share?: RoleShare }) {
  // Most played role first, each with its share of the champion's games: the order and the number say where the champion is really played.
  const list = ROLES.filter((r) => roles.includes(r)).sort((a, b) => (share?.[b] ?? 0) - (share?.[a] ?? 0));
  return (
    <>
      {list.map((r) => (
        <Link key={r} href={roleHref(r)} scroll={false} aria-current={r === role ? "true" : undefined} aria-label={names[r]} title={names[r]}
          className={`role-pick ${r === role ? "btn-grad is-on" : ""}`}>
          <i aria-hidden style={{ WebkitMaskImage: `url(/dd/position/${r}.svg)`, maskImage: `url(/dd/position/${r}.svg)` }} />
          {share?.[r] != null && <span>{Math.round(share[r]! * 100)}&nbsp;%</span>}
        </Link>
      ))}
    </>
  );
}

/** The patch and sample chips, then the role switch: above the banner, or above the content when the matchup sits in the side column. */
async function RoleBar({ role, roles, roleShare, roleHref, patch, games, className = "flex flex-wrap items-start justify-between gap-2" }: { role: Role; roles: Role[]; roleShare?: RoleShare; roleHref: (r: Role) => string; patch: string; games: number; className?: string }) {
  const { t, roles: ROLE_NAME } = await L();
  const chips = (
    <p className="flex flex-wrap gap-1.5 text-xs">
      <LowSample games={games} />
    </p>
  );
  const nav = (
    <nav aria-label={t.role} className="flex flex-wrap gap-1 rounded-full bg-black/55 p-1 ring-1 ring-white/15 backdrop-blur">
      <RoleLinks role={role} roles={roles} roleHref={roleHref} names={ROLE_NAME} share={roleShare} />
    </nav>
  );
  return <div className={className}>{chips}{nav}</div>;
}

/** The face-off: both splash arts fading into a beam of light, names over them, then the stats on glass. */
async function Hero({ me, mate, foe, foe2, role, patch, data, style, roles, roleShare, roleHref, fullArt, standing, changeFoeHref }: {
  changeFoeHref?: string; standing?: Standing; me: Face; mate?: Face; foe?: Face; foe2?: Face; role: Role; patch: string; data: RealRole; style: Playstyle; roles: Role[]; roleShare?: RoleShare; roleHref: (r: Role) => string; fullArt?: boolean;
}) {
  const { t, pct, n, lang, roles: ROLE_NAME } = await L();
  const name = "font-display text-[clamp(1.6rem,4.4vw,3.25rem)] font-bold leading-[0.95] tracking-tight [text-shadow:0_4px_30px_rgb(0_0_0/0.8)]";
  // The matchup's own record against the opponent shown, when we have analysed games of it.
  const seen = foe ? style.foes.find((f) => f.champ.id === foe.id) : undefined;
  const mu = seen?.games && seen.winRate != null ? { games: seen.games, winRate: seen.winRate } : undefined;
  const mine = sheet(me.id, lang), theirs = foe ? sheet(foe.id, lang) : undefined;
  const bar = <RoleBar role={role} roles={roles} roleShare={roleShare} roleHref={roleHref} patch={patch} games={data.games} />;
  // Champion page, no lane opponent: the whole splash art, uncropped, beside the name and the numbers.
  if (fullArt && !foe) {
    return (
      <section className="card rise relative isolate overflow-hidden">
        <SkinProvider id={me.id} base={t.baseSkin}
          skins={((skinData as Record<string, { num: number; en: string; fr: string }[]>)[me.id] ?? []).map((k) => ({ num: k.num, name: k[lang] }))}>
        <div className="grid items-stretch lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,58%)]">
          <div className="relative lg:order-last">
            <SkinArt name={me.name} />
            <nav aria-label={t.role} className="absolute right-4 top-4 flex flex-wrap gap-1 rounded-full bg-black/55 p-1 ring-1 ring-white/15 backdrop-blur">
              <RoleLinks role={role} roles={roles} roleHref={roleHref} names={ROLE_NAME} share={roleShare} />
            </nav>
          </div>
          {/* Name, skin and kit, then the numbers: one column, even gaps, centred against the art. A tablet, under the art:
              the name on the left, the numbers on the right, instead of a column with half the width empty. */}
          <div className="flex min-w-0 flex-col justify-center gap-7 p-5 sm:p-7 md:max-lg:flex-row md:max-lg:items-center md:max-lg:justify-between lg:py-8 lg:pl-10 lg:pr-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <h2 className="font-display text-[clamp(2.2rem,5vw,4rem)] font-bold leading-[1.02] tracking-tight">{me.name}</h2>
                <span className="role-word">{ROLE_NAME[role]}</span>
                <LowSample games={data.games} />
              </div>
              <SkinName label="Skin" />
              <Kit championId={me.id} />
              {mate && <p className="mt-2"><Chip c={mate} pre={t.with} /></p>}
            </div>
            {/* The headline numbers, straight on the banner (no box): the tier and rank in the tier's colour, then win rate, pick rate and games as bars. */}
            <dl className="w-full max-w-[21rem] space-y-4 border-l-2 pl-5" style={{ borderColor: standing ? tierColor(standing.tier) : "rgb(255 255 255 / 0.15)" }}>
              {standing ? (
                <div className="flex items-center gap-3">
                  <TierBadge tier={standing.tier} size={46} />
                  <div className="min-w-0">
                    <dt className="cap text-[10px] font-bold text-mute">{t.stRank}</dt>
                    <dd className="font-display text-2xl font-bold leading-none tracking-tight tabular-nums" style={{ color: standing.tier === "D" ? "#d0525f" : tierColor(standing.tier) }}>
                      {standing.rank}<span className="ml-1 text-base font-semibold text-mute">/ {standing.of}</span>
                    </dd>
                  </div>
                </div>
              ) : <p className="text-xs font-semibold text-mute">{t.stUnranked}</p>}
              <Meter label={t.winRate} value={pct(data.winRate)} tone={data.winRate >= 0.5 ? "text-ally" : "text-enemy"}
                color={data.winRate >= 0.5 ? "#86b9e8" : "#e8877c"} fill={data.winRate} />
              {standing && <Meter label={t.stPick} value={pct(standing.pr)} color="var(--color-accent)" fill={standing.pr / standing.prMax} />}
              <Meter label={t.highEloGames} value={n(data.games)} color="rgb(255 255 255 / 0.45)" fill={standing ? data.games / standing.gMax : 0} />
            </dl>
          </div>
          <SkinPicker label="Skins" />
        </div>
        </SkinProvider>
      </section>
    );
  }
  if (!foe) {
    return (
      <section className="card rise relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/dd/splash/${me.id}.webp`} alt="" className="hero-l absolute inset-y-0 left-0 h-full w-full object-cover object-[50%_20%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0b14] via-[#0a0b14]/45 to-[#0a0b14]/10" />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-2 p-4 sm:p-5">{bar}</div>
        <div className="px-4 pb-6 pt-16 sm:px-6">
          <p className="cap text-[10px] font-bold text-label">{t.you} · {ROLE_NAME[role]}</p>
          <h2 className={name}><Link href={`/build/${me.id}`} className="champ-name">{me.name}</Link></h2>
          {mate && <p className="mt-2"><Chip c={mate} pre={t.with} /></p>}
          <p className="mt-3 text-xs text-mute">{t.overall(me.name, pct(data.winRate), n(data.games))}</p>
        </div>
      </section>
    );
  }
  // Facing an opponent: the two splash arts melt into each other across the band, a little darkened (the one under the pointer brightens).
  // Under each name, what that champion has the upper hand on; in the middle, the matchup's win rate bar and verdict.
  // Support facing a full bot lane: both enemies share the right half (support inside, carry outside), names side by side and a size down.
  // A carry only reads the opposing carry: no second enemy there.
  const duo = role === "UTILITY" && foe2 ? foe2 : undefined;
  const theirs2 = duo ? sheet(duo.id, lang) : undefined;
  const kind = (k: { early: number; scaling: number }) => (k.scaling - k.early >= 2 ? "late" : k.early - k.scaling >= 2 ? "early" : k.early >= 4 && k.scaling >= 4 ? "always" : "steady") as "late" | "early" | "always" | "steady";
  // Against a duo, their side of each bar is the pair's average.
  const vsB = (k: "early" | "scaling") => (theirs2 ? Math.round((theirs![k] + theirs2[k])) / 2 : theirs![k]);
  const rowsPw = mine && theirs ? [
    { label: t.earlyGame, a: mine.early, b: vsB("early") },
    { label: t.lateGame, a: mine.scaling, b: vsB("scaling") },
  ] : [];
  const foeLabel = duo ? `${foe.name} + ${duo.name}` : foe.name;
  // The balance of power between the two names: per phase, your bar runs left in blue, theirs right in red (1 to 5 each),
  // drawn like the meters of the champion page; the side ahead is lit. The bars grow from the centre on arrival.
  const power = rowsPw.length > 0 && (
    <div className="vs-pw" role="img" aria-label={rowsPw.map((r) => `${r.label}: ${me.name} ${r.a}/5, ${foeLabel} ${r.b}/5`).join(". ")}>
      {rowsPw.map((r, j) => (
        <div key={r.label} className={`vs-pw-row ${r.a > r.b ? "me-up" : r.b > r.a ? "foe-up" : ""}`}>
          <span className={`vs-meter is-me ${r.a >= 5 ? "is-max" : ""}`}><i style={{ width: `${r.a * 20}%`, "--k": j } as React.CSSProperties} /></span>
          <span className="vs-pw-label">{r.label}</span>
          <span className={`vs-meter is-foe ${r.b >= 5 ? "is-max" : ""}`}><i style={{ width: `${r.b * 20}%`, "--k": j } as React.CSSProperties} /></span>
        </div>
      ))}
    </div>
  );
  return (
    <section className={`card rise vs ${duo ? "is-duo" : ""}`}>
      <div aria-hidden className="vs-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bannerSrc(me.id)} alt="" className="vs-img is-me" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bannerSrc(foe.id)} alt="" className="vs-img is-foe" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {duo && <img src={bannerSrc(duo.id)} alt="" className="vs-img is-foe2" />}
        <span className="vs-shade" />
      </div>
      {/* Pointing at a half brightens its art and opens that champion's page on click. */}
      <Link href={`/build/${me.id}`} className="vs-zone is-me" aria-label={me.name} tabIndex={-1} />
      <Link href={`/build/${foe.id}`} className="vs-zone is-foe" aria-label={foe.name} tabIndex={-1} />
      {duo && <Link href={`/build/${duo.id}`} className="vs-zone is-foe2" aria-label={duo.name} tabIndex={-1} />}

      <div className="vs-body">
        {bar}
        <div className="vs-sides">
          <div className="vs-side is-me">
            <p className="cap text-[10px] font-bold"><span className="vs-you">{t.yourBuild}</span>{mine && kind(mine) !== "steady" && <span className="vs-kind">{t.profile[kind(mine)]}</span>}</p>
            <h2 className="vs-name" style={{ "--len": me.name.length } as React.CSSProperties}><Link href={`/build/${me.id}`} className="champ-name">{me.name}</Link></h2>
            {mate && <p className="mt-1.5"><Chip c={mate} pre={t.with} /></p>}
          </div>
          {power}
          {duo ? (
            // The two enemies side by side, each name under its own art; the role tag over each says who is who.
            <div className="vs-side is-foe vs-duo">
              {changeFoeHref && <p className="vs-duo-change"><Link href={changeFoeHref} scroll={false} className="vs-change">{t.changeFoe}</Link></p>}
              {[{ c: foe, r: ROLE_NAME.UTILITY }, { c: duo, r: "ADC" }].map(({ c, r }) => (
                <div key={c.id} className="vs-duo-one">
                  <p className="cap text-[10px] font-bold text-enemy">{r}</p>
                  <p className="vs-name is-duo" style={{ "--len": Math.max(foe.name.length, duo.name.length) } as React.CSSProperties}><Link href={`/build/${c.id}`} className="champ-name">{c.name}</Link></p>
                </div>
              ))}
            </div>
          ) : (
          <div className="vs-side is-foe">
            <p className="cap text-[10px] font-bold text-enemy">
              {changeFoeHref && <Link href={changeFoeHref} scroll={false} className="vs-change">{t.changeFoe}</Link>}
              {theirs && kind(theirs) !== "steady" && <span className="vs-kind">{t.profile[kind(theirs)]}</span>}
            </p>
            <p className="vs-name" style={{ "--len": foe.name.length } as React.CSSProperties}><Link href={`/build/${foe.id}`} className="champ-name">{foe.name}</Link></p>
          </div>
          )}
        </div>
        <div className="vs-score">
          {mu && (
            <div className="vs-wr" role="img" aria-label={`${me.name} ${pct(mu.winRate)}, ${foe.name} ${pct(1 - mu.winRate)}`}>
              <b className="text-ally">{pct(mu.winRate)}</b>
              <span className="vs-bar" style={{ "--w": `${(mu.winRate * 100).toFixed(1)}%` } as React.CSSProperties}><i /></span>
              <b className="text-enemy">{pct(1 - mu.winRate)}</b>
            </div>
          )}
          <p className="vs-verdict">
            <strong className={VERDICT_TONE[style.verdict]}>{style.verdict === "unknown" ? t.tooFew : t.matchup[style.verdict]}</strong>
            <span>{mu ? t.analysed(n(mu.games)) : t.overall(me.name, pct(data.winRate), n(data.games))}</span>
          </p>
        </div>
      </div>
    </section>
  );
}

/** The jungle companion a champion starts with most often, and its share of the starts that take one. */
function petOf(starts: { items: number[]; share: number }[] = []) {
  const by = new Map<number, number>();
  for (const s of starts) for (const p of PETS) if (s.items.includes(p)) by.set(p, (by.get(p) ?? 0) + s.share);
  const all = [...by.values()].reduce((a, b) => a + b, 0);
  const [id, share] = [...by].sort((a, b) => b[1] - a[1])[0] ?? [];
  return id ? { id, share: share / all } : undefined;
}

function maxOrder(order: string) {
  const at: Record<string, number> = {};
  const count: Record<string, number> = { Q: 0, W: 0, E: 0 };
  [...order].forEach((c, i) => { if (c in count && ++count[c] === 5) at[c] = i; });
  return ["Q", "W", "E"].sort((a, b) => (at[a] ?? 99) - (at[b] ?? 99));
}


const mmss = (m: number) => { const s = Math.round(m * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** Junglers only, third column of "Before the game": where and when this champion gets its first lane kills (analyze.py gank_profile), on the Rift. */
async function JungleBlock({ championId, championName, keystone, foe, pet }: { championId: string; championName: string; keystone?: number; foe?: { id: string; name: string }; /** The companion it starts with most often (only drawn where the 3D models are on). */ pet?: { id: number; share: number } }) {
  const { t, n, pct, lang } = await L();
  const all = gankProfile(championId);
  if (!all || all.games < 30) return null;
  const k = keystone !== undefined ? all.byKeystone?.[keystone] : undefined;
  const g = k && k.games >= 100 ? k : all;
  // Where the first successful gank goes, and where the jungler starts (analyze.py, champion-wide). Older data without them: lane kills before 10:00.
  const fg = all.firstGank;
  const share = fg ? { TOP: fg.TOP?.share ?? 0, MIDDLE: fg.MIDDLE?.share ?? 0, BOTTOM: fg.BOTTOM?.share ?? 0 } : g.lanes;
  const lanes = (["TOP", "MIDDLE", "BOTTOM"] as const).map((l) => ({ l, v: share[l] ?? 0 }));
  const best = lanes.reduce((a, b) => (b.v > a.v ? b : a));
  const them = foe ? gankProfile(foe.id) : undefined;
  return (
    <div className="kit-col kit-jg">
      <p className="kit-title">{fg ? t.firstGankIn : t.killsIn}<span>{t.games(n(all.games))}</span></p>
      <div className="kit-body">
        <JungleMap simple lanes={share} best={best.l} laneNames={t.laneShort} campNames={t.camps} epicNames={t.epics} />
      </div>
      {/* Every measured start and first-gank lane, with how often and how well: the map shows the main ones, this says them all. */}
      {(all.starts || fg) && (
        <div className="jg-table">
          {[
            { title: t.startAt, rows: Object.entries(all.starts ?? {}).map(([k, s]) => ({ k, name: t.camps[k as Camp], ...s! })) },
            { title: t.firstGankShort, rows: Object.entries(fg ?? {}).map(([k, s]) => ({ k, name: t.laneShort[k as "TOP"], ...s! })) },
          ].filter((c) => c.rows.length).map((c) => (
            <div key={c.title}>
              <p className="jg-th"><span>{c.title}</span><span>{t.winShort}</span></p>
              <ul>
                {c.rows.filter((r) => r.share >= 0.02).sort((a, b) => b.share - a.share).slice(0, 3).map((r) => (
                  <li key={r.k}>
                    <span className="jg-n">{r.name}</span>
                    <span className="jg-bar"><i style={{ width: `${Math.round(r.share * 100)}%` }} /></span>
                    <b>{pct(r.share, 0)}</b>
                    <span className={`jg-w ${r.winRate >= 0.51 ? "is-up" : r.winRate <= 0.49 ? "is-down" : ""}`}>{pct(r.winRate, 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {/* Its usual jungle companion, small, under the table: opens the companion's item page. */}
          {pet && LOCAL_3D && (() => {
            const tip = t.petTip(itemText(pet.id, lang)?.name ?? "", pct(pet.share, 0));
            return (
              <Link href={`/item/${pet.id}`} className="jg-pet" title={tip} aria-label={tip}>
                <Model3D src={PET_MODEL[pet.id]} turn={false} minHeight={0} orbit={ITEM_VIEW.orbit} sway={ITEM_VIEW.sway} period={7000} style={{ width: "100%", height: "100%" }} />
              </Link>
            );
          })()}
        </div>
      )}
      <p className="kit-foot jg-line">
        <span><b>{pct(g.before4, 0)}</b> {t.before4Short}</span>
        {g.firstKill !== null && <span><b>{mmss(g.firstKill)}</b> {t.firstKillShort}</span>}
        {foe && them?.firstKill != null && (
          <span className="is-them"><Icon kind="champion" id={foe.id} alt={foe.name} size={18} className="!rounded-full" /><b>{mmss(them.firstKill)}</b> {foe.name}</span>
        )}
      </p>
    </div>
  );
}

export async function BuildView({
  championId, championName, patch, role, data, roles, roleShare, roleHref, build, style, fullArt, standing, afterHero, changeFoeHref, enemies = [], start, pickFoes,
}: {
  /** Champion page: the reader can add enemies to "who is taking over?" (`added`: the ones they added, removable). */
  pickFoes?: { added: string[]; champions: { id: string; name: string }[] };
  /** Champion page with an opponent set: where "change" leads (the page without it). */
  changeFoeHref?: string;
  /** Rendered right under the banner (the matchup picker on the champion page). */
  afterHero?: React.ReactNode;
  standing?: Standing;
  /** Data Dragon id, e.g. "Kaisa": used for the ability icons. */
  championId: string;
  championName: string;
  patch: string;
  role: Role;
  data: RealRole;
  roles: Role[];
  roleShare?: Partial<Record<Role, number>>;
  roleHref: (r: Role) => string;
  build: Build;
  style: Playstyle;
  /** Champion page: show the whole splash art in the banner while no lane opponent is set. */
  fullArt?: boolean;
  /** The enemy team, for the build that follows the game: one answer per enemy who could take over. */
  enemies?: ChampInfo[];
  /** Live game: its start time (epoch ms), so the build knows which item is being bought now. */
  start?: number;
}) {
  // Your direct lane opponent (same role), and in bot lane the other one beside them.
  const laners = style.foes.filter((f) => f.where === "lane");
  const foe = laners.find((f) => f.role === role) ?? laners[0];
  const foe2 = laners.find((f) => f !== foe);
  const { lang, t, pct } = await L();
  const steps = buildSteps(build, data, (id) => item(id)?.gold ?? 0);
  const jungler = style.foes.find((f) => f.where === "jungle");
  const plan = lanePlan({ me: { id: championId, name: championName }, role, mate: style.mate, laners: laners.map((f) => f.champ),
    jungler: jungler && { ...jungler.champ, keystone: jungler.keystone }, kit: (id) => sheet(id, lang), profiles, ranged: isRanged, partnerLine: style.partner,
    ganks: gankProfile, runeName: (id) => rune(id, lang)?.name, lang });
  // Bot lane threats: a support has to play around both enemies, so it gets one "danger" per enemy (support, then carry);
  // a carry gets the opposing carry's, even when the support hits harder. Same wording as the plan's own danger tip.
  const dangerOf = (c: { id: string; name: string }): PlanTip | undefined => {
    const k = sheet(c.id, lang);
    return k && { kind: "danger", champ: c.id, label: `Danger · ${c.name}`, title: k.danger, text: `${k.when[0].toUpperCase()}${k.when.slice(1)}. ${gist(k.notes[1] ?? "")}` };
  };
  const threats = role === "UTILITY" && foe && foe2 ? [foe, foe2] : role === "BOTTOM" && foe ? [foe] : undefined;
  const at = plan.findIndex((p) => p.kind === "danger");
  if (threats && at >= 0) plan.splice(at, 1, ...threats.map((f) => dangerOf(f.champ)).filter((x): x is PlanTip => !!x));
  // Power over the game, from the champion sheets (1 to 5): who is stronger early, who scales, and what kind of champion each one is.
  const mine = sheet(championId, lang), theirs = foe ? sheet(foe.champ.id, lang) : undefined;
  const power = mine && theirs && foe ? { mine, theirs, foe: foe.champ, early: Math.sign(mine.early - theirs.early), late: Math.sign(mine.scaling - theirs.scaling) } : undefined;
  const rune0 = data.runes[0], skills = data.skillOrder[0], spells0 = data.spells[0];
  // The rune page as the game shows it: every rune of both trees, the ones taken lit and ringed in gold, the rest greyed.
  const runePage = (r: typeof rune0, cls: string) => (
              <div className={`kit-body rp ${cls}`}>
                <div className="rp-tree" style={{ "--c": treeColor(r.primary) } as React.CSSProperties}>
                  <p className="rp-name"><RuneIcon id={r.primary} size={18} className="!rounded-full !bg-transparent" />{rune(r.primary, lang)?.name}</p>
                  {(RUNE_TREES[r.primary] ?? []).map((row, i) => (
                    <div key={i} className={`rp-row ${i === 0 ? "is-key" : ""}`}>
                      {row.map((id) => {
                        const on = id === r.keystone || r.perks.includes(id);
                        return <span key={id} className={`rp-rune ${on ? "is-on" : ""}`}><RuneIcon id={id} size={i === 0 ? 36 : 28} /></span>;
                      })}
                    </div>
                  ))}
                </div>
                <div className="rp-tree" style={{ "--c": treeColor(r.secondary) } as React.CSSProperties}>
                  <p className="rp-name"><RuneIcon id={r.secondary} size={18} className="!rounded-full !bg-transparent" />{rune(r.secondary, lang)?.name}</p>
                  {(RUNE_TREES[r.secondary] ?? []).slice(1).map((row, i) => (
                    <div key={i} className="rp-row">
                      {row.map((id) => <span key={id} className={`rp-rune ${r.perks2.includes(id) ? "is-on" : ""}`}><RuneIcon id={id} size={28} /></span>)}
                    </div>
                  ))}
                  <div className="rp-shards">
                    {SHARD_ROWS.map((row, j) => (
                      <div key={j} className="rp-row">
                        {row.map((sh, k) => (
                          <span key={k} className={`rp-shard ${r.shards[j] === sh ? "is-on" : ""}`}>
                            <Tip end title={shard(sh, lang)} aside={t.shard[j]}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={`/dd/shard/${sh}.png`} alt={shard(sh, lang)} width={20} height={20} />
                            </Tip>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
  );
  // A second rune page worth its own tab: played at least half as often as the first, on 150 games or more, within 2 points of win rate.
  const r1 = data.runes[1], f = fmt(lang);
  const runeAlt = rune0 && r1 && r1.games >= 150 && r1.share >= rune0.share * 0.5 && Math.abs(r1.winRate - rune0.winRate) <= 0.02 ? r1 : undefined;
  const hasJungle = role === "JUNGLE" && (gankProfile(championId)?.games ?? 0) >= 30;
  // The lane plan's tips: each is its short order; the why (and the jungler's numbers) opens on hover or focus.
  const planItem = (p: (typeof plan)[number], i: number, card: boolean) => (
    <li key={`${p.label}-${i}`} tabIndex={0} className={card ? "lp-card" : "lp-item"} style={{ "--c": TIP[p.kind] } as React.CSSProperties}>
      {card ? (
        <>
          <span className="lp-card-head">
            {p.champ ? <Icon kind="champion" id={p.champ} alt="" size={18} className="!rounded-full" />
              : <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="lp-mark">{TIP_MARK[p.kind]}</svg>}
            <span className="lp-title">{p.title}</span>
          </span>
          {/* For someone new to the game, "the push" means nothing: a wave tip draws where the two waves meet. */}
          {p.at && <LaneSketch at={p.at} fr={lang === "fr"} />}
          <span className="lp-blurb">{p.text}</span>
        </>
      ) : (
        <>
          {p.champ ? <Icon kind="champion" id={p.champ} alt="" size={18} className="!rounded-full" />
            : <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="lp-mark">{TIP_MARK[p.kind]}</svg>}
          <span className="lp-title">{p.title}</span>
        </>
      )}
      <span role="tooltip" className="lp-tip">
        <span className="lp-label">{p.label}</span>
        {p.at && <LaneSketch at={p.at} fr={lang === "fr"} caption />}
        <span className="lp-text">{p.text}</span>
        {p.stats && (
          <span className="lp-stats">
            {p.stats.map(([v, l]) => <span key={l}><b>{v}</b> {l}</span>)}
          </span>
        )}
      </span>
    </li>
  );
  // The lane plan's tips. As chips (junglers): the short order, the why opens on hover or focus. As cards (inside "before the game"): the why is written out.
  // Top, mid and bot: the lane's own picture stands beside the tips, with the stretch to stand in lit up (junglers keep the chips).
  const lane = role === "TOP" ? "TOP" : role === "MIDDLE" ? "MIDDLE" : role === "BOTTOM" || role === "UTILITY" ? "BOTTOM" : undefined;
  const waveAt = lane && !hasJungle ? plan.find((p) => p.at)?.at : undefined;
  // Beside the lane's picture the tips are short enough to be written out in full, each on its own note: no hover card.
  const planRow = (p: (typeof plan)[number], i: number) => (
    <li key={`${p.label}-${i}`} className="lp-row" style={{ "--c": TIP[p.kind] } as React.CSSProperties}>
      <span className="lp-row-mark">
        {p.champ ? <Icon kind="champion" id={p.champ} alt="" size={26} className="!rounded-full" />
          : <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{TIP_MARK[p.kind]}</svg>}
      </span>
      <span className="min-w-0">
        <span className="lp-label">{p.label}</span>
        <span className="lp-title">{p.title}</span>
        <span className="lp-row-text">{p.text}</span>
        {p.stats && <span className="lp-stats">{p.stats.map(([v, l]) => <span key={l}><b>{v}</b> {l}</span>)}</span>}
      </span>
    </li>
  );
  const planList = plan.length > 0 && (waveAt ? (
    <div className="lp-duo">
      <LaneMap lane={lane!} at={waveAt} champ={championId} foe={foe?.champ.id} fr={lang === "fr"} />
      <ol className="lp-rows">{plan.map(planRow)}</ol>
    </div>
  ) : <ol className={hasJungle ? "lp-list" : "lp-cards"}>{plan.map((p, i) => planItem(p, i, !hasJungle))}</ol>);
  const planInKit = !!planList && !hasJungle;
  return (
    <div className="bv space-y-5">
      {/* The first screen: banner, lane plan and "before the game" fill the window exactly, so the next section starts below the fold instead of being cut. */}
      <div className="bv-first">
      <Hero me={{ id: championId, name: championName }} mate={style.mate} foe={foe?.champ} foe2={foe2?.champ}
        role={role} patch={patch} data={data} style={style} roles={roles} roleShare={roleShare} roleHref={roleHref} fullArt={fullArt} standing={standing} changeFoeHref={changeFoeHref} />
      {afterHero}

      {/* Junglers keep the lane plan as one slim line under the banner (their "before the game" already holds the map); everyone else finds it inside "before the game", under the skill order and the spells, so the first screen is one block shorter. */}
      {planList && hasJungle && (
        <section className="rise lp" style={{ "--i": 1 } as React.CSSProperties} aria-label={t.lanePlan}>
          <h3 className="lp-head">{t.lanePlan}</h3>
          {planList}
        </section>
      )}

      {/* What to lock in before the game: runes, skill order, summoner spells. Three columns on shared title and footer lines. */}
      <section className={`rise kit ${hasJungle ? "has-map" : ""}`} style={{ "--i": 2 } as React.CSSProperties}>
        <div className="kit-main">
        <h3 className="hud"><span className="hud-n auto" />{t.loadout}</h3>
        <div className="kit-grid">
          {rune0 && (
            // Two rune pages that are both really played (the second one at least half as often as the first, with a close win rate)
            // get two tabs: the player picks the one that fits their style. Pure CSS (radio + :has), no script.
            <div className={`kit-col ${runeAlt ? "rp-switch" : ""}`}>
              <p className="kit-title">{t.runes}{(runeAlt ? [rune0, runeAlt] : [rune0]).map((r, i) => (
                runeAlt ? <span key={i} className={`rp-foot-${i}`}>{pct(r.share, 0)} {t.play} · {t.games(f.n(r.games))}</span>
                  : <span key={i}><b className={r.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{pct(r.winRate)}</b> {t.win} · {pct(r.share, 0)} {t.play}</span>
              ))}</p>
              {/* The two pages as tabs above the runes: each names its page and shows its win rate; the chosen one takes its tree's colour. */}
              {runeAlt && (
                <div className="rp-tabs" role="radiogroup" aria-label={t.runes}>
                  {[rune0, runeAlt].map((r, i) => {
                    const id = rune0.keystone === runeAlt.keystone ? r.secondary : r.keystone;
                    const tree = rune0.keystone === runeAlt.keystone ? r.secondary : r.primary;
                    return (
                      <label key={i} className="rp-tab" style={{ "--c": treeColor(tree) } as React.CSSProperties}>
                        <input type="radio" name={`rp-${championId}-${role}`} className={`rp-in-${i}`} defaultChecked={i === 0} />
                        <RuneIcon link={false} id={id} size={22} className="!rounded-full !bg-transparent" />
                        <span className="rp-tab-name">{rune(id, lang)?.name}</span>
                        <b className={r.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{pct(r.winRate)}</b>
                      </label>
                    );
                  })}
                </div>
              )}
              {runePage(rune0, "rp-page-0")}
              {runeAlt && runePage(runeAlt, "rp-page-1")}
              <p className="kit-foot">
                {runeAlt ? null : data.runes.slice(1, 2).map((o, i) => (
                  <span key={i} className="inline-flex items-center gap-2">
                    <span className="cap text-[9px] font-bold">{t.or}</span><RuneIcon id={o.keystone} size={22} />
                    <span><span className="font-semibold text-ink">{rune(o.keystone, lang)?.name}</span> · {pct(o.winRate)} {t.win} · {pct(o.share, 0)} {t.play}</span>
                  </span>
                ))}
              </p>
            </div>
          )}
          <div className="kit-stack">
          {skills && (
            <div className="kit-col">
              <p className="kit-title">{t.maxOrder}{<span><b className={skills.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{pct(skills.winRate)}</b> {t.win} · {pct(skills.share, 0)} {t.play}</span>}</p>
              {/* Only which spell to max first, second and third: three round icons joined by a line. */}
              <div className="kit-body">
                <ol className="sko" aria-label={`${t.maxOrder}: ${maxOrder(skills.order).join(" › ")}`}>
                  {maxOrder(skills.order).map((k, i) => (
                    <li key={k} className={`sko-step ${i === 0 ? "is-first" : ""}`} style={{ "--k": i } as React.CSSProperties}>
                      <span className="sko-n">{t.nth[i]}</span>
                      <span className="sko-ic"><AbilityIcon championId={championId} k={k} size={i === 0 ? 42 : 36} /></span>
                      <span className="sko-k" aria-hidden>{k}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <p className="kit-foot">
                {data.skillOrder.slice(1, 2).map((o, j) => (
                  <span key={j}><span className="cap text-[9px] font-bold">{t.or}</span> <span className="font-display font-bold text-ink">{maxOrder(o.order).join(" › ")}</span> · {pct(o.winRate)} {t.win} · {pct(o.share, 0)} {t.play}</span>
                ))}
              </p>
            </div>
          )}
          {spells0 && (
            <div className="kit-col">
              <p className="kit-title">{t.summonerSpells}</p>
              <div className="kit-body spl-row">
                <span className="spl flex gap-2.5">{spells0.spells.map((s) => <SpellIcon key={s} id={s} size={36} />)}</span>
                <div><p className="text-[13px] font-semibold leading-tight">{spells0.spells.map((s) => spell(s, lang)?.name).join(" + ")}</p>
                <p className="mt-1 text-[11px] text-mute"><b className={spells0.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{pct(spells0.winRate)}</b> {t.win} · {pct(spells0.share, 0)} {t.play}</p></div>
              </div>
              <p className="kit-foot">
                {data.spells.slice(1, 2).map((alt, j) => (
                  <span key={j}><span className="cap text-[9px] font-bold">{t.or}</span> <span className="font-semibold text-ink">{alt.spells.map((s) => spell(s, lang)?.name).join(" + ")}</span> · {pct(alt.share, 0)}</span>
                ))}
              </p>
            </div>
          )}
          </div>
        </div>
        {/* The lane plan across the whole width under the runes, skill order and spells: its map and tips side by side, so neither column grows tall and leaves the other empty. */}
        {planInKit && (
          <div className="kit-plan">
            <h3 className="hud"><span className="hud-n auto" />{t.lanePlan}</h3>
            {planList}
          </div>
        )}
        </div>
        {/* Junglers: the Rift beside it, under its own title. */}
        {hasJungle && (
          <div className="kit-side">
            <h3 className="hud"><span className="hud-n auto" />{t.jungle}</h3>
            <JungleBlock championId={championId} championName={championName} keystone={rune0?.keystone} foe={foe?.role === "JUNGLE" ? foe.champ : undefined} pet={petOf(data.starter)} />
          </div>
        )}
      </section>
      </div>

      <Timeline build={build} steps={steps} backs={firstBackPlan(data.firstBack, foe && { name: foe.champ.name, firstBack: foe.firstBack })}
        phases={power && { early: power.early, late: power.late, foe: power.foe.name }}
        coach={<Coach build={build} data={data} me={championName} enemies={enemies} start={start} pickFoes={pickFoes} />} />
    </div>
  );
}


export async function NoBuildData({ championName, children }: { championName: string; children?: ReactNode }) {
  const { t } = await L();
  return (
    <div className="card space-y-5 px-5 py-8">
      <h2 className="text-2xl font-extrabold tracking-tight">{t.noData(championName)}</h2>
      <p className="mt-2 max-w-prose text-mute">{t.noDataText(championName)}</p>
      {children}
    </div>
  );
}