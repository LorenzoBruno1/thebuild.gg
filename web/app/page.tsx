import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, SITE, author } from "@/lib/seo";
import { Faq } from "@/components/Faq";
import { GAMES } from "@/lib/brand";
import { REGIONS } from "@/lib/regions";
import { TierBadge } from "@/components/TierBadge";
import { Logo, Mark } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { SearchForm } from "@/components/SearchForm";
import { PatchChampions } from "@/components/home/PatchChampions";
import { HomeTierList, type HomeTierRow } from "@/components/home/HomeTierList";
import { ProBuilds, ProChamps, type ProGame } from "@/components/home/ProHome";
import { Bracket, Champion, type Esports } from "@/components/home/Esport";
import esports from "@/data/esports.json";
import probuilds from "@/data/probuilds.json";
import patchNotes from "@/data/patch-notes.json";
import { abilities, allChampions, championById } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { TIER_ROLES, TIERS, partner, partnerRows, tierlist } from "@/lib/tierlist";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { AccountLink } from "@/components/AccountLink";
import { HomeHeader } from "@/components/HomeHeader";
import { NavPill } from "@/components/NavPill";
import { LangSwitch } from "@/components/LangSwitch";
import { AdaptDock } from "@/components/home/AdaptDock";
import { drafts } from "@/components/home/heroDrafts";
import { singles } from "@/components/home/shots";
import "./home-hero.css";

// The first screen's field: item, x %, y %, size px, blur px, opacity. Still blurs and a slow drift on the compositor only, so it stays light.
const FIELD: [id: number, x: number, y: number, s: number, b: number, o: number][] = [
  // The four sharp ones are a little larger now that every icon has a 256px source; nothing mid-distance is blurred.
  [3031, 20, 30, 90, 0, 1], [3089, 80, 27, 96, 0, 1], [3153, 12, 58, 78, 0, 1], [3157, 88, 55, 84, 0, 1],
  // The blurred ones behind: clearly unequal and off the corners, so they do not read as four matching squares.
  [6672, 3, 24, 230, 15, 0.8], [3071, 98, 66, 260, 17, 0.8], [3742, 93, 10, 110, 6, 0.85], [3078, 7, 88, 130, 7, 0.8],
  [3135, 34, 15, 48, 0, 0.7], [3036, 67, 19, 36, 0, 0.55], [3072, 26, 47, 32, 0, 0.45], [3083, 76, 44, 36, 0, 0.5],
  [3085, 57, 12, 42, 0, 0.65], [3091, 44, 10, 26, 0, 0.45], [3110, 28, 70, 40, 0, 0.55], [3074, 61, 72, 38, 0, 0.5],
];
// Below it: a few tiny, very blurred ones in the margins of the sections (same columns), so the field fades out instead of stopping.
const MOTES: [id: number, x: number, y: number, s: number, b: number, o: number][] = [
  // No item appears twice on the page: these differ from the field above and from the helper's bubble.
  [3046, 3, 4, 34, 5, 0.4], [3102, 95, 9, 28, 6, 0.35], [3115, 1.5, 22, 22, 5, 0.3], [3124, 97, 30, 36, 7, 0.35], [3156, 48, 37.5, 24, 6, 0.3],
  [3004, 2.5, 47, 30, 6, 0.35], [3033, 96, 55, 24, 5, 0.3], [3068, 50, 64.5, 26, 6, 0.3], [3100, 2, 74, 34, 7, 0.35], [3107, 97, 82, 26, 5, 0.3], [3139, 4, 93, 22, 5, 0.3], [3142, 94, 96, 30, 6, 0.3],
];

const T = dict(
  {
    patchLabel: "Patch", gamesLabel: "high-elo games analysed",
    title: <>The perfect <span className="text-accent">build</span> for every situation</>,
    hint: "Type your Riot ID during champ select, or search a champion.",
    lead: "Type your Riot ID in champ select or on the loading screen. We read both teams and build for this exact game.",
    shop: "Shop",
    tierList: "Tier list", patch: (p: string) => `Patch ${p}`, fullTierList: "Detailed tier list",
    tierNote: (games: string) => `ranked inside each role from ${games} high-elo games`,
    allRoles: "All", colChampion: "Champion", colTier: "Tier", colPick: "Pick rate", colGames: "Games",
    patchTitle: "Patch changes", buffs: "Buffs", basic: "Basic attack", nerfs: "Nerfs", adjusted: "Adjusted", items: "Items",
    released: (d: string) => `Released ${d}`, source: "Full patch notes",
    counters: "Best counter picks", countersSub: "By role", beats: "beats",
    countersCaption: "Best lane counter picks of the patch, three per role",
    live: "Live game", liveSub: "Example", yourTeam: "Your team", enemyTeam: "Enemy team", you: "You",
    core: "Core build", rush: "Rush", adapt: "Adapt", matchup: "Matchup",
    liveNote: "Real numbers for Kayn jungle into this comp. Your own game gets the same, the moment you search.",
    champions: "Champions", builds: (n: number) => `${n} builds`, buildVsComp: "Build vs a comp",
  },
  {
    fr: {
      patchLabel: "Patch", gamesLabel: "parties high-elo analysées",
      title: <>Le <span className="text-accent">build</span> parfait pour chaque situation</>,
      hint: "Entre ton Riot ID pendant la sélection des champions, ou cherche un champion.",
      lead: "Entre ton Riot ID pendant la sélection des champions ou l'écran de chargement. On lit les deux équipes et on construit le build de cette partie.",
      shop: "Boutique",
      tierList: "Tier list", patch: (p: string) => `Patch ${p}`, fullTierList: "Tier list détaillée",
      tierNote: (games: string) => `classement par rôle sur ${games} parties high-elo`,
      allRoles: "Tous", colChampion: "Champion", colTier: "Tier", colPick: "Pick rate", colGames: "Parties",
      patchTitle: "Changements du patch", buffs: "Buffs", basic: "Attaque de base", nerfs: "Nerfs", adjusted: "Ajustés", items: "Objets",
      released: (d: string) => `Sorti le ${d}`, source: "Toutes les notes du patch",
      counters: "Meilleurs counter picks", countersSub: "Par rôle", beats: "bat",
      countersCaption: "Meilleurs counter picks de lane du patch, trois par rôle",
      live: "Partie en cours", liveSub: "Exemple", yourTeam: "Ton équipe", enemyTeam: "Équipe adverse", you: "Toi",
      core: "Build de base", rush: "Rush", adapt: "Adapter", matchup: "Matchup",
      liveNote: "Vrais chiffres pour Kayn jungle contre cette compo. Ta partie reçoit la même chose dès que tu la cherches.",
      champions: "Champions", builds: (n: number) => `${n} builds`, buildVsComp: "Build contre une compo",
    },
  },
);

type Txt = (typeof T)["en"];

/** Section header as a broadcast lower third: an accent label block, a muted context block, a hairline. */
/** `end`: the title sits at the right end of the row, the line runs before it. */
const ESPORTS = esports as unknown as Esports;
const PRO_GAMES = (probuilds as unknown as { games: ProGame[] }).games;

function Bar({ label, sub, href, cta, id, end }: { label: string; sub?: string; href?: string; cta?: string; id?: string; end?: boolean }) {
  return (
    <div id={id} className={`flex scroll-mt-6 items-center gap-3 ${end ? "min-[1120px]:flex-row-reverse" : ""}`}>
      {/* On a phone the small line under the title goes under it rather than squeezing it onto two lines. */}
      <h2 className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 font-cond text-base font-bold uppercase tracking-[0.08em]">
        <span aria-hidden className="size-1.5 -translate-y-0.5 self-center rounded-full bg-accent" />
        <span className="whitespace-nowrap text-ink">{label}</span>
        {sub && <span className="whitespace-nowrap text-sm text-mute">{sub}</span>}
      </h2>
      <span aria-hidden className="h-px flex-1 bg-line" />
      {href && (
        <Link href={href} className="font-cond text-sm font-bold uppercase tracking-[0.08em] text-mute transition-colors hover:text-ink">
          {cta} <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  );
}


/** Keep "67 %" and "17 s" on one line. */
const nbsp = (x: string) => x.replace(/ (%|s\b)/g, "\u00a0$1");

/** Layout and glass of the tier/patch row, sent inside the page itself: Safari sometimes keeps an older stylesheet in dev,
 * and this row must not fall apart when it does. */
const TRIO_CSS = `/* Frosted glass panels (home tier list and patch columns): a translucent pane that blurs the colour behind it,
   a light top edge and a soft drop shadow. -webkit- prefix for Safari. */
.glass {
  background: linear-gradient(160deg, rgb(255 255 255 / 0.10), rgb(255 255 255 / 0.04) 38%, rgb(255 255 255 / 0.02));
  -webkit-backdrop-filter: blur(24px) saturate(170%);
  backdrop-filter: blur(24px) saturate(170%);
  border: 1px solid rgb(255 255 255 / 0.07);
  box-shadow: 0 24px 60px -24px rgb(0 0 0 / 0.75);
}
/* The colour behind the glass: soft blobs of green, teal and amber so the frosting has something to blur. */
.glass-backdrop {
  background:
    radial-gradient(48% 70% at 14% 40%, rgb(61 160 84 / 0.30), rgb(61 160 84 / 0.10) 45%, transparent 75%),
    radial-gradient(44% 66% at 52% 60%, rgb(40 130 170 / 0.24), rgb(40 130 170 / 0.08) 45%, transparent 75%),
    radial-gradient(42% 64% at 88% 38%, rgb(200 150 60 / 0.20), rgb(200 150 60 / 0.07) 45%, transparent 75%),
    radial-gradient(36% 54% at 70% 92%, rgb(150 80 170 / 0.14), transparent 75%);
  filter: blur(48px);
}
/* First screen: the search on top, then tier list | patch champions | patch items filling what is left of the window,
   each list scrolling inside its card. Two headings: the tier list, and the patch changes over the two patch columns. */
.home-trio { display: grid; gap: 0.6rem 1rem; grid-template-areas: "ha" "tl" "hb" "pc" "pi"; }
.home-trio > * { min-width: 0; }
@media (max-width: 1119.98px) {
  .pc-body { min-height: 0 !important; flex: 1 1 auto !important; }
  .pc-in { position: static !important; overflow: visible !important; }
  .pc-in [data-patch], .pc-in [data-patch] > div { height: auto !important; }
  .pc-in .patch-col { overflow: visible !important; }
}
@media (min-width: 1024px) { .home-trio { grid-template-columns: 1fr 1fr; grid-template-areas: "ha ha" "tl tl" "hb hb" "pc pi"; } }
@media (min-width: 1120px) {
  .first-screen { display: flex; flex-direction: column; height: calc(100svh - 4rem); min-height: 560px; }
  .first-screen > .trio-wrap { flex: 1 1 0%; min-height: 290px; display: flex; flex-direction: column; padding-bottom: 14px; }
  .home-trio { flex: 1 1 0%; min-height: 0; grid-template-columns: minmax(0, 1fr) clamp(352px, 28vw, 400px) 270px; grid-template-rows: auto minmax(0, 1fr); grid-template-areas: "ha hb hb" "tl pc pi"; }
  .home-trio > * { min-height: 0; }
  /* Patch columns scroll without a visible bar; the bottom fades out to show there is more. */
.patch-col { scrollbar-width: none; -webkit-mask-image: linear-gradient(180deg, #000 calc(100% - 26px), transparent); mask-image: linear-gradient(180deg, #000 calc(100% - 26px), transparent); }
.patch-col::-webkit-scrollbar { display: none; }
.tl-scroll { flex: 1 1 0%; min-height: 0; overflow: hidden; margin-top: 4px; padding: 2px 0 8px; container-type: inline-size; }
@container (max-width: 540px) { .tl-g { display: none; } }
@container (max-width: 400px) { .tl-pr { display: none; } }
  .tl-scroll > table { height: 100%; }
}
`;

type Kind = "buff" | "nerf" | "adjust";
type Tag = { en: string; fr: string; dir: "up" | "down" | "same"; good: boolean | null };
const NOTES = patchNotes as {
  patch: string; date: string; source: { url: string };
  champions: { id: string; kind: Kind; keys?: string[]; en: string; fr: string; changes: { k: string; tags: Tag[] }[] }[];
  items: { id: number; kind: Kind; en: string; fr: string; tags: Tag[] }[];
};
/** One change as a short chip: what moved and which way. Green when it helps the champion, red when it hurts (a higher mana cost goes up, in red). */
const tagChips = (tags: Tag[], lang: Lang) => tags.map((g) => (
  <span key={g.en} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-[3px] text-[11px] font-semibold leading-none ring-1 ${g.good === true ? "bg-accent/10 text-accent-hi ring-accent/25" : g.good === false ? "bg-enemy/10 text-enemy ring-enemy/30" : "bg-white/[0.06] text-mute ring-white/10"}`}>
    {g[lang]}<span aria-hidden className="text-[9px]">{g.dir === "up" ? "▲" : g.dir === "down" ? "▼" : "◆"}</span>
  </span>
));
const MARK: Record<Kind, { sign: string; cls: string }> = {
  buff: { sign: "▲", cls: "text-accent" }, nerf: { sign: "▼", cls: "text-enemy" }, adjust: { sign: "◆", cls: "text-mute" },
};

/** One patch column: title with the patch number, a scrolling list, a link to Riot's notes at the bottom. */
function PatchCard({ title, sub, label, area, t, children, fill }: { title: string; sub: string; label: string; area: string; t: Txt; children: React.ReactNode; fill?: boolean }) {
  return (
    <aside className="glass" style={{ gridArea: area, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: 16 }} aria-label={label}>
      <div className="flex items-baseline justify-between gap-3 border-b border-white/[0.05] px-4 py-2.5">
        <h3 className="font-cond text-sm font-bold uppercase tracking-[0.08em]">{title}</h3>
        <span className="truncate text-xs text-mute">{sub}</span>
      </div>
      {/* The list scrolls inside whatever height the tier list gives the row, so this column never makes the row taller. */}
      {/* Under 1120px the cards stack: the list then takes its own height instead of scrolling inside the page (TRIO_CSS). */}
      <div className="pc-body" style={{ position: "relative", minHeight: 200, flex: "1 1 0%" }}><div className="pc-in" style={fill ? { position: "absolute", inset: 0 } : { position: "absolute", inset: 0, overflowY: "auto", paddingBottom: 8 }}>{children}</div></div>
      <Link href="/patch" className="block border-t border-white/[0.05] py-2.5 text-center font-cond text-xs font-bold uppercase tracking-[0.08em] text-mute transition-colors hover:bg-white/[0.05] hover:text-ink">
        {t.source} <span aria-hidden>→</span>
      </Link>
    </aside>
  );
}

const groupTitle = (kind: Kind, title: string, n: number) => (
  <h4 className={`flex items-center gap-1.5 bg-white/[0.03] px-4 py-2 font-cond text-xs font-bold uppercase tracking-[0.1em] ${MARK[kind].cls}`}>
    <span aria-hidden>{MARK[kind].sign}</span> {title} <span className="text-mute">· {n}</span>
  </h4>
);

/** One changed champion or item: its icon and name, then the changes as chips (the full sentence stays as the hover title). */
const entry = (key: string, href: string, icon: React.ReactNode, name: React.ReactNode, text: string, body: React.ReactNode) => (
  <li key={key}>
    <Link href={href} title={text} className="group flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.05]">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-5 transition-colors group-hover:text-accent">{name}</span>
        {body}
      </span>
    </Link>
  </li>
);

/** Champion changes of the current patch on Summoner's Rift (data/patch-notes.json): buffs on one side, nerfs on the other (see PatchChampions). */
function PatchChampionsCard({ t, lang }: { t: Txt; lang: Lang }) {
  const list = NOTES.champions.flatMap((c) => {
    const champ = championById(c.id);
    return champ ? [{ id: champ.id, name: champ.name, kind: c.kind, text: nbsp(c[lang]),
      changes: c.changes.map((ch) => ({ k: ch.k, name: abilities(champ.id, lang)["QWER".indexOf(ch.k)]?.name ?? "", tags: ch.tags.map((g) => ({ label: g[lang], dir: g.dir, good: g.good })) })) }] : [];
  });
  return (
    <PatchCard title={t.champions} sub={String(list.length)} area="pc" label={`${t.patchTitle} · ${t.champions}`} t={t} fill>
      <PatchChampions list={list} labels={{ buffs: t.buffs, nerfs: t.nerfs, adjusted: t.adjusted, basic: t.basic, hint: "" }} />
    </PatchCard>
  );
}

/** Item changes of the current patch, same grouping. */
function PatchItems({ t, lang }: { t: Txt; lang: Lang }) {
  const groups: [Kind, string][] = [["buff", t.buffs], ["nerf", t.nerfs], ["adjust", t.adjusted]];
  return (
    <PatchCard title={t.items} sub={String(NOTES.items.length)} area="pi" label={`${t.patchTitle} · ${t.items}`} t={t}>
      {groups.map(([kind, title]) => {
        const list = NOTES.items.filter((it) => it.kind === kind);
        return list.length > 0 && (
          <div key={kind}>
            {groupTitle(kind, title, list.length)}
            <ul>
              {list.map((it) => entry(String(it.id), `/patch#i-${it.id}`, <Icon kind="item" id={it.id} alt="" size={36} className="rounded-lg ring-1 ring-white/10" />, itemText(it.id, lang)?.name, it[lang], <span className="mt-1.5 flex flex-wrap gap-1">{tagChips(it.tags, lang)}</span>))}
            </ul>
          </div>
        );
      })}
    </PatchCard>
  );
}

/** English only. What the tracker does, in the words of /faq: numbers from lib/brand and lib/regions. */
const HOME_FAQ = [
  { q: "What does thebuild.gg do?", a: "It reads your live League of Legends game from your Riot ID and gives you the build for that exact game: the items, in order, chosen for your champion, your lane opponent and both teams." },
  { q: "How do I get the build for my live game?", a: "Type your Riot ID (Name#TAG) in the search bar during champ select or on the loading screen, and pick your server. Once the game has started, the site shows the ten champions and your build." },
  { q: "Which servers does the LoL tracker work on?", a: `${REGIONS.length} servers: ${REGIONS.map((r) => r[3]).join(", ")}.` },
  { q: "Where do the builds come from?", a: `From more than ${GAMES.toLocaleString("en-US")} ranked games played at high level (Master and above), read through the Riot Games API: what those players buy, against whom, and what wins.` },
  { q: "Is thebuild.gg free?", a: "Yes, free and without ads. Nothing to install: it runs in your browser, on a computer or a phone." },
];

// Kayn jungle into three tanks: the comp triggers a rushed item, which is the point of the product.
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  // The home title names the searches a tracker wins (OP.GG's pattern); French keeps the slogan.
  return { alternates: { canonical: "/" }, ...(lang === "en" && { title: { absolute: "thebuild.gg: LoL Tracker, Live Game Builds & Tier List" },
    description: `Type your Riot ID: thebuild.gg reads your live LoL game and builds for your matchup and both teams, free, from ${GAMES.toLocaleString("en-US")}+ high-elo games.` }) };
}

export default async function Home() {
  const lang = await getLang();
  const t = T[lang];
  const f = fmt(lang);
  const roles = COMMON[lang].roles;
  const { picks } = tierlist;
  const draft = await drafts();

  // An item shown in the dock's builds never floats in the field as well.
  const built = new Set(draft.champions.flatMap((c) => c.scenes.flatMap((sc) => sc.items.map((it) => it.id))));
  // The items that arrive alone in the build below take the small seats around the name (from the ninth on): the dock makes that very bubble fly down.
  const floating = singles(draft).slice(0, FIELD.length - 8);
  const field = FIELD.map((slot, i): (typeof FIELD)[number] => (i >= 8 && floating[i - 8] ? [floating[i - 8], slot[1], slot[2], slot[3], slot[4], slot[5]] : slot))
    .filter(([id], i, all) => (i >= 8 && floating.includes(id)) || (!built.has(id) && !floating.includes(id) && all.findIndex((x) => x[0] === id) === i));
  const motes = MOTES.filter(([id]) => !built.has(id));

  // All roles in one ranking (score order), names and numbers ready for the client table. The same list as the tier
  // list page opens on (Skill Capped's tiers beside our win rates), so the two never name a different best champion;
  // a champion we have no games for is passed over, its row would read 0 %.
  const ranked = [...partnerRows].filter((r) => !r.bare).sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || b.score - a.score);
  const tierRows: HomeTierRow[] = ranked.flatMap((r) => {
    const c = championById(r.id);
    return c ? [{ id: c.id, name: c.name, role: r.role, tier: r.tier, wr: r.wr, pr: r.pr, g: r.g }] : [];
  });
  const tierFmt = { wr: tierRows.map((r) => f.pct(r.wr)), pr: tierRows.map((r) => f.pct(r.pr)), g: tierRows.map((r) => f.n(r.g)) };

  return (
    <main className="home-main">
      <JsonLd data={[
        { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "thebuild.gg", publisher: { "@id": `${SITE}/#org` } },
        { "@type": "Organization", "@id": `${SITE}/#org`, name: "thebuild.gg", url: `${SITE}/`, logo: `${SITE}/apple-icon.png` },
        { "@type": "WebPage", "@id": `${SITE}/`, url: `${SITE}/`, name: "thebuild.gg", author, isPartOf: { "@id": `${SITE}/#website` } },
      ]} />
      <HomeHeader>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <nav className="flex items-center gap-1 font-cond text-sm font-bold uppercase tracking-[0.08em]">
            {/* Under 1024px the tab bar at the bottom carries these links (components/TabBar.tsx). */}
            <NavPill href="/tier-list" className="hidden lg:block">{COMMON[lang].nav.tierList}</NavPill>
            <NavPill href="/build" className="hidden lg:block">{COMMON[lang].nav.champions}</NavPill>
            <NavPill href="/item" className="hidden lg:block">{COMMON[lang].nav.items}</NavPill>
            <NavPill href="/build" className="hidden xl:block">{COMMON[lang].nav.buildVsComp}</NavPill>
            {/* The patch page lost its pill above the title with the new first screen: it lives in the bar now, and steps aside when the bar's own search slides in. */}
            <NavPill href="/patch" className="hidden lg:block group-data-[docked=true]:lg:hidden">Patch {NOTES.patch}</NavPill>
          </nav>
          <AccountLink />
          <LangSwitch />
        </div>
      </HomeHeader>
      {/* ───────── First screen: the name and the search in a field of floating items; at the foot, a champion's build re-forming for each enemy team ───────── */}
      <section className="q-stage r-stage home-stage">
        <div className="r-field">
          {field.map(([id, x, y, s, b, o], i) => (
            <Link key={id} href={`/item/${id}`} tabIndex={-1} title={itemText(id, lang)?.name} aria-label={itemText(id, lang)?.name} className="r-spot" data-item={id} style={{ left: `${x}%`, top: `${y}%`, "--s": `${s}px`, "--o": o, "--i": i, "--d": `${7 + (i % 5) * 1.3}s`, "--dx": `${(i % 2 ? 1 : -1) * (8 + s / 12)}px`, "--dy": `${(i % 3 ? -1 : 1) * (10 + s / 14)}px` } as React.CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="r-orb orb" style={b ? { filter: `blur(${b}px)` } : undefined}><img src={`/items-hd/${id}.webp`} alt="" width={256} height={256} /></span>
            </Link>
          ))}
        </div>
        <div className="q-center">
          <h1 className="q-word rise" style={{ "--i": 0 } as React.CSSProperties}><span aria-hidden className="q-mark"><Mark className="size-full" /></span><span>the<span className="grad-text">build</span></span></h1>
          <p className="q-slogan rise" style={{ "--i": 1 } as React.CSSProperties}>{lang === "fr" ? "Le build parfait pour chaque situation" : "The perfect build for every situation"}</p>
          {/* .hero-search: the top bar watches it to know when to show its own compact search. */}
          <div className="hero-search rise relative isolate w-full text-left" style={{ "--i": 2, maxWidth: "31rem", marginTop: "clamp(24px, 4.6svh, 44px)" } as React.CSSProperties}><SearchForm variant="hero" /></div>
        </div>
        <AdaptDock draft={draft} fr={lang === "fr"} floating={floating} />
        <a href="#infos" className="home-more">{lang === "fr" ? "Tier list, patch et contres" : "Tier list, patch and counters"}
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 3v10M4 9l4 4 4-4" /></svg>
        </a>
      </section>
      <div aria-hidden className="home-motes">
        {motes.map(([id, x, y, s, b, o], i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <Link key={i} href={`/item/${id}`} tabIndex={-1} title={itemText(id, lang)?.name} style={{ left: `${x}%`, top: `${y}%`, "--s": `${s}px`, "--b": `${b}px`, "--o": o, "--i": i, "--d": `${9 + (i % 4) * 2}s`, "--dx": `${i % 2 ? 10 : -10}px`, "--dy": `${i % 3 ? -14 : 14}px` } as React.CSSProperties}><img src={`/items-hd/${id}.webp`} alt="" width={64} height={64} loading="lazy" /></Link>
        ))}
      </div>

      <div id="infos" className="first-screen">
      {/* ───────── Tier list + what the patch changed, on the first screen ───────── */}
      <section className="trio-wrap mx-auto w-full max-w-[1240px] px-3 sm:px-6" style={{ position: "relative", isolation: "isolate" }}>
        <div aria-hidden className="glass-backdrop" style={{ position: "absolute", left: -120, right: -120, top: -60, bottom: -120, zIndex: -1, pointerEvents: "none" }} />
        <style dangerouslySetInnerHTML={{ __html: TRIO_CSS }} />
        <div className="home-trio">
          <div style={{ gridArea: "ha" }}><Bar label={t.tierList} sub={t.patch(partner.patch)} /></div>
          <div style={{ gridArea: "hb" }}><Bar label={t.patchTitle} sub={`${NOTES.patch} · ${new Date(NOTES.date).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "long" })}`} end /></div>
          <div style={{ gridArea: "tl" }}><HomeTierList rows={tierRows} fmt={tierFmt}
            labels={{ all: t.allRoles, champion: t.colChampion, tier: t.colTier, winRate: COMMON[lang].winRate, pickRate: t.colPick, games: t.colGames, full: t.fullTierList, roles }} /></div>
          <PatchChampionsCard t={t} lang={lang} />
          <PatchItems t={t} lang={lang} />
        </div>
      </section>
      </div>

      <div className="mx-auto max-w-[1240px] space-y-14 px-3 pb-20 pt-10 sm:px-6">

        {/* ───────── Lane counters: one column per role, the three best counter picks of the patch in each ───────── */}
        <section>
          <Bar label={t.counters} sub={t.countersSub} />
          <ol aria-label={t.countersCaption} className="hc glass">
            {TIER_ROLES.map((r) => (
              <li key={r.id} className="hc-col">
                <h3 className="hc-role">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/dd/position/${r.id}.svg`} alt="" width={16} height={16} />{roles[r.id]}
                </h3>
                <ul>
                  {picks.filter((p) => p.role === r.id).slice(0, 3).map((p) => {
                    const a = championById(p.id), b = championById(p.vs);
                    if (!a || !b) return null;
                    return (
                      <li key={`${p.id}-${p.vs}`}>
                        <Link href={`/build/${a.id}?role=${p.role}&vs=${b.id}`} className="hc-duel" title={`${a.name} ${t.beats} ${b.name} · ${COMMON[lang].games(f.n(p.g))}`}>
                          <span className="hc-faces">
                            <Icon kind="champion" id={a.id} alt="" size={46} className="hc-win" />
                            <Icon kind="champion" id={b.id} alt="" size={26} className="hc-lose" />
                          </span>
                          <span className="hc-txt"><b>{a.name}</b><small>{t.beats} {b.name}</small></span>
                          <span className="hc-wr"><b>{f.pct(p.wr, 0)}</b><i aria-hidden><i style={{ width: `${Math.max(8, Math.min(100, ((p.wr - 0.5) / 0.2) * 100))}%` }} /></i></span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        {/* ───────── E-sport and pro builds, side by side. Each says "soon" until its data file is filled (README, "Données attendues par l'interface"): no invented results. ───────── */}
        <div className="home-duo relative isolate grid gap-x-8 gap-y-14 lg:grid-cols-2">
          <div aria-hidden className="es-orbs"><i /><i /><i /></div>
          <section>
            <Bar label={lang === "fr" ? "E-sport" : "Esports"} sub={lang === "fr" ? "le dernier titre" : "the latest title"} href="/esport" cta={lang === "fr" ? "Tout l'e-sport" : "All esports"} />
            <div className="mt-4 grid gap-3">
              {ESPORTS.featured ? <Champion f={ESPORTS.featured} lang={lang} /> : <p className="pro-soon"><b>{lang === "fr" ? "Bientôt" : "Soon"}</b>{lang === "fr" ? "Les résultats et les prochains matchs des grandes ligues arriveront ici." : "Results and upcoming matches of the major leagues will land here."}</p>}
              {ESPORTS.bracket?.length ? <Bracket games={ESPORTS.bracket} lang={lang} /> : null}
            </div>
          </section>
          <section>
            <Bar label="Pro builds" sub={lang === "fr" ? "les dernières parties des pros" : "the pros' latest games"} />
            <div className="mt-4">{PRO_GAMES.length > 0 ? <div className="pro-fill"><ProChamps games={PRO_GAMES} lang={lang} max={7} /><ProBuilds games={PRO_GAMES.slice(0, 6)} lang={lang} /></div> : <p className="pro-soon"><b>{lang === "fr" ? "Bientôt" : "Soon"}</b>{lang === "fr" ? "Les builds joués par les pros en partie classée arriveront ici." : "The builds pros play in ranked games will land here."}</p>}</div>
          </section>
        </div>
        {lang === "en" && <Faq title="thebuild.gg: questions" items={HOME_FAQ} />}
      </div>
    </main>
  );
}
