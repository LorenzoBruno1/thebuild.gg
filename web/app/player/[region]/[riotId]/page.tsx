import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, Suspense, cache } from "react";
import { Header } from "@/components/Header";
import { RelayIn, RelayOut } from "@/components/Relay";
import { Icon } from "@/components/Icon";
import { LpChart, type LpChartDay, type LpChartPoint } from "@/components/LpChart";
import { PlayerRank } from "@/components/PlayerRank";
import { PlayerForm } from "@/components/PlayerForm";
import FACES from "@/data/champ-faces.json";
import { ButtonLink, StatePanel } from "@/components/StatePanel";
import { championById, championByKey, ddVersion, rune, spell } from "@/lib/dd";
import { itemInfo, itemText } from "@/lib/items";
import { champRanks, recordChampions } from "@/lib/champLadder";
import { NewGames } from "@/components/NewGames";
import { BuildCell } from "@/components/BuildCell";
import { TIER_MARK, TierMark } from "@/components/TierMark";
import { ChampionAnalysis, type ChampSort, type ChampStat } from "@/components/ChampionAnalysis";
import { AccountAnalysis, type AnalysisGame } from "@/components/AccountAnalysis";
import { BanAdvice, laneFoes, type BanGame } from "@/components/BanAdvice";
import { TIER_ROLES, TIER_TEXT, tierlistFor, type Tier, type TierRole } from "@/lib/tierlist";
import { CountUp } from "@/components/CountUp";
import { RefreshButton } from "@/components/RefreshButton";
import { AutoRefresh } from "@/components/AutoRefresh";
import { WinCalendar, type CalDay } from "@/components/WinCalendar";
import { type BuildScore } from "@/lib/buildScore";
import { fullBuildScore } from "@/lib/buildReview";
import { dict, fmt, localeOf, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { TYPICAL, gameDelta, ladder, lpSeries, readIds, readLobby, readSolo, recordLp, unladder, writeIds, writeLobby, writeSolo, type Snap, type SoloGame } from "@/lib/lp";
import { ago, kda, lineOf, SCORE_BASE, scoreParts, summarize, type Line, type Rated, type ScoreKey, deserved, deservedOver, rankOf, scoreGap, type Deserved } from "@/lib/profile";
import { parseRiotId, regionInfo, riotIdSlug } from "@/lib/regions";
import { getSession, type Session } from "@/lib/session";
import { BANNER_FADE, BANNER_IMG, bannerSrc, isSkin } from "@/lib/skins";
import { getPrefs, type Prefs } from "@/lib/userPrefs";
import { RiotError, getAccount, getActiveGame, getMatch, getMatchIds, getMatchRaw, getRanks, getSoloRank, getSummoner, type MatchPlayer, type Rank } from "@/lib/riot";

type Props = { params: Promise<{ region: string; riotId: string }>; searchParams: Promise<{ q?: string; view?: string; sort?: string; form?: string }> };

const QUEUES: Record<number, string> = { 420: "Solo/Duo", 440: "Flex", 400: "Normal", 430: "Normal", 490: "Quickplay", 450: "ARAM", 1700: "Arena", 1900: "URF", 900: "ARURF" };
const TABS = [["all", undefined], ["solo", 420], ["flex", 440], ["aram", 450]] as const;

const T = dict(
  {
    meta: (id: string) => `${id} profile`, metaNone: "Profile",
    busy: (what: string) => `Riot's servers are busy: ${what} could not be loaded. Reload the page in a few seconds.`,
    history: "the match history",
    unranked: "Unranked", w: "W", l: "L", lp: "LP",
    tier: (x: string) => x,
    champPerf: "Champion performance",
    remake: "Remake", victory: "Victory", defeat: "Defeat", blue: "Blue side", red: "Red side", kills: "kills",
    obj: { tower: ["Tower", "Towers"], dragon: ["Dragon", "Dragons"], baron: ["Baron", "Barons"], horde: ["Grub", "Grubs"], riftHerald: ["Herald", "Heralds"] } as Record<string, [string, string]>,
    cols: ["Place", "Player, spells and runes", "Items", "Score line", "CS per minute and kill participation", "Damage", "Score"],
    hidden: "Hidden player", kp: "KP", damage: (k: string) => `${k}K damage`,
    ord: (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`,
    keystone: "Keystone", secondTree: "Secondary tree",
    other: "Other", perfect: "Perfect KDA", vision: "vision", vs: "VS", against: (n: string) => `against ${n}`,
    noGames: "No recent games in this queue.",
    bans: "Bans", bannedChamp: (n: string) => `${n} (banned)`,
    perfectBuild: "Perfect build", perfectShort: "Perfect", build: "Build",
    buildHelp: "Build score: your finished items compared with the build thebuild.gg recommends for this champion, this role and this enemy comp. 100% is a perfect build (games with fewer than 3 finished items are not rated).",
    titles: "Titles", level: (n: number) => `level ${n}`,
    perfectBuilds: "Perfect builds", perfectShortBuilds: "Perfect", avgShort: "avg.", champRankHelp: (n: number) => `Rank on this champion among the ${n} players thebuild.gg tracks who played it at least 5 ranked solo games (by solo rank, then games played).`, avgBuild: "avg. build", avgScore: "Avg. score", bPerfect: "Perfect build", bPerfectTip: "You built exactly what thebuild.gg recommends for this champion, this role and this enemy comp.", bScore: "Build", bScoreTip: "Your finished items compared with the build recommended for this champion, this role and this enemy comp.", bWhy: "Click to see why", bYours: "Your items", bOurs: "Recommended build for this game", bClose: "Close", bVerdict: ["Recommended", "Good alternative", "Common, but not the best here", "Not suited to this game", "New item: not rated yet"] as [string, string, string, string, string], bNote: "Each finished item counts: recommended 100%, good alternative 90%, common pick 50%, anything else 0%. Unfinished items, the support item and items too new for our data are not rated.", crew: ["Very bad team", "Bad team", "Average team", "Good team", "Very good team"] as string[], crewHelp: (n: number) => `Your four teammates averaged a game score of ${n} (60 is an average game)`, notYet: "Not yet", dayLpHelp: "LP won or lost over this day's ranked solo games",
    roleAvg: (r: string) => `dashed: average ${r}`, roleName: { TOP: "top laner", JUNGLE: "jungler", MIDDLE: "mid laner", BOTTOM: "ADC", UTILITY: "support" } as Record<string, string>,
    ax: { combat: "Combat", presence: "Presence", vision: "Vision", survival: "Deaths", damage: "Damage", farm: "Farm" },
    axHelp: { combat: "KDA: (kills + assists) / deaths. Average is 3.", presence: "Kill participation: share of the team's kills you took part in.", vision: "Vision score per minute, against your role.", survival: "Deaths per game: fewer is better (average 5).", damage: "Share of the team's damage to champions, against your role.", farm: "CS per minute, against your role." },
    older: "Oldest", newer: "Latest", streak: (n: number, w: boolean) => `${n} ${w ? "wins" : "losses"} in a row`,
    tilt: (n: number, p: string, pause: boolean) => `After ${n} losses you win ${p} · ${pause ? "break?" : "you hold up"}`,
    tiltHelp: (games: string, n: number, p: string, avg: string) => `Over your last 12 months of solo queue: ${games} games played right after ${n} or more losses in a row in the same session, ${p} won (your average: ${avg}).`,
    lastGames: (n: number) => `Last ${n} games`, wrLabel: (n: string) => `${n} win rate`, winRate: "Win rate", killPart: "Kill participation",
    wins: (n: number) => `${n} win${n > 1 ? "s" : ""}`, losses: (n: number) => `${n} loss${n > 1 ? "es" : ""}`,
    failed: (n: number) => `${n} game${n > 1 ? "s" : ""} could not be loaded (Riot's servers are busy). Reload to see them.`,
    notId: "That's not a Riot ID", notIdText: ["A Riot ID is your name, then #, then your tag, like ", "."],
    notFound: "Riot ID not found", notFoundText: ["No account is called ", ". Check the spelling and the tag: tags are not always your server name."],
    rateTitle: "Riot's servers are busy", downTitle: "Profiles are unavailable",
    rateText: "Too many lookups at once. Try again in a few seconds.", downText: "We can't reach Riot right now. Try again in a moment.",
    retry: "Try again",
    hiddenTitle: "Hidden profile", hiddenText: "This player chose to hide their thebuild.gg profile.", hiddenSelf: "Hidden: only you can see this profile.", notOn: (r: string) => `Not on ${r}`, notOnText: (r: string) => [` exists but has never played on ${r}. Pick the right server in the search bar above.`],
    update: "Update", updated: "Up to date", inGame: "In game: see the live build", notInGame: "Not in a game right now",
    profileNav: "Profile", champsTab: "Champion pool", analysisTab: "Account analysis", analysisLoad: "Reading your last 50 ranked games…", overview: "Overview", live: "Live", tabShort: { overview: "Overview", champs: "Champions", analysis: "Analysis" },
    solo: "Ranked Solo", flex: "Ranked Flex", queueNav: "Queue",
    lpTitle: "LP trend", lpSoon: "The LP curve shows up after a couple of ranked solo games.", lpLast30: "Last 30 days", lpLast7: "Last 7 days", lpLastN: (n: number) => `Last ${n} games`, lpPeak: "Peak", lpReading: (p: number) => `reading ${p} %`, mmrPending: (n: number) => `working ${n}/5`, lpWait: "The curve is on its way: we are reading your latest games.",
    readNote: (n: string, of: string) => `Reading your history: ${n} of ${of} games. The stats fill in by themselves.`, lp30: (n: number) => `Last 30 days · ${n} solo games`, lpGames: (n: number, since: string) => `last ${n} solo games, since ${since}`,
    mmrEst: "Estimated MMR", lpMmr: (r: string) => `Estimated MMR: ${r}`, lpMmrHelp: "Riot does not publish MMR. This is the average solo rank of the other players in your last five solo games.",
    lpSpan: (n: number, since: string) => `Curve: ${n} solo games since ${since}`,
    lpLoading: (n: number, of: number, since: string) => `Curve: ${n} of ${of} solo games loaded (since ${since}); the older ones arrive in a few minutes, reload to see them`,
    lpDay: (rec: string) => `Day: ${rec}`, lpOpen: "Enlarge the chart", lpClose: "Close", lpNow: (r: string) => `Now: ${r}`, lpWin: "Victory", lpLoss: "Defeat",
    lpEst: `Paler line: estimate (${TYPICAL} LP a game). Riot gives no LP history, so exact gains are recorded from your first visit here.`,
    analyse: "Analysis", analyseGame: "Analyse the game",
    lpCols: ["Day", "games", "Record", "LP", "Rank that evening"] as [string, string, string, string, string],
    tabs: { all: "All", solo: "Solo", flex: "Flex", aram: "ARAM" } as Record<string, string>,
  },
  {
    fr: {
      meta: (id: string) => `Profil de ${id}`, metaNone: "Profil",
      busy: (what: string) => `Les serveurs de Riot sont surchargés : impossible de charger ${what}. Recharge la page dans quelques secondes.`,
      history: "l'historique des parties",
      unranked: "Non classé", w: "V", l: "D", lp: "LP",
      tier: (x: string) => ({ IRON: "FER", SILVER: "ARGENT", GOLD: "OR", PLATINUM: "PLATINE", EMERALD: "ÉMERAUDE", DIAMOND: "DIAMANT", MASTER: "MAÎTRE", GRANDMASTER: "GRAND MAÎTRE" })[x] ?? x,
      champPerf: "Performance par champion",
      remake: "Remake", victory: "Victoire", defeat: "Défaite", blue: "Côté bleu", red: "Côté rouge", kills: "kills",
      obj: { tower: ["Tour", "Tours"], dragon: ["Dragon", "Dragons"], baron: ["Baron", "Barons"], horde: ["Larve", "Larves"], riftHerald: ["Héraut", "Hérauts"] },
      cols: ["Place", "Joueur, sorts et runes", "Objets", "K / D / A", "CS par minute et participation aux kills", "Dégâts", "Score"],
      hidden: "Joueur masqué", kp: "KP", damage: (k: string) => `${k}K dégâts`,
      ord: (n: number) => (n === 1 ? "1er" : `${n}e`),
      keystone: "Rune principale", secondTree: "Arbre secondaire",
      other: "Autre", perfect: "KDA parfait", vision: "vision", vs: "VS", against: (n: string) => `contre ${n}`,
      noGames: "Aucune partie récente dans cette file.",
      bans: "Bans", bannedChamp: (n: string) => `${n} (banni)`,
      perfectBuild: "Build parfait", perfectShort: "Parfait", build: "Build",
      buildHelp: "Note de build : tes objets finis comparés au build que thebuild.gg recommande pour ce champion, ce rôle et cette compo ennemie. 100 %, c'est un build parfait (les parties avec moins de 3 objets finis ne sont pas notées).",
      titles: "Titres", level: (n: number) => `niveau ${n}`,
      perfectBuilds: "Builds parfaits", perfectShortBuilds: "Parfaits", avgShort: "moy.", champRankHelp: (n: number) => `Classement sur ce champion parmi les ${n} joueurs suivis par thebuild.gg qui l'ont joué au moins 5 fois en classé solo (par rang solo, puis nombre de parties).`, avgBuild: "build moyen", avgScore: "Score moyen", bPerfect: "Build parfait", bPerfectTip: "Tu as fait exactement le build que thebuild.gg conseille pour ce champion, ce rôle et cette compo ennemie.", bScore: "Build", bScoreTip: "Tes objets finis comparés au build conseillé pour ce champion, ce rôle et cette compo ennemie.", bWhy: "Clique pour voir pourquoi", bYours: "Tes objets", bOurs: "Build conseillé pour cette partie", bClose: "Fermer", bVerdict: ["Conseillé", "Bonne alternative", "Courant, mais pas le meilleur ici", "Pas adapté à cette partie", "Nouvel objet : pas encore noté"] as [string, string, string, string, string], bNote: "Chaque objet fini compte : conseillé 100 %, bonne alternative 90 %, choix courant 50 %, le reste 0 %. Les objets non finis, l'objet de support et les objets trop récents pour nos données ne sont pas notés.", crew: ["Très mauvaise équipe", "Mauvaise équipe", "Équipe moyenne", "Bonne équipe", "Très bonne équipe"] as string[], crewHelp: (n: number) => `Tes quatre coéquipiers ont eu un score de partie moyen de ${n} (60 : une partie moyenne)`, notYet: "Pas encore", dayLpHelp: "LP gagnés ou perdus sur les parties classées solo de cette journée",
      roleAvg: (r: string) => `pointillés : moyenne ${r}`, roleName: { TOP: "des toplaners", JUNGLE: "des junglers", MIDDLE: "des midlaners", BOTTOM: "des ADC", UTILITY: "des supports" } as Record<string, string>,
      ax: { combat: "Combat", presence: "Présence", vision: "Vision", survival: "Morts", damage: "Dégâts", farm: "Farm" },
      axHelp: { combat: "KDA : (kills + assists) / morts. La moyenne est de 3.", presence: "Participation aux kills : part des kills de l'équipe où tu étais.", vision: "Score de vision par minute, comparé à ton rôle.", survival: "Morts par partie : moins c'est mieux (moyenne 5).", damage: "Part des dégâts de l'équipe aux champions, comparée à ton rôle.", farm: "CS par minute, comparé à ton rôle." },
      older: "Plus ancienne", newer: "Plus récente", streak: (n: number, w: boolean) => `${n} ${w ? "victoires" : "défaites"} d'affilée`,
      tilt: (n: number, p: string, pause: boolean) => `Après ${n} défaites, tu gagnes ${p} · ${pause ? "pause ?" : "tu tiens le coup"}`,
      tiltHelp: (games: string, n: number, p: string, avg: string) => `Sur tes 12 derniers mois en solo : ${games} parties jouées juste après ${n} défaites d'affilée ou plus dans la même session, ${p} de victoires (ta moyenne : ${avg}).`,
      lastGames: (n: number) => `${n} dernières parties`, wrLabel: (n: string) => `${n} de victoires`, winRate: "Victoires", killPart: "Participation aux kills",
      wins: (n: number) => `${n} victoire${n > 1 ? "s" : ""}`, losses: (n: number) => `${n} défaite${n > 1 ? "s" : ""}`,
      failed: (n: number) => `${n} partie${n > 1 ? "s" : ""} n'${n > 1 ? "ont" : "a"} pas pu être chargée${n > 1 ? "s" : ""} (serveurs de Riot surchargés). Recharge pour les voir.`,
      notId: "Ce n'est pas un Riot ID", notIdText: ["Un Riot ID, c'est ton pseudo, puis #, puis ton tag, comme ", "."],
      notFound: "Riot ID introuvable", notFoundText: ["Aucun compte ne s'appelle ", ". Vérifie l'orthographe et le tag : le tag n'est pas toujours le nom de ton serveur."],
      rateTitle: "Les serveurs de Riot sont surchargés", downTitle: "Les profils sont indisponibles",
      rateText: "Trop de recherches en même temps. Réessaie dans quelques secondes.", downText: "Impossible de joindre Riot pour le moment. Réessaie dans un instant.",
      retry: "Réessayer",
      hiddenTitle: "Profil masqué", hiddenText: "Ce joueur a choisi de masquer son profil thebuild.gg.", hiddenSelf: "Masqué : toi seul vois ce profil.", notOn: (r: string) => `Pas sur ${r}`, notOnText: (r: string) => [` existe mais n'a jamais joué sur ${r}. Choisis le bon serveur dans la barre de recherche en haut.`],
      update: "Mettre à jour", updated: "À jour", inGame: "En partie : voir le build en direct", notInGame: "Pas en partie en ce moment",
      profileNav: "Profil", champsTab: "Pool de champions", analysisTab: "Analyse du compte", analysisLoad: "Lecture de tes 50 dernières parties classées…", overview: "Vue d'ensemble", live: "En direct", tabShort: { overview: "Aperçu", champs: "Champions", analysis: "Analyse" },
      solo: "Classé Solo", flex: "Classé Flex", queueNav: "File",
      lpTitle: "Évolution des LP", lpSoon: "La courbe des LP apparaîtra après quelques parties classées en solo.", lpLast30: "30 derniers jours", lpLast7: "7 derniers jours", lpLastN: (n: number) => `${n} dernières parties`, lpPeak: "Pic", lpReading: (p: number) => `lecture ${p} %`, mmrPending: (n: number) => `calcul ${n}/5`, lpWait: "La courbe arrive : on lit tes dernières parties.",
      readNote: (n: string, of: string) => `On lit ton historique : ${n} parties sur ${of}. Les stats se complètent toutes seules.`, lp30: (n: number) => `30 derniers jours · ${n} parties solo`, lpGames: (n: number, since: string) => `${n} dernières parties solo, depuis le ${since}`,
      mmrEst: "MMR estimé", lpMmr: (r: string) => `MMR estimé : ${r}`, lpMmrHelp: "Riot ne publie pas le MMR. C'est le rang solo moyen des autres joueurs de tes cinq dernières parties solo.",
      lpSpan: (n: number, since: string) => `Courbe : ${n} parties solo depuis le ${since}`,
      lpLoading: (n: number, of: number, since: string) => `Courbe : ${n} parties solo chargées sur ${of} (depuis le ${since}) ; les plus anciennes arrivent en quelques minutes, recharge pour les voir`,
      lpDay: (rec: string) => `Journée : ${rec}`, lpOpen: "Agrandir le graphique", lpClose: "Fermer", lpNow: (r: string) => `Actuel : ${r}`, lpWin: "Victoire", lpLoss: "Défaite",
      lpEst: `Trait pâle : estimation (${TYPICAL} LP par partie). Riot ne fournit pas l'historique des LP, les gains exacts sont enregistrés à partir de ta première visite ici.`,
      analyse: "Analyse", analyseGame: "Analyser la partie",
      lpCols: ["Jour", "parties", "Bilan", "LP", "Rang le soir"] as [string, string, string, string, string],
      tabs: { all: "Toutes", solo: "Solo", flex: "Flex", aram: "ARAM" },
    },
  },
);
/** What every part of the page needs to speak the reader's language. `d`: a number with fixed decimals. */
type L = { t: (typeof T)["en"]; f: ReturnType<typeof fmt>; d: (x: number, digits?: number) => string; lang: Lang };
function speak(lang: Lang): L {
  const loc = localeOf(lang);
  return { t: T[lang], f: fmt(lang), lang, d: (x, digits = 1) => new Intl.NumberFormat(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x) };
}
const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);
const pct = (a: number, b: number) => Math.round((100 * a) / Math.max(1, b));
const wrTone = (wr: number) => (wr >= 55 ? "text-ally" : wr < 50 ? "text-enemy" : "text-ink");
// The KDA carries no colour: green read as "win" next to the blue and red of the results.
/** Short role names for the "ADC diff" tag of a game, and the score gap between two same-role players from which it shows. */
const ROLE_SHORT: Record<string, string> = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "ADC", UTILITY: "Supp" };
/** Only a real mismatch is named: two same-role players 30 points apart (scores spread about 11 points around the mean). */
const kdaTone = (_v: number) => "text-ink";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseRiotId(decodeURIComponent((await params).riotId));
  const t = T[await getLang()];
  return { title: id ? t.meta(`${id.name}#${id.tag}`) : t.metaNone, robots: { index: false, follow: false } };
}

/** The last 20 games, as lines. Riot allows 20 calls a second on a development key: two batches of ten. */
const loadLines = cache(async (cluster: string, puuid: string, queue?: number) => {
  const ids = await getMatchIds(cluster, puuid, queue);
  const lines: Line[] = [];
  let failed = 0;
  for (const batch of [ids.slice(0, 10), ids.slice(10)]) {
    for (const r of await Promise.allSettled(batch.map((id) => getMatch(cluster, id)))) {
      const line = r.status === "fulfilled" && r.value ? lineOf(r.value, puuid) : null;
      if (line) lines.push(line); else failed++;
    }
  }
  return { lines, failed };
});

/** Flat panel: this page is a dense data table, so no glow and small corners. */
const PANEL = "rounded-lg glass ring-1 ring-white/[0.08]";
const HEAD = "cap text-[11px] font-bold tracking-wider text-label";
const TIER: Record<string, string> = {
  IRON: "#8d8a88", BRONZE: "#c08457", SILVER: "#a9bacb", GOLD: "#e6b94f", PLATINUM: "#4fc8bd", EMERALD: "#3ed083",
  DIAMOND: "#86b1ff", MASTER: "#cf8bff", GRANDMASTER: "#ff7a7a", CHALLENGER: "#6ee7ff",
};

function Busy({ what }: { what: string }) {
  return <p className={`${PANEL} p-4 text-sm text-mute`}>{what}</p>;
}

function RankCard({ title, r, L, also, extra, bare }: { title: string; r?: Rank; L: L; also?: { title: string; r?: Rank }; extra?: React.ReactNode; bare?: boolean }) {
  const { t, f } = L;
  const wr = r ? pct(r.wins, r.wins + r.losses) : 0;
  const o = also?.r, owr = o ? pct(o.wins, o.wins + o.losses) : 0;
  return (
    <section className={bare ? "top-col" : `${PANEL} p-4`}>
      <h2 className={`${HEAD} ${bare ? "top-title" : ""}`}>{title}</h2>
      <div className={`${bare ? "mt-2 justify-start gap-3.5" : "mt-3 justify-between gap-3"} flex items-center`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r ? `/dd/rank/${r.tier.toLowerCase()}.webp` : "/dd/rank/unranked.svg"} alt="" className={r ? `${bare ? "rank-glow" : ""} shrink-0 drop-shadow-[0_4px_10px_rgb(0_0_0/0.6)]` : "h-9 w-auto opacity-40"} style={r ? { height: bare ? 52 : 64, width: "auto" } : undefined} />
        {r && bare ? (<>
          {/* The rank on its own line (never wrapped or overlapped), then the LP, then the win rate and record: centred in
              the space right of the emblem. */}
          <div className="min-w-0 flex-1 text-center">
            <p className={`cap whitespace-nowrap ${(t.tier(r.tier) + (APEX.has(r.tier) ? "" : ` ${r.rank}`)).length > 10 ? "text-[16px]" : "text-[18px]"} font-extrabold leading-tight tracking-normal`} style={{ color: TIER[r.tier] }}>{t.tier(r.tier)}{APEX.has(r.tier) ? "" : ` ${r.rank}`}</p>
            <p className="mt-0.5 text-[13px] font-bold tabular-nums text-ink">{f.n(r.leaguePoints)} {t.lp}</p>
            <p className="mt-1 whitespace-nowrap text-[12.5px] tabular-nums text-mute"><b className={`text-[14px] font-extrabold ${wrTone(wr)}`}>{f.pct(wr / 100, 0)}</b> · {r.wins}{t.w} - {r.losses}{t.l}</p>
          </div>
        </>) : r ? (
          <div className="text-right">
            <p className={`cap ${bare ? "text-[18px]" : "text-[17px]"} font-extrabold leading-tight tracking-normal`} style={{ color: TIER[r.tier] }}>{t.tier(r.tier)}{APEX.has(r.tier) ? "" : ` ${r.rank}`} {f.n(r.leaguePoints)} {t.lp}</p>
            <p className="mt-0.5 text-xs tabular-nums text-mute">{r.wins}{t.w} - {r.losses}{t.l} <span className={wrTone(wr)}>({f.pct(wr / 100, 0)})</span></p>
          </div>
        ) : <p className="text-sm font-semibold text-mute">{t.unranked}</p>}
      </div>
      {extra}
      {/* The other ranked queue, as one small line. */}
      {also && (
        <p className={bare ? "top-foot" : ""} style={{ marginTop: bare ? undefined : 12, paddingTop: bare ? undefined : 10, borderTop: bare ? undefined : "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, whiteSpace: "nowrap" }}>
          <span style={{ fontWeight: 700, color: "var(--color-mute)" }}>{also.title}</span>
          {o ? (<>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <TierMark tier={o.tier} size={16} style={{ marginLeft: "auto" }} />
            <span className="cap" style={{ fontWeight: 800, color: TIER[o.tier] }}>{t.tier(o.tier)}{APEX.has(o.tier) ? "" : ` ${o.rank}`} {f.n(o.leaguePoints)} {t.lp}</span>
            <span className="tabular-nums text-mute">{o.wins}{t.w} - {o.losses}{t.l} <span className={wrTone(owr)}>({f.pct(owr / 100, 0)})</span></span>
          </>) : <span style={{ marginLeft: "auto", fontWeight: 600, color: "var(--color-mute)" }}>{t.unranked}</span>}
        </p>
      )}
    </section>
  );
}

// One background job per player fetches the solo games we do not have yet, slowly enough for a development key
// (100 calls per two minutes, shared with the page itself). shortcut: an in-process timer; in production, a queue.
const filling = ((globalThis as { __tbFill?: Map<string, number> }).__tbFill ??= new Map<string, number>());
// Every player's job shares one pace: one background call every 3 s in all, however many profiles were opened, so the
// pages always keep most of the key's quota (several jobs side by side used to starve them).
const pace = ((globalThis as { __tbPace?: { next: number } }).__tbPace ??= { next: 0 });
const turn = async () => {
  const at = Math.max(Date.now(), pace.next);
  pace.next = at + 3_000;
  if (at > Date.now()) await new Promise((x) => setTimeout(x, at - Date.now()));
};
function backfill(cluster: string, puuid: string, missing: string[]) {
  if (!missing.length || filling.has(puuid)) return;
  filling.set(puuid, missing.length);
  void (async () => {
    const known = readSolo(puuid);
    let fresh = 0;
    for (const id of missing) {
      // A busy answer is retried after the pause Riot asks for, so no hole is left in the run of games.
      for (let attempt = 0; attempt < 5; attempt++) {
        await turn();
        const r = await getMatchRaw(cluster, id, puuid);
        if (r.status === 401 || r.status === 403) { filling.delete(puuid); return; }
        if (r.status === 200 || r.status === 404) {
          // A game Riot no longer has (or without this player) is noted as gone, so it does not block the ones before it.
          known[id] = r.game ?? { id, end: 0, win: false, remake: true, championId: 0, gone: true };
          fresh++;
          break;
        }
        // Riot is busy: every job waits the pause it asks for, not only this one.
        pace.next = Math.max(pace.next, Date.now() + (Math.min(120, r.retryAfter) + 1) * 1000);
      }
      filling.set(puuid, (filling.get(puuid) ?? 1) - 1);
      if (fresh % 10 === 0) writeSolo(puuid, { ...readSolo(puuid), ...known });
    }
    writeSolo(puuid, { ...readSolo(puuid), ...known });
    filling.delete(puuid);
  })();
}

/**
 * The player's solo games of the last twelve months for the LP chart. The list of games comes from Riot in pages of
 * 100; each game is fetched once, kept on disk, and missing ones arrive in the background (see backfill).
 * Returns the unbroken run of known games from the most recent one, and how many are still to come.
 */
const loadSolo = cache(async (cluster: string, puuid: string) => {
  const since = Math.floor((Date.now() - 365 * 86_400_000) / 1000);
  // The full list is read from Riot at most every six hours; in between, one call adds the newest games.
  // If Riot is busy, the list we already have is used, so the chart never disappears.
  const stored = readIds(puuid);
  let ids = stored.ids;
  try {
    if (!ids.length || Date.now() - stored.at > 6 * 3_600_000) {
      const all: string[] = [];
      for (let start = 0; start < 1000; start += 100) {
        const page = await getMatchIds(cluster, puuid, 420, 100, start, since);
        all.push(...page);
        if (page.length < 100) break;
      }
      ids = all;
      writeIds(puuid, { at: Date.now(), ids });
    } else {
      const have = new Set(ids);
      const fresh = (await getMatchIds(cluster, puuid, 420, 20)).filter((id) => !have.has(id));
      if (fresh.length) { ids = [...fresh, ...ids]; writeIds(puuid, { at: stored.at, ids }); }
    }
  } catch (e) {
    if (!ids.length) throw e;
  }
  const known = readSolo(puuid);
  // First visit (or new games since): the newest ones are fetched now, so the curve shows at once; the rest come in the background.
  const head = ids.slice(0, 10).filter((id) => !known[id]);
  if (head.length) {
    const got = await Promise.all(head.map((id) => getMatchRaw(cluster, id, puuid).catch(() => null)));
    let added = 0;
    got.forEach((r, i) => {
      if (r?.status === 200 || r?.status === 404) { known[head[i]] = r.game ?? { id: head[i], end: 0, win: false, remake: true, championId: 0, gone: true }; added++; }
    });
    if (added) writeSolo(puuid, { ...readSolo(puuid), ...known });
  }
  // Games stored before the statistics existed lack their role, score and length: they are fetched again, newest first.
  // The newest missing games come first: until they are in, the curve cannot be placed on the rank of today.
  const lead = ids.findIndex((id) => known[id]);
  const skipped = lead < 0 ? ids.length : lead;
  backfill(cluster, puuid, [...ids.slice(0, skipped), ...ids.filter((id) => known[id] && !known[id].gone && known[id].dur == null), ...ids.slice(skipped).filter((id) => !known[id])]);
  const games: SoloGame[] = [];
  // The newest games not fetched yet are skipped here (the curve waits for them, see `skipped`); the run stops at the first hole after them.
  let started = false, run = 0;
  for (const id of ids) {
    if (!known[id]) { if (started) break; continue; }
    started = true;
    run++;
    if (!known[id].gone) games.push(known[id]);
  }
  // `run`: the games of the run, those Riot no longer has included (so a gone game does not keep the history "incomplete").
  // `read`: every game of the list we already have, for the progress shown while the rest arrives.
  // `skipped`: the newest games not read yet. While there are any, the curve, the peak and the LP totals wait for them.
  return { games, complete: run === ids.length, total: ids.length, read: ids.filter((id) => known[id]).length, skipped };
});

/** The player's rank on each champion in our own ladder (recorded from their solo games on each visit). */
const loadChampRanks = cache(async (cluster: string, puuid: string, who: { name: string; tag: string; region: string }, solo?: Rank) => {
  if (solo) {
    try {
      const { games } = await loadSolo(cluster, puuid);
      recordChampions(puuid, who, ladder(solo.tier, solo.rank, solo.leaguePoints), games);
    } catch { /* Riot busy: the ladder keeps what it had */ }
  }
  return champRanks(puuid);
});

/** The average solo rank of the nine other players of one game, when at least five of them are ranked. `paced`: the calls wait their turn (background). */
async function lobbyOf(cluster: string, platform: string, puuid: string, id: string, paced = false) {
  if (paced) await turn();
  const m = await getMatch(cluster, id).catch(() => null);
  const others = m?.info.participants.filter((p) => p.puuid && p.puuid !== puuid) ?? [];
  const ranks = paced
    ? await others.reduce<Promise<PromiseSettledResult<Rank | null>[]>>(async (acc, p) => {
        const done = await acc;
        await turn();
        return [...done, ...(await Promise.allSettled([getSoloRank(platform, p.puuid!)]))];
      }, Promise.resolve([]))
    : await Promise.allSettled(others.map((p) => getSoloRank(platform, p.puuid!)));
  const vs = ranks.flatMap((r) => (r.status === "fulfilled" && r.value ? [ladder(r.value.tier, r.value.rank, r.value.leaguePoints)] : []));
  return vs.length >= 5 ? Math.round(vs.reduce((a, b) => a + b, 0) / vs.length) : null;
}

// The lobbies the page had no time for are looked up in the background, at the same slow pace as the missing games.
const lobbying = ((globalThis as { __tbLobby?: Set<string> }).__tbLobby ??= new Set<string>());
function lobbyFill(cluster: string, platform: string, puuid: string, ids: string[]) {
  if (!ids.length || lobbying.has(puuid)) return;
  lobbying.add(puuid);
  void (async () => {
    try {
      for (const id of ids) {
        const v = await lobbyOf(cluster, platform, puuid, id, true).catch(() => null);
        if (v != null) writeLobby(puuid, { ...readLobby(puuid), [id]: v });
      }
    } finally {
      lobbying.delete(puuid);
    }
  })();
}

/**
 * Estimated MMR: the average solo rank of the nine other players in the last five solo games. Riot gives no MMR, so
 * this is what the matchmaker's choices suggest. At most two new games are looked up during the visit (nine calls
 * each); the others follow in the background. `n`: how many of the last games are known, `of`: how many there are (up to 5).
 * The number is shown only from three games: an average of one or two lobbies jumps by a division from one visit to the next.
 */
const loadMmr = cache(async (cluster: string, platform: string, puuid: string) => {
  const ids = (await getMatchIds(cluster, puuid, 420, 20)).slice(0, 5);
  const known = readLobby(puuid);
  const missing = ids.filter((id) => known[id] == null);
  const now = missing.slice(0, 2);
  for (const id of now) {
    const v = await lobbyOf(cluster, platform, puuid, id);
    if (v != null) known[id] = v;
  }
  if (now.length) writeLobby(puuid, { ...readLobby(puuid), ...known });
  lobbyFill(cluster, platform, puuid, missing.slice(2));
  const got = ids.flatMap((id) => (known[id] != null ? [known[id]] : []));
  return { v: got.length ? Math.round(got.reduce((a, b) => a + b, 0) / got.length) : null, n: got.length, of: ids.length };
});

/** Estimated MMR in a small box under the solo rank: the average solo rank of the other players of the last solo games. */
async function MmrBox({ cluster, platform, puuid, solo, L }: { cluster: string; platform: string; puuid: string; solo: Rank; L: L }) {
  const { t } = L;
  const m = await loadMmr(cluster, platform, puuid).catch(() => null);
  if (!m || !m.of) return null;
  // Fewer than three lobbies known: say how far the count is rather than show a number that will move.
  if (m.v == null || m.n < Math.min(3, m.of)) return (
    <div title={t.lpMmrHelp} className="rank-box cursor-help">
      <span className="cap text-mute">MMR</span>
      <span className="rank-wait">{t.mmrPending(m.n)}</span>
      <AutoRefresh />
    </div>
  );
  const r = unladder(m.v), tier = r.division ? r.tier : APEX.has(solo.tier) ? solo.tier : r.tier;
  const name = `${t.tier(tier)[0]}${t.tier(tier).slice(1).toLowerCase()}${r.division ? ` ${r.division}` : ""}`;
  return (
    <div title={`${t.lpMmrHelp} (${name})`} className="rank-box cursor-help">
      <span className="cap text-mute">MMR</span>
      <TierMark tier={tier} size={15} />
      {/* The mark and the colour say the tier; the text gives the division and the LP. */}
      <b style={{ color: TIER_MARK[tier.toLowerCase()] }}>{r.division ? `${r.division} – ${r.lp} ${t.lp}` : `${r.lp} ${t.lp}`}</b>
    </div>
  );
}

/**
 * While the year of solo games is still being read: one slim line under the banner with how far it is, over a thin bar
 * that fills. The page reloads its data every 30 s meanwhile, so the numbers below complete themselves.
 */
async function ReadingNote({ cluster, puuid, L }: { cluster: string; puuid: string; L: L }) {
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { return null; }
  if (data.complete || !data.total) return null;
  return (
    <p className="pf-reading" role="status" style={{ "--p": data.read / data.total } as React.CSSProperties}>
      {L.t.readNote(L.f.n(data.read), L.f.n(data.total))}
      <AutoRefresh />
    </p>
  );
}

/** The flex rank, as one small line closing the rank column. */
function FlexStrip({ r, L }: { r?: Rank; L: L }) {
  const { t, f } = L;
  const wr = r ? pct(r.wins, r.wins + r.losses) : 0;
  return (
    <p className="flex h-9 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap border-t border-white/[0.07] px-5 text-[11.5px]">
      <span className="mr-auto text-[11px] font-bold text-mute">{t.tabs.flex}</span>
      {r ? (<>
        <TierMark tier={r.tier} size={15} />
        <span className="cap font-extrabold" style={{ color: TIER_MARK[r.tier.toLowerCase()] }}>{t.tier(r.tier)}{APEX.has(r.tier) ? "" : ` ${r.rank}`} {f.n(r.leaguePoints)} {t.lp}</span>
        <span className="ml-1 tabular-nums text-mute">{r.wins}{t.w} - {r.losses}{t.l} <span className={wrTone(wr)}>({f.pct(wr / 100, 0)})</span></span>
      </>) : <span className="font-semibold text-mute">{t.unranked}</span>}
    </p>
  );
}

/** The highest solo rank reached over the games we know, beside the estimated MMR. */
async function PeakBox({ cluster, puuid, solo, snaps, L }: { cluster: string; puuid: string; solo: Rank; snaps: Snap[]; L: L }) {
  const { t } = L;
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { return null; }
  // The peak can only rise as older games come in: until the whole year is read, the box says how far the reading is.
  if (!data.complete) return (
    <div className="rank-box">
      <span className="cap text-mute">{t.lpPeak}</span>
      <span className="rank-wait">{t.lpReading(Math.floor((100 * data.read) / Math.max(1, data.total)))}</span>
    </div>
  );
  const vNow = ladder(solo.tier, solo.rank, solo.leaguePoints);
  const r = unladder(Math.max(vNow, ...lpSeries(data.games, snaps, vNow).points.map((p) => p.v)));
  const tier = r.division ? r.tier : APEX.has(solo.tier) ? solo.tier : r.tier;
  const name = `${t.tier(tier)[0]}${t.tier(tier).slice(1).toLowerCase()}${r.division ? ` ${r.division}` : ""}`;
  return (
    <div className="rank-box" title={`${t.lpPeak} : ${name} · ${r.lp} ${t.lp}`}>
      <span className="cap text-mute">{t.lpPeak}</span>
      <TierMark tier={tier} size={15} />
      <b style={{ color: TIER_MARK[tier.toLowerCase()] }}>{r.division ? `${r.division} – ${r.lp} ${t.lp}` : `${r.lp} ${t.lp}`}</b>
    </div>
  );
}

const signed = (n: number, _est: boolean, lp: string) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)} ${lp}`;

/** The solo-queue LP curve, game by game, with the total over the last 30 days. Opens larger with a day-by-day table. */
async function Elo({ cluster, platform, puuid, solo, snaps, L, bare }: { cluster: string; platform: string; puuid: string; solo: Rank; snaps: Snap[]; L: L; bare?: boolean }) {
  const { t } = L;
  let games, complete, listed, skipped;
  try { ({ games, complete, total: listed, skipped } = await loadSolo(cluster, puuid)); } catch { return null; }
  // The newest games are not read yet: the curve walks back from today's rank, so drawn now it would sit too high or too low.
  // Same while too few games are in to draw it: the history is on its way, not empty.
  if (skipped || (!complete && lpSeries(games, snaps, ladder(solo.tier, solo.rank, solo.leaguePoints)).points.length < 2)) return bare ? (
    <div className="grid h-full place-items-center p-4 text-center">
      <p><span className="cap block text-[11px] font-bold tracking-wider text-label">{t.lpTitle}</span><span className="mt-1 block text-xs text-mute">{t.lpWait}</span></p>
    </div>
  ) : null;
  const now = Date.now(), vNow = ladder(solo.tier, solo.rank, solo.leaguePoints);
  // The curve shows every game we know; the headline counts the last 30 days when the games reach that far back.
  const pts = lpSeries(games, snaps, vNow).points;
  if (pts.length < 2) return bare ? (
    <div className="grid h-full place-items-center p-4 text-center">
      <p><span className="cap block text-[11px] font-bold tracking-wider text-label">{t.lpTitle}</span><span className="mt-1 block text-xs text-mute">{t.lpSoon}</span></p>
    </div>
  ) : null;
  const month = pts.filter((p) => p.end >= now - 30 * 86_400_000);
  const covers30 = month.length >= 1 && (month.length < pts.length || complete);
  const counted = covers30 ? month : pts;
  const start = Math.max(0, pts[0].v - pts[0].d);
  const loc = localeOf(L.lang);
  const cap = (x: string) => x[0] + x.slice(1).toLowerCase();
  const rankOf = (v: number) => {
    const r = unladder(v);
    return r.division ? `${cap(t.tier(r.tier))} ${r.division} · ${r.lp} ${t.lp}` : `${cap(t.tier(APEX.has(solo.tier) ? solo.tier : r.tier))} · ${r.lp} ${t.lp}`;
  };
  const long = pts[pts.length - 1].end - pts[0].end > 300 * 86_400_000;
  const day = new Intl.DateTimeFormat(loc, long ? { day: "numeric", month: "short", year: "2-digit" } : { day: "numeric", month: "short" });
  const hour = new Intl.DateTimeFormat(loc, { hour: "2-digit", minute: "2-digit" });
  const points: LpChartPoint[] = pts.map((p) => {
    const ch = championByKey(p.championId);
    return { v: p.v, d: p.d, est: p.est, win: p.win, champ: ch?.name ?? "?", champId: ch?.id ?? "", rank: rankOf(p.v), when: `${day.format(p.end)} · ${hour.format(p.end)}`, delta: signed(p.d, p.est, t.lp) };
  });
  const byDay = new Map<string, typeof pts>();
  for (const p of pts) byDay.set(day.format(p.end), [...(byDay.get(day.format(p.end)) ?? []), p]);
  // Day cards for the 30 most recent days played; the curve itself goes back as far as we know.
  const days: LpChartDay[] = [...byDay].reverse().slice(0, 30).map(([date, g]) => {
    const d = g.reduce((n, p) => n + p.d, 0), w = g.filter((p) => p.win).length, est = g.some((p) => p.est);
    const last = unladder(g[g.length - 1].v);
    return {
      date, games: g.length, wins: w, record: `${w}${t.w} - ${g.length - w}${t.l}`, delta: signed(d, est, t.lp), sign: Math.sign(d), rank: rankOf(g[g.length - 1].v), est,
      tier: (last.division ? last.tier : APEX.has(solo.tier) ? solo.tier : last.tier).toLowerCase(),
      picks: g.map((p) => ({ id: championByKey(p.championId)?.id ?? "", win: p.win })).filter((x) => x.id),
    };
  });
  // The card shows the same period as its headline, one point per day (the rank that evening): the trend, not every ±20.
  const daily = new Map<string, typeof pts>();
  // The panel curve goes back as far as we know (the whole climb, peaks and drops), still one point per day.
  const span = bare ? pts : counted;
  for (const p of span) daily.set(day.format(p.end), [...(daily.get(day.format(p.end)) ?? []), p]);
  const trendStart = Math.max(0, span[0].v - span[0].d);
  const trend: LpChartPoint[] = [...daily].map(([date, g]) => {
    const d = g.reduce((n, p) => n + p.d, 0), w = g.filter((p) => p.win).length, est = g.some((p) => p.est);
    const count = new Map<number, number>();
    for (const p of g) count.set(p.championId, (count.get(p.championId) ?? 0) + 1);
    const ch = championByKey([...count].sort((a, b) => b[1] - a[1])[0][0]);
    return { v: g[g.length - 1].v, d, est, win: d >= 0, champ: ch?.name ?? "?", champId: ch?.id ?? "", rank: rankOf(g[g.length - 1].v), when: date, delta: signed(d, est, t.lp),
      title: t.lpDay(`${w}${t.w} - ${g.length - w}${t.l}`) };
  });
  // Faint lines at each division; the emblem of each rank sits once in the middle of its band.
  const vs = [start, trendStart, ...pts.map((p) => p.v)];
  const ticks = [];
  // From Iron up to at least Emerald: the full-screen chart shows the whole ladder.
  for (let v = 0; v <= Math.max(2400, Math.max(...vs) + 500); v += 100) {
    const r = unladder(v);
    // Master and above: Riot moves the Grandmaster and Challenger cutoffs every day, so one band with the player's own apex emblem.
    const apex = APEX.has(solo.tier) ? solo.tier : "MASTER";
    ticks.push(v < 2800 ? { v, label: `${cap(t.tier(r.tier))} ${r.division}`, tier: r.tier.toLowerCase() } : { v, label: cap(t.tier(apex)), tier: apex.toLowerCase() });
  }
  const total = counted.reduce((n, p) => n + p.d, 0), hasEst = pts.some((p) => p.est);
  // Panel version: every game of the period (not one point per day), the last 7 days and the peak.
  const week = pts.filter((p) => p.end >= now - 7 * 86_400_000), total7 = week.reduce((n, p) => n + p.d, 0);
  const peakV = Math.max(vNow, ...pts.map((p) => p.v)), pk = unladder(peakV);
  const peakTier = (pk.division ? pk.tier : APEX.has(solo.tier) ? solo.tier : pk.tier).toLowerCase();
  // Panel curve: game by game (the small wiggles of a climb), thinned to about 130 points so it stays readable.
  const step = Math.max(1, Math.ceil(points.length / 130));
  const sampled = points.filter((_, i) => (points.length - 1 - i) % step === 0);
  return (
    <LpChart wide bare={bare} start={start} points={points} days={days} ticks={ticks}
      trendStart={bare ? start : trendStart} trend={bare ? sampled : trend}
      labels={{
        title: t.lpTitle, period: covers30 ? t.lp30(counted.length) : t.lpGames(pts.length, day.format(pts[0].end)),
        total: signed(total, counted.some((p) => p.est), t.lp), totalSign: Math.sign(total), now: t.lpNow(rankOf(vNow)), open: t.lpOpen, close: t.lpClose,
        span: complete ? t.lpSpan(pts.length, day.format(pts[0].end)) : t.lpLoading(pts.length, listed, day.format(pts[0].end)),
        win: t.lpWin, loss: t.lpLoss, estNote: t.lpEst, hasEst, cols: t.lpCols, start: "",
        // The estimated MMR now sits under the rank (MmrBox), not on the chart.
        mmr: "", mmrTier: "", mmrHelp: t.lpMmrHelp,
        l30: covers30 ? t.lpLast30 : t.lpLastN(counted.length), l7: week.length ? t.lpLast7 : undefined, total7: week.length ? signed(total7, false, t.lp) : undefined, total7Sign: Math.sign(total7),
        peakLabel: t.lpPeak, peak: rankOf(peakV), peakTier,
      }} />
  );
}

/**
 * Behind the right side of the profile banner: the splash art of the champion this player played most in the games
 * shown, a little blurred and faint, fading out toward the name. Uses the same cached games as the rest of the page.
 */
const ROLE_ORDER = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
const ROLE_COLOR: Record<string, string> = { TOP: "#e0a458", JUNGLE: "#7fc8a9", MIDDLE: "#c9a0dc", BOTTOM: "#e58fb1", UTILITY: "#8fa8e8" };

/** Each kind of ping: Riot's field, its colour (for the bar) and the game's own ping-wheel icon (public/pings, 128 px, from CommunityDragon). */
const PINGS: { key: keyof MatchPlayer; fr: string; en: string; c: string; img: string }[] = [
  { key: "assistMePings", fr: "Besoin d'aide", en: "Assist me", c: "#4fd18b", img: "assist" },
  { key: "enemyMissingPings", fr: "Ennemi disparu", en: "Enemy missing", c: "#f2c94c", img: "missing" },
  { key: "onMyWayPings", fr: "En route", en: "On my way", c: "#5aa9f0", img: "omw" },
  { key: "enemyVisionPings", fr: "Vision ennemie", en: "Enemy vision", c: "#ef5aa8", img: "enemy-vision" },
  { key: "needVisionPings", fr: "Besoin de vision", en: "Need vision", c: "#4fd18b", img: "need-vision" },
  { key: "dangerPings", fr: "Attention", en: "Caution", c: "#f2c94c", img: "caution" },
  { key: "getBackPings", fr: "Repli", en: "Retreat", c: "#ef5a5a", img: "retreat" },
  { key: "allInPings", fr: "Tout donner", en: "All in", c: "#f2c94c", img: "all-in" },
  { key: "pushPings", fr: "Push", en: "Push", c: "#4fd18b", img: "push" },
  { key: "holdPings", fr: "Attendre", en: "Hold", c: "#4fd18b", img: "hold" },
  { key: "visionClearedPings", fr: "Vision nettoyée", en: "Vision cleared", c: "#5aa9f0", img: "cleared" },
];

/** Pings over the recent games: total and per game for each kind, the most used first, a soft bar behind each line. */
async function PingStats({ cluster, puuid, L }: { cluster: string; puuid: string; L: L }) {
  const { f, d } = L;
  const fr = L.lang === "fr";
  let lines;
  try { ({ lines } = await loadLines(cluster, puuid)); } catch { return null; }
  const with_ = lines.filter((l) => !l.remake && l.me.assistMePings !== undefined);
  if (with_.length < 3) return null;
  const rows = PINGS.map((p) => ({ ...p, n: with_.reduce((x, l) => x + ((l.me[p.key] as number | undefined) ?? 0), 0) })).filter((p) => p.n > 0).sort((a, b) => b.n - a.n);
  if (!rows.length) return null;
  const total = rows.reduce((x, r) => x + r.n, 0), max = rows[0].n, g = with_.length;
  return (
    <section className={`${PANEL} p-4`}>
      <h2 className={HEAD}>{fr ? "Pings au total" : "Total pings"}</h2>
      <p style={{ marginTop: 2, fontSize: 11, color: "var(--color-mute)" }}>{fr ? `Sur tes ${g} dernières parties` : `Over your last ${g} games`}</p>
      <ul className="pg">
        {rows.map((r) => (
          <li key={r.key} style={{ "--c": r.c, "--w": `${(r.n / max) * 100}%` } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/pings/${r.img}.png`} alt="" width={22} height={22} />
            <span className="pg-name">{fr ? r.fr : r.en}</span>
            <span className="pg-num"><b>{f.n(r.n)}</b><small>{d(r.n / g)} / {fr ? "partie" : "game"}</small></span>
          </li>
        ))}
      </ul>
      <p className="pg-total"><span>Total</span><b>{f.n(total)}</b><small>{d(total / g)} / {fr ? "partie" : "game"}</small></p>
    </section>
  );
}

/**
 * The players met most often on the same team in the recent games (twice or more): their name, the games together and the
 * win rate. Their face is the champion they played most often beside this player. Each line opens their profile.
 */
async function PlayedWith({ cluster, puuid, region, L }: { cluster: string; puuid: string; region: string; L: L }) {
  const { f } = L;
  const fr = L.lang === "fr";
  let lines;
  try { ({ lines } = await loadLines(cluster, puuid)); } catch { return null; }
  const by = new Map<string, { name: string; tag: string; games: number; wins: number; champs: Map<number, number> }>();
  for (const l of lines) {
    if (l.remake) continue;
    for (const p of l.teams[0]) {
      if (p.puuid === puuid || !p.riotIdGameName) continue;
      const e = by.get(p.puuid) ?? { name: p.riotIdGameName, tag: p.riotIdTagline ?? "", games: 0, wins: 0, champs: new Map() };
      e.games++; if (l.win) e.wins++; e.champs.set(p.championId, (e.champs.get(p.championId) ?? 0) + 1);
      by.set(p.puuid, e);
    }
  }
  const top = [...by.values()].filter((e) => e.games >= 2).sort((a, b) => b.games - a.games || b.wins - a.wins).slice(0, 4);
  if (!top.length) return null;
  return (
    <section className={`${PANEL} p-4`}>
      <h2 className={HEAD}>{fr ? "Joué avec" : "Played with"}</h2>
      <ul className="pw">
        {top.map((e) => {
          const champ = championByKey([...e.champs].sort((a, b) => b[1] - a[1])[0][0]), w = pct(e.wins, e.games);
          return (
            <li key={`${e.name}#${e.tag}`}>
              <Link href={`/player/${region}/${riotIdSlug(e.name, e.tag)}`} className="pw-row">
                {champ && <Icon kind="champion" id={champ.id} alt="" size={36} className="pw-face" />}
                <span className="pw-who"><b className="truncate">{e.name}</b><small>{e.games} {fr ? "parties" : "games"}</small></span>
                <span className="pw-wr"><b className={wrTone(w)}>{f.pct(w / 100, 0)}</b><small>{e.wins}{L.t.w} - {e.games - e.wins}{L.t.l}</small></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Left column: the statistics of the solo games of the last twelve months (stored on disk as they are read):
 * averages, roles, champions, and how the win rate moves with the length of the game, the side, the start of a session.
 */
/** Each server's usual time zone: the hours a player keeps are read there, whoever looks at the page. */
const REGION_TZ: Record<string, string> = {
  euw: "Europe/Paris", eune: "Europe/Warsaw", na: "America/Chicago", kr: "Asia/Seoul", br: "America/Sao_Paulo", lan: "America/Mexico_City",
  las: "America/Santiago", oce: "Australia/Sydney", tr: "Europe/Istanbul", ru: "Europe/Moscow", jp: "Asia/Tokyo", me: "Asia/Dubai",
  sea: "Asia/Singapore", tw: "Asia/Taipei", vn: "Asia/Ho_Chi_Minh",
};
const SLICE_ICON: Record<string, React.ReactNode> = {
  morning: <><path d="M2 12.5h12" /><path d="M4.5 12.5a3.5 3.5 0 0 1 7 0" /><path d="M8 4.5v2M3.2 7.2l1.3 1.2M12.8 7.2l-1.3 1.2" /></>,
  afternoon: <><circle cx="8" cy="8" r="2.8" /><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" /></>,
  evening: <path d="M12.8 10.2A5.4 5.4 0 0 1 5.8 3.2a5.4 5.4 0 1 0 7 7z" />,
  night: <><path d="M10.6 11.4A4.2 4.2 0 0 1 5 5.8a4.2 4.2 0 1 0 5.6 5.6z" /><path d="M11.5 2.5v2.4M10.3 3.7h2.4" /></>,
};

/**
 * When the player wins: a calendar of the twelve months drawn like GitHub's contributions (the last four in the column,
 * the year in a larger window), each day coloured by its balance of wins and losses; under it, the solo games of the
 * last twelve months by the hour they started (in their server's time zone).
 */
async function PlayTimes({ cluster, puuid, region, L }: { cluster: string; puuid: string; region: string; L: L }) {
  const fr = L.lang === "fr";
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { return null; }
  const games = data.games.filter((g) => !g.remake && g.end > 0);
  if (!games.length) return null;
  const tz = REGION_TZ[region] ?? "UTC";
  const hourOf = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hourCycle: "h23" });
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const slices = [
    { key: "morning", from: 6, to: 12, name: fr ? "Matin" : "Morning" },
    { key: "afternoon", from: 12, to: 18, name: fr ? "Après-midi" : "Afternoon" },
    { key: "evening", from: 18, to: 24, name: fr ? "Soirée" : "Evening" },
    { key: "night", from: 0, to: 6, name: fr ? "Nuit" : "Night" },
  ].map((x) => {
    const mine = games.filter((g) => { const h = Number(hourOf.format(new Date(g.end - (g.dur ?? 0) * 1000))); return h >= x.from && h < x.to; });
    return { ...x, n: mine.length, wr: mine.length ? (100 * mine.filter((g) => g.win).length) / mine.length : 0 };
  });
  // The best moment needs ten games behind it, and at least one other moment to beat.
  const ranked = slices.filter((x) => x.n >= 10).sort((a, b) => b.wr - a.wr);
  const best = ranked.length > 1 && ranked[0].wr > ranked[1].wr ? ranked[0].key : null;
  // The calendar: every day of the twelve months, in columns of weeks from Monday to Sunday, the last one ending today
  // (days counted at noon UTC from today's date in the player's time zone, so a change of hour never skips one).
  const byDay = new Map<string, { w: number; l: number }>();
  for (const g of games) {
    const k = dayOf.format(new Date(g.end));
    const e = byDay.get(k) ?? { w: 0, l: 0 };
    if (g.win) e.w++; else e.l++;
    byDay.set(k, e);
  }
  const today = Date.parse(`${dayOf.format(new Date())}T12:00:00Z`);
  const count = 52 * 7 + ((new Date(today).getUTCDay() + 6) % 7) + 1;
  const cal: CalDay[] = Array.from({ length: count }, (_, i) => {
    const k = new Date(today - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { k, w: byDay.get(k)?.w ?? 0, l: byDay.get(k)?.l ?? 0 };
  });
  // Days older than twelve months were never read; while the oldest games are still coming, days before them are unknown.
  const from = dayOf.format(new Date(Date.now() - 365 * 86_400_000));
  const known = data.complete ? from : dayOf.format(new Date(Math.min(...games.map((g) => g.end))));
  return (
    <section className={`${PANEL} p-4`}>
      <WinCalendar days={cal} from={from} known={known} labels={{
        lang: L.lang, short: fr ? "4 derniers mois" : "Last 4 months", long: fr ? "12 derniers mois" : "Last 12 months",
        open: fr ? "Voir toute l'année" : "See the whole year", close: fr ? "Fermer" : "Close",
        wins: fr ? "Victoires" : "Wins", losses: fr ? "Défaites" : "Losses",
        pending: known > from ? (fr ? "Les parties plus anciennes sont encore en cours de lecture : recharge dans une minute." : "Older games are still being read: reload in a minute.") : "",
      }} />
      <div className="pt-hours">
        <h2 className={HEAD}>{fr ? "Selon l'heure" : "By time of day"}</h2>
        <p className="pt-sub">{fr ? `Classé solo, 12 derniers mois · heure de début, ${tz.split("/")[1].replace(/_/g, " ")}` : `Solo queue, last 12 months · start time, ${tz.split("/")[1].replace(/_/g, " ")}`}</p>
        <ul className="pt-slices">
          {slices.map((x) => (
            <li key={x.key} className={x.key === best ? "is-best" : ""}>
              <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">{SLICE_ICON[x.key]}</svg>
              <span className="pt-name">{x.name}{x.key === best && <em>{fr ? "Meilleur" : "Best"}</em>}</span>
              {/* Under ten games a rate says little: shown, but greyed. */}
              <b className={x.n >= 10 ? wrTone(x.wr) : "text-mute"}>{x.n ? L.f.pct(x.wr / 100, 0) : "–"}</b>
              <span className="pt-n">{x.n}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const RECORD_ICON: Record<string, React.ReactNode> = {
  kda: <><circle cx="8" cy="8" r="5.6" /><circle cx="8" cy="8" r="2.8" /><circle cx="8" cy="8" r="0.6" fill="currentColor" /></>,
  kills: <><circle cx="8" cy="8" r="5" /><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3" /></>,
  assists: <><circle cx="5.6" cy="5.4" r="2.2" /><circle cx="11" cy="6.4" r="1.8" /><path d="M1.8 13.5a3.8 3.8 0 0 1 7.6 0M9.4 10.4a3.2 3.2 0 0 1 4.8 3.1" /></>,
  fastest: <><circle cx="8" cy="9" r="5" /><path d="M8 6.4V9l1.8 1.2M6.4 2h3.2" /></>,
  streak: <path d="M8.4 1.8c.4 2.2-1.6 3.2-1.6 5.2 0 .9.5 1.6 1.2 1.9-.2-1.3.6-2.1 1.3-2.7.2 1.6 2.2 2.4 2.2 4.6a3.5 3.5 0 0 1-7 0c0-3.6 3.9-5 3.9-9z" />,
  longest: <><path d="M4 2h8M4 14h8" /><path d="M5 2c0 3 3 3.6 3 6S5 11 5 14M11 2c0 3-3 3.6-3 6s3 3 3 6" /></>,
};

/**
 * Personal records: the best single games of the last twelve months of solo queue (what loadSolo keeps for each game:
 * champion, kills, deaths, assists, length, result), and the longest run of wins. Each game record opens its game.
 * A tie goes to the most recent game.
 */
async function PersonalRecords({ cluster, puuid, self, L }: { cluster: string; puuid: string; self: string; L: L }) {
  const fr = L.lang === "fr";
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { return null; }
  const games = data.games.filter((g) => !g.remake && g.dur != null && g.k != null).sort((a, b) => b.end - a.end);
  if (games.length < 5) return null;
  const top = (score: (g: SoloGame) => number, from = games) => from.reduce((b, g) => (score(g) > score(b) ? g : b), from[0]);
  const ratio = (g: SoloGame) => ((g.k ?? 0) + (g.a ?? 0)) / Math.max(1, g.d ?? 0);
  const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
  const line = (g: SoloGame) => `${g.k}/${g.d}/${g.a}`;
  const wins = games.filter((g) => g.win);
  // The longest run of wins, oldest game first.
  let run = 0, best = { n: 0, last: 0 };
  for (const g of [...games].reverse()) { run = g.win ? run + 1 : 0; if (run >= best.n && run > 0) best = { n: run, last: g.end }; }
  const date = (t: number) => new Date(t).toLocaleDateString(fr ? "fr-FR" : "en-GB", { day: "numeric", month: "long" });
  const kda = top(ratio), kills = top((g) => g.k ?? 0), assists = top((g) => g.a ?? 0);
  // A win before 15 minutes is a game someone left (the earliest surrender vote is at 15): not a record.
  const fair = wins.filter((g) => (g.dur ?? 0) >= 15 * 60);
  const fastest = fair.length ? top((g) => -(g.dur ?? 0), fair) : null, longest = top((g) => g.dur ?? 0);
  const records: { key: string; label: string; value: string; game?: SoloGame; sub: string }[] = [
    { key: "kda", label: fr ? "Meilleur KDA" : "Best KDA", value: (kda.d ?? 0) === 0 ? (fr ? "Parfait" : "Perfect") : L.d(ratio(kda)), game: kda, sub: line(kda) },
    { key: "kills", label: fr ? "Plus de kills" : "Most kills", value: String(kills.k), game: kills, sub: line(kills) },
    { key: "assists", label: fr ? "Plus d'assistances" : "Most assists", value: String(assists.a), game: assists, sub: line(assists) },
    ...(fastest ? [{ key: "fastest", label: fr ? "Victoire rapide" : "Fastest win", value: clock(fastest.dur ?? 0), game: fastest, sub: line(fastest) }] : []),
    { key: "streak", label: fr ? "Série de victoires" : "Win streak", value: String(best.n), sub: best.n ? (fr ? `jusqu'au ${date(best.last)}` : `until ${date(best.last)}`) : "" },
    { key: "longest", label: fr ? "Plus longue partie" : "Longest game", value: clock(longest.dur ?? 0), game: longest, sub: longest.win ? (fr ? "Victoire" : "Win") : (fr ? "Défaite" : "Loss") },
  ];
  return (
    <section className={`${PANEL} p-4`}>
      <h2 className={HEAD}>{fr ? "Records personnels" : "Personal records"}</h2>
      <p className="pt-sub">{fr ? `Classé solo, 12 derniers mois · ${games.length} parties` : `Solo queue, last 12 months · ${games.length} games`}</p>
      <ul className="rec-grid">
        {records.map((r) => {
          const ch = r.game && championByKey(r.game.championId);
          const body = (
            <>
              <span className="rec-label">
                <svg aria-hidden viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">{RECORD_ICON[r.key]}</svg>
                {r.label}
              </span>
              <b className="rec-value">{r.value}</b>
              <span className="rec-who">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {ch && <img src={`/dd/champion/${ch.id}.webp`} alt="" width={16} height={16} />}
                {ch && <span className="truncate">{ch.name}</span>}
                <span className="rec-sub">{r.sub}</span>
              </span>
            </>
          );
          return <li key={r.key}>{r.game ? <Link href={`${self}/match/${r.game.id}`} className="rec-cell">{body}</Link> : <div className="rec-cell">{body}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

async function SeasonStats({ cluster, puuid, L }: { cluster: string; puuid: string; L: L }) {
  const { f, d } = L;
  const tr = (en: string, fr: string) => (L.lang === "fr" ? fr : en);
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { return null; }
  const games = data.games.filter((g) => !g.remake && g.dur != null).sort((a, b) => a.end - b.end);
  if (games.length < 5) {
    return (
      <section className={`${PANEL} p-4`}>
        <h2 className={HEAD}>{tr("Statistics", "Statistiques")}</h2>
        <p className="mt-2 text-xs leading-relaxed text-mute">{tr("The solo games of the last twelve months are being read. Reload in a minute.", "Les parties solo des douze derniers mois sont en cours de lecture. Recharge dans une minute.")}</p>
      </section>
    );
  }
  const n = games.length, wins = games.filter((g) => g.win).length, wr = wins / n;
  const group = <T extends string | number>(key: (g: SoloGame) => T) => {
    const m = new Map<T, { games: number; wins: number; k: number; d: number; a: number }>();
    for (const g of games) {
      const e = m.get(key(g)) ?? { games: 0, wins: 0, k: 0, d: 0, a: 0 };
      e.games++; if (g.win) e.wins++; e.k += g.k ?? 0; e.d += g.d ?? 0; e.a += g.a ?? 0;
      m.set(key(g), e);
    }
    return [...m.entries()].sort((a, b) => b[1].games - a[1].games);
  };
  const roles = group((g) => g.role || "").filter(([r]) => ROLE_ORDER.includes(r));
  const roleName: Record<string, string> = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "Bot", UTILITY: "Support" };
  const main = roles[0];
  // Donut: one arc per role, a small gap between them.
  const R = 40, C = 2 * Math.PI * R;
  let acc = 0;
  const arcs = roles.map(([r, v]) => { const len = (v.games / n) * C, o = acc; acc += len; return { r, len, o }; });
  // A session starts after two hours without a game.
  const first = games.filter((g, i) => i === 0 || g.end - (g.dur ?? 0) * 1000 - games[i - 1].end > 2 * 3_600_000);
  const afterLoss = games.filter((g, i) => i > 0 && !games[i - 1].win && g.end - (g.dur ?? 0) * 1000 - games[i - 1].end <= 2 * 3_600_000);
  const cut = (label: string, list: SoloGame[]) => ({ label, n: list.length, wr: list.length ? list.filter((g) => g.win).length / list.length : 0 });
  const habits = [
    cut(tr("Games under 25 min", "Parties de moins de 25 min"), games.filter((g) => (g.dur ?? 0) < 25 * 60)),
    cut(tr("Games over 35 min", "Parties de plus de 35 min"), games.filter((g) => (g.dur ?? 0) > 35 * 60)),
    cut(tr("First game of a session", "1re partie de la session"), first),
    cut(tr("Right after a loss", "Juste après une défaite"), afterLoss),
    cut(tr("Blue side", "Côté bleu"), games.filter((g) => g.side === 100)),
    cut(tr("Red side", "Côté rouge"), games.filter((g) => g.side === 200)),
  ].filter((h) => h.n >= 5);
  // The gap to the player's average in whole percents, the same rounding as the two numbers shown (54 % against an average
  // of 50 % reads +4 %), rather than in decimal "points", which nobody reads.
  const gap = (x: number) => Math.round(x * 100) - Math.round(wr * 100);
  // Same size, weight and spacing as every panel title (HEAD), so all titles of the profile read alike.
  const sub: React.CSSProperties = { fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--color-label)" };
  const rule: React.CSSProperties = { marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.07)" };
  return (
    <section className={`${PANEL} p-4`}>
      <h2 className={HEAD}>{tr("Statistics", "Statistiques")}</h2>
      <p style={{ marginTop: 2, fontSize: 11, color: "var(--color-mute)" }}>
        {tr(`Solo queue, last 12 months · ${n} games`, `Classé solo, 12 derniers mois · ${n} parties`)}{games.length < data.total - 5 ? tr(` read of ${data.total}`, ` lues sur ${data.total}`) : ""}
      </p>

      {main && (
        <div style={{ marginTop: 14 }}>
          <p style={sub}>{tr("Roles played", "Rôles joués")}</p>
          <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ position: "relative", width: 84, height: 84, flex: "none" }}>
              <svg viewBox="0 0 100 100" width="84" height="84" role="img" aria-label={tr("Share of games by role", "Part des parties par rôle")} style={{ transform: "rotate(-90deg)" }}>
                <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="11" />
                {arcs.map((a) => <circle key={a.r} cx="50" cy="50" r={R} fill="none" stroke={ROLE_COLOR[a.r]} strokeWidth="11" strokeDasharray={`${Math.max(0, a.len - (arcs.length > 1 ? 2 : 0))} ${C}`} strokeDashoffset={-a.o} />)}
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", textAlign: "center" }}>
                <span style={{ ...sub, fontSize: 8.5 }}>Main</span>
                <span style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.15 }}>{roleName[main[0]]}</span>
              </div>
            </div>
            <table style={{ flex: 1, fontSize: 12, fontVariantNumeric: "tabular-nums", borderCollapse: "collapse" }}>
              <thead><tr style={{ ...sub, fontSize: 9 }}><th /><th style={{ textAlign: "right", fontWeight: 800, paddingBottom: 3, paddingLeft: 8 }}>{tr("Games", "Jeux")}</th><th style={{ textAlign: "right", fontWeight: 800, paddingBottom: 3, paddingLeft: 8 }}>%</th><th style={{ textAlign: "right", fontWeight: 800, paddingBottom: 3, paddingLeft: 8 }}>{tr("Win", "Vict.")}</th></tr></thead>
              <tbody>
                {roles.map(([r, v]) => (
                  <tr key={r}>
                    <td style={{ padding: "2.5px 0" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
                        <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2.5, background: ROLE_COLOR[r], flex: "none" }} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/dd/position/${r}.svg`} alt="" width={13} height={13} style={{ opacity: 0.85 }} />{roleName[r]}
                      </span>
                    </td>
                    <td style={{ textAlign: "right", paddingLeft: 8, fontWeight: 700 }}>{v.games}</td>
                    <td style={{ textAlign: "right", paddingLeft: 8, color: "var(--color-mute)" }}>{f.pct(v.games / n, 0)}</td>
                    <td style={{ textAlign: "right", paddingLeft: 8, fontWeight: 700 }} className={v.games >= 5 ? wrTone(pct(v.wins, v.games)) : "text-mute"}>{f.pct(v.wins / v.games, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {habits.length > 0 && (
        <div style={rule}>
          <p style={sub}>{tr("Habits", "Données comportementales")}</p>
          <p style={{ marginTop: 3, fontSize: 10.5, lineHeight: 1.4, color: "var(--color-mute)" }}>{tr(`Your win rate in each case, and how far it is from your average of ${f.pct(wr, 0)} (the white mark).`, `Ton taux de victoire dans chaque cas, et son écart avec ta moyenne de ${f.pct(wr, 0)} (le trait blanc).`)}</p>
          {/* One glass line per case: the case and its games, the win rate with how far it is from the average in a
              coloured chip, then a thin bar with a white tick at the average. */}
          <ul className="hb">
            {habits.map((h) => {
              const g = gap(h.wr);
              return (
                <li key={h.label} className={g > 0 ? "is-up" : g < 0 ? "is-down" : "is-even"} title={`${h.n} ${tr("games", "parties")}`}>
                  <span className="hb-txt"><b>{h.label}</b><small>{h.n} {tr("games", "parties")}</small></span>
                  <span className="hb-num"><b>{f.pct(h.wr, 0)}</b><i>{g === 0 ? tr("average", "moyenne") : `${g > 0 ? "+" : "−"}${Math.abs(g)} %`}</i></span>
                  <span className="hb-bar" style={{ "--w": `${Math.max(2, h.wr * 100)}%`, "--avg": `${wr * 100}%` } as React.CSSProperties} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

async function BannerArt({ cluster, puuid, queue, pick }: { cluster: string; puuid: string; queue?: number; pick?: { champion?: string; skin?: number } }) {
  // The player chose their banner on /account: that champion and skin, whatever they played.
  const chosen = pick?.champion ? championById(pick.champion) : null;
  const skin = chosen && pick?.skin && isSkin(chosen.id, pick.skin) ? pick.skin : 0;
  let ch = chosen;
  if (!ch) {
    let lines;
    try { ({ lines } = await loadLines(cluster, puuid, queue)); } catch { return null; }
    const top = summarize(lines).champs[0];
    ch = top ? championByKey(top.championId) : null;
  }
  if (!ch) return null;
  const fade = BANNER_FADE;
  return (
    <div aria-hidden className="rise" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "min(62%, 760px)", overflow: "hidden", borderRadius: "inherit", pointerEvents: "none", maskImage: fade, WebkitMaskImage: fade }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={bannerSrc(ch.id, skin)} alt="" style={BANNER_IMG} />
      {/* The same art, very blurred and faint, tints the page's background halo. */}
      <style>{`:root{--profile-art:url("${bannerSrc(ch.id, skin)}")}`}</style>
    </div>
  );
}

/** Strings of the owner's banner and note (kept apart from T: the profile's own strings). */
const TA = dict({ customize: "Customize" }, { fr: { customize: "Personnaliser" } });

type ChampRow = { championId: number; games: number; wins: number; k: number; d: number; a: number; lp: number | null; deltas?: number[] };
/**
 * Champion stats under the rank: one glass card per champion, its splash fading out to the right. With every queue or
 * the solo queue (and a solo rank), the ranked solo games of the season we have read, with the LP each champion won or
 * lost; with Flex or ARAM, the recent games of that queue (no LP there).
 */
async function Champions({ cluster, puuid, queue, L, ranks, solo, snaps, champsHref }: { cluster: string; puuid: string; queue?: number; L: L; champsHref?: string; ranks?: Promise<Map<number, { rank: number; total: number; games: number }>>; solo?: Rank | null; snaps?: Snap[] | null }) {
  const { t, f, d } = L;
  const fr = L.lang === "fr";
  let rows: ChampRow[] = [];
  if (solo && snaps && (queue == null || queue === 420)) {
    let games: SoloGame[];
    try { ({ games } = await loadSolo(cluster, puuid)); } catch { return null; }
    const lp = new Map(lpSeries(games, snaps, ladder(solo.tier, solo.rank, solo.leaguePoints)).points.map((p) => [p.id, p.d]));
    const by = new Map<number, ChampRow>();
    for (const g of games) {
      if (g.remake || g.gone || !g.championId) continue;
      const r = by.get(g.championId) ?? { championId: g.championId, games: 0, wins: 0, k: 0, d: 0, a: 0, lp: 0 };
      r.games++; r.wins += g.win ? 1 : 0; r.k += g.k ?? 0; r.d += g.d ?? 0; r.a += g.a ?? 0; r.lp = (r.lp ?? 0) + (lp.get(g.id) ?? 0); (r.deltas ??= []).push(lp.get(g.id) ?? 0);
      by.set(g.championId, r);
    }
    rows = [...by.values()].sort((x, y) => y.games - x.games);
  } else {
    let lines;
    try { ({ lines } = await loadLines(cluster, puuid, queue)); } catch { return null; }
    rows = summarize(lines).champs.map((c) => ({ championId: c.championId, games: c.games, wins: c.wins, k: c.k, d: c.d, a: c.a, lp: null }));
  }
  if (!rows.length) return null;
  const avg = (n: number, g: number) => d(n / Math.max(1, g));
  const games = (n: number) => `${n} ${fr ? (n > 1 ? "parties" : "partie") : n > 1 ? "games" : "game"}`;
  const kdaTone = (r: number) => (r >= 4 ? "is-great" : r >= 3 ? "is-good" : "");
  const lpTone = (lp: number) => (lp > 0 ? "is-up" : lp < 0 ? "is-down" : "");
  // The five most played only: the full list is one click away (Stats par champion).
  const top = rows.slice(0, 5).flatMap((c) => { const ch = championByKey(c.championId); return ch ? [{ ...c, ch, wr: pct(c.wins, c.games), ratio: kda(c) }] : []; });
  return (
    <section className={`${PANEL} p-4`}>
      <h2 className={HEAD}>{t.champPerf}</h2>

      {/* One line per champion, no columns: each number says what it is. The most played champion has its splash art,
          faded behind the numbers; the others a round portrait, ringed green when they win more than they lose. */}
      <ol className="cp-ln">
        {top.map((c, i) => (
          <li key={c.championId} className={i === 0 ? "is-first" : ""}>
            <Link href={`/build/${c.ch.id}`} className="cp-ln-row" style={i === 0 ? ({ "--art": `url(/dd/loading/${c.ch.id}.webp)`, ...faceFrame(c.ch.id) } as React.CSSProperties) : undefined}>
              {i > 0 && <span className={`cp-ln-face ${c.wr >= 50 ? "is-win" : "is-loss"}`} style={{ "--art": `url(/dd/loading/${c.ch.id}.webp)` } as React.CSSProperties} />}
              <span className="cp-ln-txt">
                <span className="cp-name">{c.ch.name}</span>
                <b className={`cp-ln-ratio ${kdaTone(c.ratio) || "cp-w"}`}>{d(c.ratio)} KDA</b>
                <b className={`cp-ln-wr ${wrTone(c.wr)}`} title={`${c.wins}${t.w} ${c.games - c.wins}${t.l}`}>{f.pct(c.wr / 100, 0)}</b>
                <span className={`cp-ln-lp ${c.lp != null ? lpTone(c.lp) : ""}`}>{c.lp != null ? `${c.lp > 0 ? "+" : ""}${f.n(Math.round(c.lp))} ${t.lp}` : ""}</span>
                <span className="cp-ln-avg">{avg(c.k, c.games)} / <i>{avg(c.d, c.games)}</i> / {avg(c.a, c.games)}</span>
                <span className="cp-ln-n">{games(c.games)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      {/* The full per-champion statistics live in the profile's Champions tab: one line leads there. */}
      {champsHref && (
        <Link href={champsHref} className="season-more">
          <span>{fr ? "Stats par champion" : "Stats per champion"}</span>
          <svg aria-hidden viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </Link>
      )}
    </section>
  );
}

/**
 * Where to draw a champion's loading-screen art in the first champion line so its face sits in the portrait's place, at
 * the height of the name, whatever the art. data/champ-faces.json gives the face for each champion: centre x and y and
 * width, as shares of the art (found by face detection, placed by hand where it fails). The art is scaled so the face is
 * about 30 px wide, then moved so the face lands on the target point, never leaving a gap in the 89 × 62 px strip; an
 * art whose face is far on the right is mirrored.
 */
function faceFrame(id: string): Record<string, string> {
  const f = (FACES as Record<string, number[]>)[id];
  if (!f) return {};
  // A face far on the right could not reach the portrait's place: the art is drawn mirrored instead.
  const flip = f[0] > 0.68, fx = flip ? 1 - f[0] : f[0], [, fy, fw] = f, W = 89, H = 62, tx = 42, ty = 21;
  const w = Math.min(4 * W, Math.max(W, 30 / Math.max(0.05, fw))), h = (w * 560) / 308;
  const x = Math.min(0, Math.max(W - w, tx - fx * w)), y = Math.min(0, Math.max(H - h, ty - fy * h));
  // Mirrored, the strip is flipped as a whole, so the art is placed from the other side and its fade turned round.
  if (flip) return { "--fs": `${w.toFixed(1)}px`, "--fp": `${(W - w - x).toFixed(1)}px ${y.toFixed(1)}px`, "--flip": "-1", "--fade": "270deg", "--fo": "50% 30%" };
  return { "--fs": `${w.toFixed(1)}px`, "--fp": `${x.toFixed(1)}px ${y.toFixed(1)}px` };
}

const scoreTone = (n: number) => (n >= 90 ? "score-gold" : n >= 75 ? "text-accent" : n >= 55 ? "text-ally" : n >= 40 ? "text-ink" : "text-enemy");
/** 90 and up is gold, brighter the closer to 100 (--g: 0 at 90, 1 at 100). */
const scoreGlow = (n: number) => (n >= 90 ? ({ "--g": Math.min(1, (n - 90) / 10).toFixed(2) } as React.CSSProperties) : undefined);
function Tag({ p, L, compact = false }: { p: Rated; L: L; compact?: boolean }) {
  const star = p.tag === "MVP" || p.tag === "ACE";
  return <span className={`inline-block ${compact ? "min-w-7 py-px leading-[16px]" : "min-w-9"} rounded px-1 text-center text-[10px] font-extrabold ${p.tag === "MVP" ? "tag-mvp-soft" : p.tag === "ACE" ? "bg-label/15 text-label" : "bg-white/[0.07] text-mute"}`}>{star ? p.tag : L.t.ord(p.place)}</span>;
}
function Loadout({ p, size, L }: { p: MatchPlayer; size: number; L: L }) {
  const keystone = p.perks?.styles[0]?.selections[0]?.perk, second = p.perks?.styles[1]?.style;
  const cell = (node: React.ReactNode, key: string | number) => <span key={key} style={{ width: size, height: size }}>{node}</span>;
  return (
    <span className="grid shrink-0 grid-flow-col grid-rows-2 gap-0.5">
      {[p.summoner1Id, p.summoner2Id].map((x, i) => { const sp = spell(x, L.lang); return cell(sp && <Icon link kind="spell" id={sp.id} alt={sp.name} size={size} className="rounded" />, i); })}
      {cell(keystone && <Icon link kind="rune" id={keystone} alt={rune(keystone, L.lang)?.name ?? L.t.keystone} size={size} className="rounded-full bg-black/50" />, "k")}
      {cell(second && <Icon link kind="rune" id={second} alt={rune(second, L.lang)?.name ?? L.t.secondTree} size={size} className="rounded-full bg-black/50 p-[3px]" />, "s")}
    </span>
  );
}

const OBJ = ["tower", "dragon", "baron", "horde", "riftHerald"];
/** Each objective's glyph in /objectives (white on transparent, tinted in CSS). */
const OBJ_GLYPH: Record<string, string> = { tower: "tower", dragon: "dragon", baron: "baron", horde: "grubs", riftHerald: "herald" };

/**
 * The objectives both teams took, shown once, between their two tables rather than above each: over each glyph the
 * count of the team above, under it the count of the team below, each in its result's colour; the smaller count fades.
 */
function ObjHinge({ l, L }: { l: Line; L: L }) {
  const { t } = L, [a, b] = l.objectives;
  const tone = (side: 0 | 1) => (l.remake ? "" : l.teams[side][0]?.win ? " is-win" : " is-loss");
  const label = OBJ.map((k) => `${t.obj[k][1]} ${a[k] ?? 0} – ${b[k] ?? 0}`).join(", ");
  return (
    <div className="obj-hinge" role="img" aria-label={label}>
      {OBJ.map((k) => {
        const x = a[k] ?? 0, y = b[k] ?? 0;
        return (
          <span key={k} className="obj-col" title={`${t.obj[k][1]}${L.lang === "fr" ? " :" : ":"} ${x} – ${y}`}>
            <b className={`${tone(0)}${x < y ? " is-less" : ""}`}>{x}</b>
            <i style={{ "--g": `url(/objectives/${OBJ_GLYPH[k]}.png)` } as React.CSSProperties} />
            <b className={`${tone(1)}${y < x ? " is-less" : ""}`}>{y}</b>
          </span>
        );
      })}
    </div>
  );
}
/** The ten players of a game, team by team: what the row above summarises for one of them. */
/** The score gap between two same-role players from which a lane is named ("ADC diff"): reached by about six games in ten. */
const DIFF_MIN = 25;
/** The lane that decided a game: the role whose two players' game scores are furthest apart, when far enough. `up`: the gap was ours. */
function laneDiff(l: Line) {
  const gaps = Object.keys(ROLE_SHORT).flatMap((role) => {
    const a = l.teams[0].find((p) => p.teamPosition === role), b = l.teams[1].find((p) => p.teamPosition === role);
    return a && b ? [{ role, a, b, d: a.score - b.score }] : [];
  }).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  return gaps[0] && Math.abs(gaps[0].d) >= DIFF_MIN ? { ...gaps[0], up: gaps[0].d > 0 } : null;
}

/**
 * One sentence on the last game, the first thing a player wants after it ("my fault or the team's?"), and under it the
 * numbers that back it: the player's game score, the four teammates' average (60 is an average game) and the lane that
 * decided it. Says what the scores say, kind when the player did their part, plain when they did not.
 */
function LastVerdict({ l, L }: { l: Line; L: L }) {
  const fr = L.lang === "fr";
  const mine = [...l.teams[0]].sort((a, b) => b.score - a.score);
  const pos = mine.findIndex((p) => p.puuid === l.me.puuid) + 1;
  const mates = l.teams[0].filter((p) => p.puuid !== l.me.puuid);
  if (!pos || mates.length < 4) return null;
  const avg = Math.round(mates.reduce((x, p) => x + p.score, 0) / mates.length);
  const diff = laneDiff(l);
  const mvp = l.me.tag === "MVP", ace = l.me.tag === "ACE";
  const head = fr
    ? l.win
      ? mvp ? "Victoire, et c'est toi le MVP." : pos === 1 ? "Victoire, avec le meilleur score de ton équipe." : pos <= 3 ? "Victoire, et tu as fait ta part." : "Victoire d'équipe : les autres ont tiré plus fort."
      : ace || pos === 1 ? "Défaite, mais tu as fait ta part : meilleur score de ton équipe." : pos === 2 ? "Défaite, mais tu as fait ta part : 2e score de ton équipe." : avg < 50 ? "Défaite : toute l'équipe est passée à côté." : "Défaite, et pas ta meilleure partie."
    : l.win
      ? mvp ? "A win, and you were the MVP." : pos === 1 ? "A win, with your team's best score." : pos <= 3 ? "A win, and you did your part." : "A team win: the others pulled harder."
      : ace || pos === 1 ? "A loss, but you did your part: your team's best score." : pos === 2 ? "A loss, but you did your part: your team's 2nd score." : avg < 50 ? "A loss: the whole team missed it." : "A loss, and not your best game.";
  const champ = (id: number) => championByKey(id)?.name ?? "?";
  const lane = diff && (fr
    ? `${ROLE_SHORT[diff.role]} diff : ${champ(diff.a.championId)} ${diff.a.score} contre ${champ(diff.b.championId)} ${diff.b.score}`
    : `${ROLE_SHORT[diff.role]} diff: ${champ(diff.a.championId)} ${diff.a.score} vs ${champ(diff.b.championId)} ${diff.b.score}`);
  return (
    <div className={`lv ${l.win ? "is-win" : "is-loss"}`}>
      <p className="lv-head"><span className="lv-cap">{fr ? "Dernière partie" : "Last game"}</span>{head}</p>
      <p className="lv-proof">
        {fr ? <>Ton score <b>{l.me.score}</b> · tes coéquipiers <b>{avg}</b> en moyenne (60 : une partie moyenne)</> : <>Your score <b>{l.me.score}</b> · your teammates <b>{avg}</b> on average (60 is an average game)</>}
        {lane && <> · {lane}</>}
      </p>
    </div>
  );
}

function Detail({ l, region, puuid, L, dr }: { l: Line; region: string; puuid: string; L: L; /** The game's deserved rank for the profile's player: its level serves for the nine others too. */ dr?: GameRank | null }) {
  const { t, d } = L;
  const top = Math.max(1, ...l.teams.flat().map((p) => p.totalDamageDealtToChampions));
  const everyone = l.teams.flat().map((p) => p.puuid).filter(Boolean);
  return (
    <div className="row-detail space-y-3 overflow-x-auto p-3">
      {/* The full analysis of this game: a wide frosted button at the top of the details. */}
      {!l.remake && (
        <Link href={`/player/${region}/${riotIdSlug(l.me.riotIdGameName ?? "", l.me.riotIdTagline ?? "")}/match/${l.id}`} className="an-cta">
          <svg aria-hidden viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 13.5h12M3.5 10.5l3-3.5 2.5 2 3.5-5" /></svg>
          <b>{t.analyseGame}</b>
          <svg aria-hidden className="an-go" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
        </Link>
      )}
      {l.teams.map((team, side) => {
        const win = team[0]?.win, kills = team.reduce((n, p) => n + p.kills, 0);
        return (
          <Fragment key={side}>
          {side === 1 && <ObjHinge l={l} L={L} />}
          <table className="w-full min-w-[700px] table-fixed border-separate border-spacing-y-0.5 text-xs tabular-nums">
            <caption className="mb-1 text-left">
              {/* The champions this side banned, greyed and struck through, on the right of the team's title. */}
              {l.bans[side].length > 0 && (
                <span className="float-right flex items-center gap-1">
                  <span className="cap mr-1 text-[10px] font-bold text-mute">{t.bans}</span>
                  {l.bans[side].map((id, i) => {
                    const c = championByKey(id);
                    return c && (
                      <span key={i} className="ban" title={t.bannedChamp(c.name)}>
                        <Icon link kind="champion" id={c.id} alt={t.bannedChamp(c.name)} size={22} className="rounded" />
                      </span>
                    );
                  })}
                </span>
              )}
              <span className={`mr-2 text-sm font-extrabold ${l.remake ? "text-mute" : win ? "text-ally" : "text-enemy"}`}>{l.remake ? t.remake : win ? t.victory : t.defeat}</span>
              <span className="text-mute">{team[0]?.teamId === 100 ? t.blue : t.red} · {kills} {t.kills}</span>
            </caption>
            {/* Fixed widths, so the two teams' columns line up. */}
            <colgroup><col className="w-11" /><col /><col className="w-[178px]" /><col className="w-[78px]" /><col className="w-[80px]" /><col className="w-[104px]" /><col className="w-11" /></colgroup>
            <thead className="sr-only"><tr>{t.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {team.map((p, i) => {
                const ch = championByKey(p.championId), mine = p.puuid === puuid;
                const who = p.riotIdGameName && p.riotIdTagline;
                const cell = `py-1 ${mine ? "bg-white/[0.08]" : "bg-white/[0.025]"}`;
                return (
                  <tr key={i}>
                    <td className={`${cell} rounded-l pl-2`}>{!l.remake && <Tag p={p} L={L} compact />}</td>
                    <td className={`${cell} pl-1`}>
                      <span className="flex items-center gap-2">
                        {/* The champion with its level and role, then its spells and runes, then the player. */}
                        <span className="relative shrink-0">
                          {ch ? <span className="pt" style={{ width: 34, height: 34 }}><Icon link kind="champion" id={ch.id} alt={ch.name} size={34} /></span> : <span className="block size-[34px]" />}
                          {p.teamPosition && ROLE_SHORT[p.teamPosition] && (
                            <span title={ROLE_SHORT[p.teamPosition]} className="absolute -bottom-1 -left-1 z-10 grid size-[15px] place-items-center rounded bg-[#141722] ring-1 ring-white/15">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={`/dd/position/${p.teamPosition}.svg`} alt={ROLE_SHORT[p.teamPosition]} width={10} height={10} style={{ width: 10, height: 10, filter: "none" }} />
                            </span>
                          )}
                          <span className="absolute -bottom-1 -right-1 z-10 rounded bg-black/85 px-[3px] text-[9px] font-bold leading-[13px] ring-1 ring-white/10">{p.champLevel}</span>
                        </span>
                        <span className="max-sm:hidden"><Loadout p={p} size={18} L={L} /></span>
                        {/* The name in a fixed width, so every rank sits in the same column. */}
                        <span className="w-[7.75rem] min-w-0 shrink-0 truncate">
                          {/* Resting the pointer on a named player shows their last five results. */}
                          {who && p.puuid ? <PlayerForm region={region} puuid={p.puuid} lang={L.lang}>
                            {mine
                              ? <span className="font-bold text-accent">{p.riotIdGameName}</span>
                              : <Link href={`/player/${region}/${riotIdSlug(p.riotIdGameName!, p.riotIdTagline!)}`} className="font-bold text-ink hover:text-label hover:underline">{p.riotIdGameName}</Link>}
                          </PlayerForm>
                            : <span className={`font-bold ${mine ? "text-accent" : "text-mute"}`}>{p.riotIdGameName || t.hidden}</span>}
                        </span>
                        {p.puuid && !l.remake && <PlayerRank game={l.id} region={region} puuid={p.puuid} puuids={everyone} lang={L.lang} />}
                      </span>
                    </td>
                    <td className={cell}><Items me={p} size={21} lang={L.lang} line /></td>
                    <td className={`${cell} text-center leading-tight`}>
                      <p className="text-[13px] font-bold">{p.kills}<span className="font-normal text-mute/60"> / </span><span className="text-enemy">{p.deaths}</span><span className="font-normal text-mute/60"> / </span>{p.assists}</p>
                      <p className={`text-[10.5px] font-semibold ${p.deaths ? "text-mute" : "text-ink"}`}>{p.deaths ? `${d(kda({ k: p.kills, d: p.deaths, a: p.assists }))} KDA` : t.perfect}</p>
                    </td>
                    <td className={`${cell} text-center leading-tight`}>
                      <p className="text-[12px] font-bold text-ink">{d((p.totalMinionsKilled + p.neutralMinionsKilled) / Math.max(1, l.minutes))} CS/m</p>
                      <p className="text-[10.5px] text-mute">{L.f.pct(pct(p.kills + p.assists, kills) / 100, 0)} {t.kp}</p>
                    </td>
                    <td className={cell}>
                      <span className="block h-1.5 overflow-hidden rounded-full bg-white/10"><span className={`block h-full rounded-full ${win ? "bg-ally" : "bg-enemy"}`} style={{ width: `${(100 * p.totalDamageDealtToChampions) / top}%` }} /></span>
                      <span className="mt-0.5 block text-[10px] text-mute">{t.damage(d(p.totalDamageDealtToChampions / 1000))}</span>
                    </td>
                    <td className={`${cell} rounded-r pr-2 text-right text-base font-extrabold ${scoreTone(p.score)}`} >{l.remake ? "" : <button type="button" popoverTarget={`score-${l.id}-${p.puuid}`} className="sc-btn" style={scoreGlow(p.score)} title={L.lang === "fr" ? "Voir le détail du score" : "See how the score is made"}>{p.score}</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </Fragment>
        );
      })}
      {/* Each player's score breakdown: opened by clicking their score, closed by clicking anywhere else. */}
      {!l.remake && [...l.teams[0], ...l.teams[1]].map((p) => <ScoreCard key={p.puuid} l={l} me={p} L={L} id={`score-${l.id}-${p.puuid}`} mine={p.puuid === puuid} dr={p.puuid === puuid ? dr : drOther(l, p, dr)} />)}
    </div>
  );
}

function Items({ me, size = 20, lang, line = false }: { me: MatchPlayer; size?: number; lang: Lang; line?: boolean }) {
  const box = (id: number, i: number, round = false) => {
    const it = id ? itemText(id, lang) : undefined;
    return it
      // Every item opens its page, in the row (a link inside the <summary> navigates instead of opening the game) and in the table.
      ? <Link key={i} href={`/item/${id}`} className={`item-link ${round ? "rounded-full" : "rounded"}`}><Icon kind="item" id={id} alt={it.name} size={size} className={round ? "rounded-full" : "rounded"} /></Link>
      : <span key={i} aria-hidden style={{ width: size, height: size }} className={`bg-black/30 ring-1 ring-inset ring-white/[0.06] ${round ? "rounded-full" : "rounded"}`} />;
  };
  return (
    <span className={line ? "flex shrink-0 items-center gap-0.5" : "grid shrink-0 grid-cols-4 gap-1"}>
      {[me.item0, me.item1, me.item2, me.item3, me.item4, me.item5].map((id, i) => box(id, i))}
      {line ? <span className="ml-1.5">{box(me.item6, 6, true)}</span> : box(me.item6, 6, true)}
    </span>
  );
}

function Team({ players, me, region }: { players: MatchPlayer[]; me: string; region: string }) {
  return (
    <span className="flex gap-0.5">
      {players.map((p, i) => {
        const ch = championByKey(p.championId);
        const who = p.riotIdGameName && p.riotIdTagline ? `${p.riotIdGameName}#${p.riotIdTagline}` : "";
        const img = ch ? <Icon kind="champion" id={ch.id} alt={`${ch.name}${who ? `, ${who}` : ""}`} size={20} className={`rounded-sm ${p.puuid === me ? "ring-2 ring-accent" : "opacity-80"}`} /> : <span className="size-5" />;
        return who && p.puuid !== me
          ? <Link key={i} href={`/player/${region}/${riotIdSlug(p.riotIdGameName!, p.riotIdTagline!)}`} className="hover:brightness-150">{img}</Link>
          : <span key={i}>{img}</span>;
      })}
    </span>
  );
}

/** The build score of a game: a small tile next to the items, the % over a thin bar; gold with a check on a perfect build. */
/**
 * The game score: a slim vertical meter that fills with the score, the number beside it and the MVP/ACE/place under it.
 * Colour follows the score; gold from 90, glowing more toward 100.
 */
function ScoreGauge({ p, L, dr, hint }: { p: Rated; L: L; /** The rank this game was worth: shown in place of the score while the pointer is over it. */ dr?: GameRank | null; /** Show the rank once, briefly, when the page opens: tells the reader it is there. */ hint?: boolean }) {
  const tone = p.score >= 90 ? "g-gold" : p.score >= 70 ? "g-high" : p.score >= 50 ? "g-mid" : "g-low";
  const tag = p.tag === "MVP" || p.tag === "ACE" ? p.tag : null;
  return (
    <div className={`sr ${tone} ${dr ? "has-rank" : ""} ${dr && hint ? "is-hint" : ""}`} style={scoreGlow(p.score)} title={dr ? drHelp(dr, L) : `${p.score} / 100`}>
      <span className="sr-face sr-a">
      <span className="sr-text leading-none">
        <CountUp to={p.score} className="sr-num" />
        <span className={`sg-tag ${tag === "MVP" ? "is-mvp" : tag === "ACE" ? "is-ace" : ""}`}>{tag ?? L.t.ord(p.place)}</span>
      </span>
      {/* A thick ring filled to the score, starting at the top. */}
      <svg aria-hidden viewBox="0 0 34 34" className="sr-ring">
        <circle cx="17" cy="17" r="13" fill="none" strokeWidth="6" className="sr-track" />
        {/* Round ends, like DPM: the arc is shortened by the caps so a 100 closes exactly. */}
        <circle cx="17" cy="17" r="13" fill="none" strokeWidth="6" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.max(1, Math.min(100, p.score) - (p.score >= 100 ? 0 : 7))} 100`} transform="rotate(-77 17 17)" className="sr-arc" />
      </svg>
      </span>
      {/* The other face, same layout: the crest, then the rank in words over a short caption. */}
      {dr && (
        <span className="sr-face sr-b" aria-hidden>
          <TierMark tier={dr.rank.tier} size={17} />
          <span className="sr-text leading-none">
            <b className="sr-rank" style={{ color: TIER_MARK[dr.rank.tier.toLowerCase()] }}>{rankShort(dr.rank, L)}</b>
            <span className="sg-tag">{L.lang === "fr" ? "rang estimé" : "est. rank"}</span>
          </span>
        </span>
      )}
    </div>
  );
}

const SCORE_LABEL: Record<Lang, Record<ScoreKey, string>> = {
  fr: { kda: "KDA", kp: "Participation aux kills", dmg: "Dégâts aux champions", gold: "Or gagné", cs: "Farm", obj: "Dégâts aux objectifs", lane: "Avance en phase de lane", vision: "Score de vision", tank: "Dégâts encaissés" },
  en: { kda: "KDA", kp: "Kill participation", dmg: "Damage to champions", gold: "Gold earned", cs: "Farm", obj: "Damage to objectives", lane: "Lead out of the laning phase", vision: "Vision score", tank: "Damage taken" },
};
/**
 * The score's breakdown, over the page: the score on its ring, then each of the five numbers with yours, the game's
 * average, how much it counts, and the points it brought, drawn as a bar from the centre (green for points won, red for
 * points lost). Then the team's kill lead, and the sum. Opened from the score in the game row.
 */
/** `mine`: the profile owner's own score ("your numbers"); anyone else's reads "their numbers". */
function ScoreCard({ l, me, L, id, mine = true, dr }: { l: Line; me: Rated; L: L; id: string; mine?: boolean; dr?: GameRank | null }) {
  const b = scoreParts([...l.teams[0], ...l.teams[1]], me.puuid, l.minutes);
  if (!b) return null;
  const fr = L.lang === "fr", { d, f } = L;
  const c = championByKey(me.championId);
  const tone = me.score >= 90 ? "g-gold" : me.score >= 70 ? "g-high" : me.score >= 50 ? "g-mid" : "g-low";
  const show = (k: ScoreKey, v: number) => k === "kda" ? d(v) : k === "lane" ? (v >= 0.5 ? (fr ? "Oui" : "Yes") : v > 0 ? f.pct(v, 0) : (fr ? "Non" : "No")) : k === "kp" ? f.pct(v, 0) : k === "vision" ? String(Math.round(v)) : `${d(v / 1000)}k`;
  const pts = (x: number) => `${x >= 0 ? "+" : "−"}${d(Math.abs(x))}`;
  const tag = me.tag === "MVP" || me.tag === "ACE" ? me.tag : L.t.ord(me.place);
  return (
    <div popover="auto" id={id} className="sb">
      <button type="button" popoverTarget={id} popoverTargetAction="hide" className="sb-x" aria-label={fr ? "Fermer" : "Close"}>
        <svg aria-hidden viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m3 3 6 6m0-6-6 6" /></svg>
      </button>
      <div className="sb-head">
        <div className={`sb-ring sr ${tone}`}>
          <svg aria-hidden viewBox="0 0 34 34">
            <circle cx="17" cy="17" r="14" fill="none" strokeWidth="3.2" className="sr-track" />
            <circle cx="17" cy="17" r="14" fill="none" strokeWidth="3.2" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.max(1, Math.min(99, me.score) - 3)} 100`} transform="rotate(-84 17 17)" className="sr-arc" />
          </svg>
          <span className="sb-num sr-num">{me.score}</span>
        </div>
        <div className="min-w-0">
          <p className="sb-cap">{fr ? "Score de partie" : "Game score"}</p>
          {/* The place in the game, big: MVP or ACE in their colour, else the rank among the ten. */}
          <p className={`sb-place${tag === "MVP" ? " is-mvp" : tag === "ACE" ? " is-ace" : ""}`}>
            <b>{tag}</b>
            <span>{tag === "MVP" || tag === "ACE" ? `${L.t.ord(me.place)} ${fr ? "sur" : "of"} 10` : (fr ? "sur 10 joueurs" : "of 10 players")}</span>
          </p>
        </div>
        <p className="sb-who">
            {c && <Icon kind="champion" id={c.id} alt="" size={22} className="rounded-full" />}
            <span>{c?.name}</span>
            <span className="sb-kda">{me.kills}/{me.deaths}/{me.assists}</span>
            <span className={me.win ? "text-ally" : "text-enemy"}>{me.win ? (fr ? "Victoire" : "Win") : (fr ? "Défaite" : "Loss")}</span>
        </p>
      </div>
      {dr && <DeservedBlock dr={dr} L={L} />}
      {/* The numbers one by one: on the right on a wide screen, under the head on a narrow one. */}
      <div className="sb-main">
      <div className="sb-cols" aria-hidden><span /><span>{mine ? (fr ? "Toi" : "You") : (fr ? "Joueur" : "Player")}</span><span>{fr ? "Repère" : "Mark"}</span><span className="sb-cols-pts">Points</span><span /></div>
      <ol className="sb-rows">
        {b.parts.map((p, i) => (
          <li key={p.key} style={{ "--k": i } as React.CSSProperties}>
            <p className="sb-name">{SCORE_LABEL[L.lang][p.key]}<span>{fr ? "compte pour" : "counts"} {f.pct(p.weight, 0)}</span></p>
            <b className="sb-val">{p.share !== undefined ? f.pct(p.share, 0) : show(p.key, p.value)}</b>
            <span className="sb-avg">{p.usual !== undefined ? f.pct(p.usual, 0) : show(p.key, p.mean)}</span>
            <span className={`sb-bar ${p.points >= 0 ? "is-up" : "is-down"}`}><i style={{ width: `${Math.min(50, (Math.abs(p.points) / 8) * 50)}%` }} /></span>
            <b className={`sb-pts ${p.points >= 0.05 ? "is-up" : p.points <= -0.05 ? "is-down" : ""}`}>{pts(p.points)}</b>
          </li>
        ))}
        <li className="is-result" style={{ "--k": b.parts.length } as React.CSSProperties}>
          <p className="sb-name">{fr ? "Écart de kills des équipes" : "Team kill gap"}<span>{fr ? `en ${Math.round(l.minutes)} min` : `in ${Math.round(l.minutes)} min`}</span></p>
          <b className="sb-val">{b.lead.kills > 0 ? "+" : b.lead.kills < 0 ? "−" : ""}{Math.abs(b.lead.kills)}</b><span className="sb-avg">0</span>
          <span className={`sb-bar ${b.lead.points >= 0 ? "is-up" : "is-down"}`}><i style={{ width: `${Math.min(50, (Math.abs(b.lead.points) / 8) * 50)}%` }} /></span>
          <b className={`sb-pts ${b.lead.points >= 0.05 ? "is-up" : b.lead.points <= -0.05 ? "is-down" : ""}`}>{pts(b.lead.points)}</b>
        </li>
      </ol>
      </div>
      <GameScale l={l} me={me} fr={fr} mine={mine} />
    </div>
  );
}

/** Each tier's colour, as on the LP curve. */
const TIER_TINT: Record<string, string> = { IRON: "#8a8784", BRONZE: "#c98a5c", SILVER: "#e4e7ec", GOLD: "#f2c94c", PLATINUM: "#2fb3de", EMERALD: "#3ed083", DIAMOND: "#86b1ff", MASTER: "#cf8bff", GRANDMASTER: "#ff6b6b", CHALLENGER: "#ffd54a" };
/**
 * The rank the game was worth, big: the emblem, the rank in its tier's colour, and how far it sits from the game's own
 * level. The full sentence stays in the tooltip.
 */
function DeservedBlock({ dr, L }: { dr: GameRank; L: L }) {
  const fr = L.lang === "fr";
  const apex = dr.rank.v >= 2800 || dr.base.v >= 2800;
  const gap = Math.round((dr.rank.v - dr.base.v) / 100);
  const n = Math.abs(gap), divs = `${gap > 0 ? "+" : "−"}${n} division${n > 1 ? "s" : ""}`;
  // Short enough for one line beside the emblem: how far from the game's level, then that level.
  const vs = gap === 0 ? (fr ? "Au niveau de la partie" : "At the game's level")
    : apex ? (gap > 0 ? (fr ? "Au-dessus" : "Above") : (fr ? "En dessous" : "Below")) : divs;
  return (
    <div className={`sb-dr${gap > 0 ? " is-up" : ""}`} title={drHelp(dr, L)} style={{ "--tc": TIER_TINT[dr.rank.tier] ?? "#fff" } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/dd/rank/${dr.rank.tier.toLowerCase()}.webp`} alt="" />
      <div className="min-w-0">
        <p className="sb-cap">{fr ? "Rang mérité sur cette partie" : "Rank deserved on this game"}</p>
        <p className="sb-dr-name">{rankName(dr.rank, L)}</p>
        <p className="sb-dr-vs"><b>{vs}</b> · {fr ? "partie" : "game"} {rankName(dr.base, L)}</p>
      </div>
    </div>
  );
}

/** The ten players of the game on one line from 0 to 100, with the game's average at 60: who played above it, who below. */
function GameScale({ l, me, fr, mine }: { l: Line; me: Rated; fr: boolean; mine: boolean }) {
  const all = [...l.teams[0], ...l.teams[1]].sort((a, b) => a.score - b.score);
  return (
    <div className="sb-scale">
      <p className="sb-scale-cap">{fr ? "Les 10 joueurs de la partie" : "The 10 players of the game"}</p>
      <div className="sb-scale-line">
        <i className="sb-scale-avg" style={{ left: `${SCORE_BASE}%` }} />
        {all.map((p) => {
          const c = championByKey(p.championId);
          const it = p.puuid === me.puuid;
          return (
            <span key={p.puuid} className={`sb-dot ${p.teamId === me.teamId ? "is-ally" : "is-foe"}${it ? " is-me" : ""}`} style={{ left: `${p.score}%` }} title={`${c?.name ?? ""} ${p.score}`}>
              {it && <b>{p.score}</b>}
            </span>
          );
        })}
      </div>
      <p className="sb-scale-axis" aria-hidden>
        <span>0</span>
        <span style={{ left: `${SCORE_BASE}%` }}>{fr ? `${SCORE_BASE} · moyenne` : `${SCORE_BASE} · average`}</span>
        <span>100</span>
      </p>
      <p className="sb-scale-key">
        <span className="is-ally">{mine ? (fr ? "Ton équipe" : "Your team") : (fr ? "Son équipe" : "Their team")}</span>
        <span className="is-foe">{fr ? "Adversaires" : "Opponents"}</span>
      </p>
    </div>
  );
}

/* ---------- Trial: four ways to show the last games as one analytic visual (profile, ?form=lab). ---------- */
const FP_COLORS = ["#86b1ff", "#b495f2", "#7cbf6e", "#f2c94c", "#5c6670"];
const polar = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos(((deg - 90) * Math.PI) / 180), cy + r * Math.sin(((deg - 90) * Math.PI) / 180)];
/** An arc from angle a to b (degrees, 0 at the top, clockwise). */
const arcPath = (cx: number, cy: number, r: number, a: number, b: number) => {
  const [x1, y1] = polar(cx, cy, r, a), [x2, y2] = polar(cx, cy, r, b);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};
/** A wedge between radii r0 and r1, angles a to b. */
const wedgePath = (cx: number, cy: number, r0: number, r1: number, a: number, b: number) => {
  const [x1, y1] = polar(cx, cy, r1, a), [x2, y2] = polar(cx, cy, r1, b), [x3, y3] = polar(cx, cy, r0, b), [x4, y4] = polar(cx, cy, r0, a);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r1} ${r1} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L${x3.toFixed(2)} ${y3.toFixed(2)} A${r0} ${r0} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)}Z`;
};

function FormLab({ lines, L, kp }: { lines: Line[]; L: L; kp: number }) {
  const { t, f, d } = L;
  const fr = L.lang === "fr";
  const games = [...lines].reverse();
  const played = games.filter((l) => !l.remake), wins = played.filter((l) => l.win).length;
  const wr = played.length ? wins / played.length : 0;
  const { all, champs } = summarize(lines);
  const k = kda(all);
  const last5 = played.slice(-5), w5 = last5.filter((l) => l.win).length, wr5 = last5.length ? w5 / last5.length : 0;
  const res = (l: Line) => (l.remake ? "is-r" : l.win ? "is-w" : "is-l");
  const tip = (l: Line) => `${championByKey(l.me.championId)?.name ?? ""} · ${l.remake ? t.remake : l.win ? t.victory : t.defeat} · ${l.me.kills}/${l.me.deaths}/${l.me.assists} · score ${l.me.score}`;
  const wl = `${wins}${t.w} - ${played.length - wins}${t.l}`;
  const row = (c: string, label: string, value: string, sub?: string) => (
    <li style={{ "--c": c } as React.CSSProperties}><span className="fp-dot" /><span className="fp-lbl">{label}</span><b>{value}</b>{sub && <span className="fp-sub">{sub}</span>}</li>
  );

  // 1 · Three dials, one inside the other, each three quarters of a turn: win rate, kill participation, KDA (full at 6).
  const rings = [
    { v: wr, c: "#86b1ff", r: 50 }, { v: kp / 100, c: "#7cbf6e", r: 39 }, { v: Math.min(1, k / 6), c: "#f2c94c", r: 28 },
  ];
  const p1 = (
    <div className="fp">
      <svg viewBox="0 0 120 120" className="fp-viz" aria-hidden>
        {rings.map((g, i) => (
          <g key={i} style={{ "--c": g.c, "--k": i } as React.CSSProperties}>
            <path d={arcPath(60, 60, g.r, -135, 135)} className="fp-ring-track" />
            <path d={arcPath(60, 60, g.r, -135, 135)} pathLength={100} strokeDasharray={`${Math.max(0.5, g.v * 100)} 100`} className="fp-ring" />
          </g>
        ))}
      </svg>
      <ul className="fp-list">
        {row("#86b1ff", fr ? "Victoires" : "Wins", f.pct(wr, 0), wl)}
        {row("#7cbf6e", "KP", f.pct(kp / 100, 0))}
        {row("#f2c94c", "KDA", d(k, 2), `${d(all.k / Math.max(1, all.games))} / ${d(all.d / Math.max(1, all.games))} / ${d(all.a / Math.max(1, all.games))}`)}
      </ul>
    </div>
  );

  // 2 · A rose of the games: one petal per game around the circle (clockwise from the top, oldest first), its length the game score, its colour the result.
  const step = 360 / Math.max(1, games.length);
  const p2 = (
    <div className="fp">
      <div className="fp-viz-wrap">
        <svg viewBox="0 0 120 120" className="fp-viz" aria-hidden>
          <circle cx="60" cy="60" r="58" className="fp-rose-max" />
          <circle cx="60" cy="60" r={24 + 0.5 * 34} className="fp-rose-avg" />
          {games.map((l, i) => (
            <path key={l.id} d={wedgePath(60, 60, 24, 24 + (Math.max(8, l.me.score) / 99) * 34, i * step + 1, (i + 1) * step - 1)} className={`fp-petal ${res(l)} ${i === games.length - 1 ? "is-last" : ""}`} style={{ "--k": i } as React.CSSProperties}><title>{tip(l)}</title></path>
          ))}
        </svg>
        <b className="fp-center is-small">{f.pct(wr, 0)}</b>
      </div>
      <ul className="fp-list">
        {row("#86b1ff", fr ? "Victoires" : "Wins", f.pct(wr, 0), wl)}
        {row("#cfd6dc", "KDA", d(k, 2))}
        {row("#cfd6dc", "KP", f.pct(kp / 100, 0))}
        <li className="fp-note">{fr ? "Un pétale par partie, plus il est long, meilleur était ton score. Le cercle pointillé = 50." : "One petal per game; the longer, the better the score. Dotted circle = 50."}</li>
      </ul>
    </div>
  );

  // 3 · A pie of the champions played: each slice its share of the games, its champion on the edge; the list gives each one's win rate.
  const top = champs.slice(0, 4), rest = champs.slice(4).reduce((x, c) => x + c.games, 0);
  const slices = [...top.map((c, i) => ({ id: championByKey(c.championId)?.id, n: c.games, w: c.wins, c: FP_COLORS[i] })), ...(rest ? [{ id: undefined, n: rest, w: 0, c: FP_COLORS[4] }] : [])];
  const total = slices.reduce((x, s) => x + s.n, 0) || 1;
  let at = 0;
  const p3 = (
    <div className="fp">
      <div className="fp-viz-wrap">
        <svg viewBox="0 0 120 120" className="fp-viz" aria-hidden>
          {slices.map((s, i) => {
            const a = (at / total) * 360, b = ((at + s.n) / total) * 360; at += s.n;
            return <path key={i} d={arcPath(60, 60, 44, a + 1.5, Math.max(a + 2, b - 1.5))} stroke={s.c} className="fp-pie" style={{ "--k": i } as React.CSSProperties} />;
          })}
        </svg>
        {(() => { let a0 = 0; return slices.map((s, i) => {
          const mid = ((a0 + s.n / 2) / total) * 360; a0 += s.n;
          const [x, y] = polar(60, 60, 44, mid);
          return s.id && s.n / total > 0.08 ? <span key={i} className="fp-pie-face" style={{ left: `${(x / 120) * 100}%`, top: `${(y / 120) * 100}%` }}><Icon kind="champion" id={s.id} alt="" size={22} className="rounded-full" /></span> : null;
        }); })()}
        <b className="fp-center">{f.pct(wr, 0)}<span>{wl}</span></b>
      </div>
      <ul className="fp-list">
        {slices.map((s, i) => {
          const name = s.id ? championByKey(top[i].championId)?.name ?? "" : (fr ? "Autres" : "Others");
          return <li key={i} style={{ "--c": s.c } as React.CSSProperties}><span className="fp-dot" /><span className="fp-lbl">{name}</span><b>{s.n}</b>{s.id && <span className="fp-sub">{f.pct(s.w / s.n, 0)}</span>}</li>;
        })}
      </ul>
    </div>
  );

  // 4 · A form dial: where the last five games put you between "in trouble" and "on fire", with the twenty-game level as a faint mark.
  const ang = (v: number) => -90 + v * 180;
  const [nx, ny] = polar(60, 66, 40, ang(wr5));
  const trend = wr5 - wr >= 0.15 ? (fr ? "En forme" : "On form") : wr - wr5 >= 0.15 ? (fr ? "En baisse" : "Cooling off") : (fr ? "Stable" : "Steady");
  const p4 = (
    <div className="fp">
      <div className="fp-viz-wrap">
        <svg viewBox="0 0 120 76" className="fp-viz is-half" aria-hidden>
          <defs><linearGradient id="fp-form" x1="0" x2="1"><stop offset="0" stopColor="#e8877c" /><stop offset="0.5" stopColor="#8a929a" /><stop offset="1" stopColor="#86b1ff" /></linearGradient></defs>
          <path d={arcPath(60, 66, 50, -90, 90)} className="fp-form-arc" />
          {Array.from({ length: 11 }, (_, i) => { const [x1, y1] = polar(60, 66, 41, -90 + i * 18), [x2, y2] = polar(60, 66, i % 5 === 0 ? 34 : 37, -90 + i * 18); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="fp-form-tick" />; })}
          {(() => { const [x1, y1] = polar(60, 66, 44, ang(wr)), [x2, y2] = polar(60, 66, 56, ang(wr)); return <line x1={x1} y1={y1} x2={x2} y2={y2} className="fp-form-ghost" />; })()}
          <line x1="60" y1="66" x2={nx} y2={ny} className="fp-form-needle" />
          <circle cx="60" cy="66" r="4.5" className="fp-form-hub" />
        </svg>
        <b className="fp-trend">{trend}</b>
      </div>
      <ul className="fp-list">
        {row("#86b1ff", fr ? "5 dernières" : "Last 5", f.pct(wr5, 0), `${w5}${t.w} - ${last5.length - w5}${t.l}`)}
        {row("#8a929a", fr ? "20 dernières" : "Last 20", f.pct(wr, 0), wl)}
        {row("#cfd6dc", "KDA", d(k, 2), `KP ${f.pct(kp / 100, 0)}`)}
      </ul>
    </div>
  );

  const all4: [string, React.ReactNode][] = [
    ["1 · Trois cadrans", p1], ["2 · Rose des parties", p2], ["3 · Camembert des champions", p3], ["4 · Cadran de forme", p4],
  ];
  return (
    <div className="fp-lab">
      {all4.map(([name, node]) => <div key={name}><p className="fp-name">{name}</p>{node}</div>)}
    </div>
  );
}

/** The player's place among everyone we track on their main (their most played ranked champion), as a badge under the name: "#100 Nidalee of 1,400". */
/** How many players a champion's ladder needs before the banner shows the player's rank on it. */
const CHAMP_FIELD_MIN = 30;
async function ChampBadge({ ranks, L }: { ranks: Promise<Map<number, { rank: number; total: number; games: number }>>; L: L }) {
  const rk = await ranks.catch(() => null);
  if (!rk?.size) return null;
  const [id, r] = [...rk].sort(([, a], [, b]) => b.games - a.games)[0];
  const ch = championByKey(id);
  if (!ch) return null;
  const fr = L.lang === "fr";
  // A rank among a handful of players says "nobody is here" more than "you are good": below 30, the badge names the
  // main champion and its games instead, until the field is big enough for "#3 of 412" to mean something.
  if (r.total < CHAMP_FIELD_MIN) return (
    <Link href={`/build/${ch.id}`} title={fr ? "Ton champion le plus joué en classé solo" : "Your most played champion in ranked solo"} className="champ-badge">
      <span className="cb-face"><Icon kind="champion" id={ch.id} alt="" size={24} /></span>
      <span className="cb-rank">{ch.name}</span>
      <span className="cb-on">{fr ? `${L.f.n(r.games)} parties` : `${L.f.n(r.games)} games`}</span>
    </Link>
  );
  return (
    <Link href={`/build/${ch.id}`} title={L.t.champRankHelp(r.total)} className="champ-badge">
      <span className="cb-face"><Icon kind="champion" id={ch.id} alt="" size={24} /></span>
      <span className="cb-rank">#{L.f.n(r.rank)}</span>
      <span className="cb-on">{ch.name} {fr ? "sur" : "of"} {L.f.n(r.total)}</span>
    </Link>
  );
}

/** The rank a player played like in one game, with the game's level it starts from. `lobby`: that level is the other players' average rank (else the player's own rank). */
type GameRank = { rank: Deserved; base: Deserved; lobby: boolean };
/**
 * Each game's level (the other nine players' average rank when we looked it up, else the player's own solo rank), and
 * from it the rank the game was worth. `lines`: the recent games, whose other scores say whether a strong game is part
 * of a run. Null for a remake, and for an unranked player's games whose lobby is not known.
 */
function gameRanks(puuid: string, solo: Rank | null | undefined, lines: Line[]) {
  const lobby = readLobby(puuid), own = solo ? ladder(solo.tier, solo.rank, solo.leaguePoints) : null;
  const played = lines.filter((x) => !x.remake);
  return (l: Line): GameRank | null => {
    const base = lobby[l.id] ?? own;
    if (l.remake || base == null) return null;
    return { rank: deserved(l, base, played.filter((x) => x.id !== l.id).map((x) => scoreGap(x.me))), base: rankOf(base), lobby: lobby[l.id] != null };
  };
}
/** Another player's deserved rank on the same game, from the same game level (without their own run of games). */
function drOther(l: Line, p: Rated, g: GameRank | null | undefined): GameRank | null {
  if (!g) return null;
  const kills = l.teams.find((t) => t.some((q) => q.puuid === p.puuid))?.reduce((n, q) => n + q.kills, 0) ?? 0;
  return { ...g, rank: deserved({ me: p, minutes: l.minutes, kp: (p.kills + p.assists) / Math.max(1, kills) }, g.base.v) };
}
const rankName = (r: Deserved, L: L) => `${L.t.tier(r.tier)[0]}${L.t.tier(r.tier).slice(1).toLowerCase()}${r.division ? ` ${r.division}` : ""}`;
/** The same, short enough for the score pill: long tier names are cut ("Plat. II", "Émer. IV"). */
const rankShort = (r: Deserved, L: L) => {
  const cut: Record<string, string> = { PLATINUM: "Plat.", EMERALD: L.lang === "fr" ? "Émer." : "Emer.", DIAMOND: "Diam.", MASTER: "Master", GRANDMASTER: "GM", CHALLENGER: "Chall." };
  return cut[r.tier] ? `${cut[r.tier]}${r.division ? ` ${r.division}` : ""}` : rankName(r, L);
};
const TIER_ORDER = ["CHALLENGER", "GRANDMASTER", "MASTER", "DIAMOND", "EMERALD", "PLATINUM", "GOLD", "SILVER", "BRONZE", "IRON"];

/** The level the player really played at, in the profile header: the average of the deserved rank of the recent games, and how they spread on hover. */
async function Level({ cluster, puuid, solo, L }: { cluster: string; puuid: string; solo?: Rank | null; L: L }) {
  let lines: Line[] = [];
  try { ({ lines } = await loadLines(cluster, puuid)); } catch { /* no games: nothing to show */ }
  const of = gameRanks(puuid, solo, lines);
  const games = lines.flatMap((l) => of(l)?.rank ?? []);
  const lvl = deservedOver(games.map((g) => g.v));
  if (!lvl) return null;
  const fr = L.lang === "fr", colour = TIER_MARK[lvl.tier.toLowerCase()];
  const spread = TIER_ORDER.map((tier) => ({ tier, n: games.filter((g) => g.tier === tier).length })).filter((x) => x.n);
  return (
    <span tabIndex={0} aria-describedby="lvl-tip" className="champ-badge lvl">
      <span className="lvl-crest"><TierMark tier={lvl.tier} size={15} /></span>
      <b style={{ color: colour }}>{rankName(lvl, L)}</b>
      <span className="cb-on">{fr ? "niveau de jeu" : "level of play"}</span>
      <span id="lvl-tip" role="tooltip" className="lvl-tip">
        <b>{fr ? `A joué comme un ${rankName(lvl, L)}` : `Played like a ${rankName(lvl, L)}`}</b>
        <span className="block">{fr
          ? `Le rang mérité moyen sur les ${games.length} dernières parties : le niveau de chaque partie, relevé ou baissé selon le score de partie.`
          : `The average deserved rank over the last ${games.length} games: each game's level, raised or lowered by the game score.`}</span>
        <span className="lvl-spread">
          {spread.map((x) => (
            <span key={x.tier} style={{ color: TIER_MARK[x.tier.toLowerCase()] }}><TierMark tier={x.tier} size={14} />{x.n}</span>
          ))}
        </span>
      </span>
    </span>
  );
}

/** The deserved rank in a sentence, for the hover and the score's breakdown. */
const drHelp = (dr: GameRank, L: L) => L.lang === "fr"
  ? `Rang mérité sur cette partie : ${rankName(dr.rank, L)}. Niveau de la partie : ${rankName(dr.base, L)} (${dr.lobby ? "rang moyen des neuf autres joueurs" : "ton rang actuel, faute du rang des autres joueurs"}), relevé ou baissé selon le score.`
  : `Rank deserved on this game: ${rankName(dr.rank, L)}. Game level: ${rankName(dr.base, L)} (${dr.lobby ? "average rank of the nine other players" : "your current rank, the other players' ranks being unknown"}), raised or lowered by the score.`;

function Row({ l, now, region, puuid, L, snaps, bs, dr, hint }: { /** The first game of the list: its score shows the rank once when the page opens. */ hint?: boolean; l: Line; now: number; region: string; puuid: string; L: L; snaps?: Snap[]; bs?: BuildScore | null; /** The rank deserved on this game. */ dr?: GameRank | null }) {
  const { t, f, d } = L;
  const { me } = l;
  const ch = championByKey(me.championId), foe = l.foe && championByKey(l.foe.championId);
  // Bot lane is a duo: next to each champion, its lane partner (support with the ADC, ADC with the support).
  // Who plays with whom: support with ADC, and the jungler with the solo lanes (the jungler itself is shown with mid).
  const DUO: Record<string, string> = { UTILITY: "BOTTOM", BOTTOM: "UTILITY", TOP: "JUNGLE", MIDDLE: "JUNGLE", JUNGLE: "MIDDLE" };
  const duoPos = DUO[me.teamPosition ?? ""];
  const side = (mine: boolean) => l.teams.flat().find((p) => (p.teamId === me.teamId) === mine && p.teamPosition === duoPos);
  const mate = duoPos ? side(true) : undefined, foeMate = duoPos ? side(false) : undefined;
  const portrait = (p: MatchPlayer | undefined, size: number, alt: (n: string) => string, cls = "") => {
    const c = p && championByKey(p.championId);
    // Riot's square icons carry a dark frame: the image is zoomed inside a rounded box so only the face shows.
    return c ? <span className={`pt ${cls}`} style={{ width: size, height: size }}><Icon link kind="champion" id={c.id} alt={alt(c.name)} size={size} /></span> : null;
  };
  const roleIcon = (pos: string | undefined, cls: string, px: number) => pos && ROLE_SHORT[pos] ? (
    <span title={ROLE_SHORT[pos]} className={`absolute z-10 grid place-items-center rounded bg-[#141722] ring-1 ring-white/15 ${cls}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/dd/position/${pos}.svg`} alt={ROLE_SHORT[pos]} width={px} height={px} style={{ width: px, height: px, filter: "none" }} />
    </span>
  ) : null;
  const ratio = kda({ k: me.kills, d: me.deaths, a: me.assists });
  const diff = l.remake ? null : laneDiff(l);
  // How the four teammates played: their average game score against 60 (an average game).
  const mates = l.teams.flat().filter((p) => p.teamId === me.teamId && p.puuid !== me.puuid);
  const crew = l.remake || mates.length < 4 ? null : (() => {
    // Like DPM: the teammates' scores as shown, the team's kill lead included. The score follows DPM's again
    // (December 2026: 60 for an average game, 22 points per deviation), so the bands are back on its scale.
    const avg = mates.reduce((x, p) => x + p.score, 0) / mates.length;
    const lvl = avg >= 72 ? 2 : avg >= 65 ? 1 : avg >= 55 ? 0 : avg >= 50 ? -1 : -2;
    return { lvl, avg: Math.round(avg) };
  })();
  const tone = l.remake ? "row-card row-remake" : l.win ? "row-card row-win" : "row-card row-loss";
  const mm = `${Math.floor(l.minutes)}:${String(Math.floor((l.minutes % 1) * 60)).padStart(2, "0")}`;
  return (
    <li data-match={l.id} className="row-in">
    <details className="group">
    <summary className={`lift block cursor-pointer list-none py-2 pl-5 pr-4 group-open:rounded-b-none [&::-webkit-details-marker]:hidden ${tone}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 lg:flex-nowrap lg:justify-between">
      <div className="w-[6.5rem] shrink-0 whitespace-nowrap leading-tight">
        <p className="q-name text-[11.5px] font-semibold text-ink">{QUEUES[l.queue] ?? t.other}</p>
        {/* Solo queue only: the LP this game moved, big (estimated from the result when no rank snapshot frames the game). */}
        {snaps && l.queue === 420 && !l.remake && (() => {
          const g = gameDelta(snaps, l).d;
          return (
            <p className="lp-big">
              <svg aria-hidden viewBox="0 0 10 8" width="9" height="7" className={g > 0 ? "ink-win" : "ink-loss rotate-180"}><path d="M5 0 10 8H0z" fill="currentColor" /></svg>
              <CountUp to={Math.abs(g)} /> {t.lp}
            </p>
          );
        })()}
        {l.remake && <p className="mt-0.5 text-[12px] font-bold text-mute">{t.remake}</p>}
        {/* When and how long, small, under the LP. */}
        <p className="mt-0.5 text-[10.5px] tabular-nums text-mute">{ago(l.end, now, L.lang)} · {mm}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {/* Our champion in front; the lane partner smaller, tucked behind on its right. */}
        <span className="relative z-10">
          {portrait(me, 42, (n) => n, "duo-front")}
          {/* The role played, as its icon (the level said little). */}
          {roleIcon(me.teamPosition, "-bottom-1 -left-1 size-4", 11)}
        </span>
        {mate && <span className="duo-back relative -ml-2 mr-1 self-end max-xl:hidden">{portrait(mate, 26, (n) => n)}{roleIcon(mate.teamPosition, "-bottom-1 -right-1 size-[13px]", 9)}</span>}
        <Loadout p={me} size={18} L={L} />
      </div>
      <div className="w-[7rem] shrink-0 text-center leading-tight tabular-nums">
        <p className="text-[14px] font-bold">{me.kills}<span className="font-normal text-mute/60"> / </span><span className="text-enemy">{me.deaths}</span><span className="font-normal text-mute/60"> / </span>{me.assists}</p>
        <p className={`text-[11px] font-semibold ${me.deaths ? "text-mute" : "text-ink"}`}>{me.deaths ? `${d(ratio)} KDA` : t.perfect}</p>
        {/* How good the teammates were, from their game scores: first, then what made the difference beside it. */}
        {crew && <span className={`crew is-${["vlow", "low", "mid", "high", "vhigh"][crew.lvl + 2]}`} title={t.crewHelp(crew.avg)}>{t.crew[crew.lvl + 2]}</span>}
      </div>
      <div className="w-[5rem] shrink-0 whitespace-nowrap pl-1 text-[11px] leading-[1.4] tabular-nums text-mute max-xl:hidden">
        {/* Farm for every role; a support's job is vision instead: their vision score (per minute on hover). CS stay in the detail. */}
        {me.teamPosition === "UTILITY"
          ? <p className="font-bold text-ink" title={`${d(me.visionScore / Math.max(1, l.minutes))} / min`}>{me.visionScore} vision</p>
          : <p className="font-bold text-ink">{d(l.cs / Math.max(1, l.minutes))} CS/m</p>}
        <p>{f.pct(l.kp, 0)} {t.kp}</p>
        {/* The lane that decided the game: the role where the two same-role players' scores are furthest apart. */}
        {diff && (
          <span className={`role-diff ${diff.up ? "is-up" : "is-down"}`} title={`${championByKey(diff.a.championId)?.name ?? ""} ${diff.a.score} · ${championByKey(diff.b.championId)?.name ?? ""} ${diff.b.score} (${L.lang === "fr" ? "score de partie" : "game score"})`}>{ROLE_SHORT[diff.role]} diff</span>
        )}
      </div>
      <span className="flex shrink-0 items-center gap-2">
        <Items me={me} size={22} lang={L.lang} />
        {bs ? (
          <BuildCell pct={bs.pct} perfect={bs.perfect} href={`/player/${region}/${riotIdSlug(me.riotIdGameName ?? "", me.riotIdTagline ?? "")}/match/${l.id}#build`} more={L.lang === "fr" ? "Voir l'analyse complète du build" : "See the full build review"}
            mine={bs.mine.map((m) => ({ ...m, name: itemText(m.id, L.lang)?.name ?? "" }))}
            best={bs.best.map((id) => ({ id, name: itemText(id, L.lang)?.name ?? "", have: bs.mine.some((m) => m.id === id || (itemInfo(m.id)?.from ?? []).includes(id)) }))}
            labels={{ perfect: t.bPerfect, perfectTip: t.bPerfectTip, score: t.bScore, scoreTip: t.bScoreTip, why: t.bWhy, yours: t.bYours, ours: t.bOurs, close: t.bClose, verdict: t.bVerdict, note: t.bNote, cap: t.build, perfectShort: t.perfectShort }} />
        ) : <span className="w-[54px]" aria-hidden />}
      </span>
      <div className="relative shrink-0 max-sm:hidden">
        {foe && (<span className="flex items-center">
          {/* Same as our side: the lane opponent in front, their partner smaller behind on the right. */}
          <span className="relative z-10">{portrait(l.foe, 38, t.against, "duo-front")}{roleIcon(l.foe?.teamPosition, "-bottom-1 -left-1 size-4", 11)}</span>
          {foeMate && <span className="duo-back relative -ml-2 self-end max-xl:hidden">{portrait(foeMate, 26, t.against)}{roleIcon(foeMate.teamPosition, "-bottom-1 -right-1 size-[13px]", 9)}</span>}
        </span>)}
      </div>
      <div className="flex shrink-0 items-center gap-2.5 max-sm:ml-auto">
        {!l.remake ? (
          // Opens the score's breakdown over the page; a button inside the summary does not fold the row open.
          <button type="button" popoverTarget={`score-${l.id}`} className="sr-open" aria-label={L.lang === "fr" ? "Voir le détail du score" : "See how the score is made"}>
            <ScoreGauge p={me} L={L} dr={dr} hint={hint} />
          </button>
        ) : <span className="w-16" />}
        {/* The arrow that opens the game's details (where the full analysis is offered). */}
        <span className="row-open grid size-8 place-items-center rounded-full">
          <svg aria-hidden viewBox="0 0 12 12" className="size-3.5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m3 4.5 3 3 3-3" /></svg>
        </span>
      </div>
      </div>
    </summary>
    <Detail l={l} region={region} puuid={puuid} L={L} dr={dr} />
    </details>
    {/* Outside the details: a closed details would hide it, and a click in it would fold the row. */}
    {!l.remake && <ScoreCard l={l} me={me} L={L} id={`score-${l.id}`} dr={dr} />}
    </li>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="text-center"><p className="cap text-[10px] font-bold text-mute">{label}</p>{children}</div>;
}

/**
 * The tilt check beside a losing streak still going on: over the year of solo games, the win rate of the games played
 * right after `n` losses in a row in the same session (two hours without a game end one), against the player's average.
 * `pause`: noticeably below the average. Null when fewer than 15 such games exist (too few to say anything).
 */
async function tiltOf(cluster: string, puuid: string, n: number) {
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { return null; }
  const games = data.games.filter((g) => !g.remake).sort((a, b) => a.end - b.end);
  let run = 0, after = 0, won = 0;
  games.forEach((g, i) => {
    if (i > 0 && g.end - (g.dur ?? 0) * 1000 - games[i - 1].end > 2 * 3_600_000) run = 0;
    if (run >= n) { after++; if (g.win) won++; }
    run = g.win ? 0 : run + 1;
  });
  if (after < 15) return null;
  const wr = won / after, avg = games.filter((g) => g.win).length / Math.max(1, games.length);
  return { n, games: after, wr, avg, pause: wr < avg - 0.03 };
}

async function History({ cluster, puuid, queue, region, L, snaps, solo, part, form }: { cluster: string; puuid: string; queue?: number; region: string; L: L; snaps?: Snap[]; solo?: Rank | null; part: "summary" | "list" | "top"; /** Design trial: "lab" shows the proposals for this block under it. */ form?: string }) {
  const { t, f, d } = L;
  let lines, failed;
  try { ({ lines, failed } = await loadLines(cluster, puuid, queue)); } catch { return part !== "list" ? null : <Busy what={t.busy(t.history)} />; }
  if (!lines.length) return part !== "list" ? null : failed ? <Busy what={t.busy(t.history)} /> : <p className={`${PANEL} p-4 text-sm text-mute`}>{t.noGames}</p>;
  const now = Date.now(), drOf = gameRanks(puuid, solo, lines);
  const scores = new Map(await Promise.all(lines.map(async (l) => [l.id, await fullBuildScore(l, cluster, L.lang).catch(() => null)] as const)));
  const rated = [...scores.values()].filter((s) => s !== null);
  const perfects = rated.filter((s) => s.perfect).length;
  const played = lines.filter((l) => !l.remake);
  const { all, champs } = summarize(lines);
  // Current streak: the same result in a row from the most recent game (remakes skipped).
  const real = lines.filter((l) => !l.remake), streak = { win: real[0]?.win ?? false, n: 0 };
  for (const l of real) { if (l.win !== streak.win) break; streak.n++; }
  const wr = pct(all.wins, all.games), n = Math.max(1, all.games);
  // A losing streak in a session still going on (last game under two hours ago): what usually comes next.
  const tilt = part === "top" && !streak.win && streak.n >= 2 && now - real[0].end < 2 * 3_600_000 ? await tiltOf(cluster, puuid, Math.min(3, streak.n)) : null;
  const kp = Math.round((100 * played.reduce((x, l) => x + l.kp, 0)) / Math.max(1, played.length));
  // The player's game score over these games (remakes left out), in place of the kill participation on the top panel.
  const avgScore = Math.round(played.reduce((x, l) => x + l.me.score, 0) / Math.max(1, played.length));
  // MVP (best score of the winners) and ACE (best of the losers): how many times, and on which games.
  const star = (l: Line) => (!l.remake && (l.me.tag === "MVP" || l.me.tag === "ACE") ? l.me.tag : null);
  const mvps = lines.filter((l) => star(l) === "MVP").length, aces = lines.filter((l) => star(l) === "ACE").length;
  const days = new Map<string, Line[]>();
  for (const l of lines) {
    const day = new Date(l.end).toLocaleDateString(localeOf(L.lang), { month: "short", day: "2-digit", timeZone: "UTC" });
    days.set(day, [...(days.get(day) ?? []), l]);
  }
  // The summary of these games sits in the left column (two by two); the list of games fills the right one.
  // Compact, for the top panel next to the LP curve: four numbers on a row, then the games one by one.
  if (part === "top") {
    const stat = (label: string, value: React.ReactNode, sub: React.ReactNode, tone = "") => (
      <div className="min-w-0">
        <p className="cap truncate text-[10px] font-bold tracking-wider text-mute">{label}</p>
        <p className={`mt-1 truncate text-[24px] font-extrabold leading-none tracking-tight tabular-nums ${tone}`}>{value}</p>
        <p className="mt-1 truncate text-[11.5px] tabular-nums text-mute">{sub}</p>
      </div>
    );
    return (
      <div className="top-col">
        <div className="top-title flex items-center justify-between gap-3">
          <h2 className={HEAD}>{t.lastGames(lines.length)}</h2>
          {streak.n >= 2 && (
            <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${streak.win ? "ink-win" : "ink-loss"}`}>
              {/* A win streak burns: a small flame beside the count. */}
              {streak.win && (
                <svg aria-hidden viewBox="0 0 16 20" className="streak-flame">
                  <defs>
                    <linearGradient id="flame-out" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff5a1f" /><stop offset="0.6" stopColor="#ff9a2e" /><stop offset="1" stopColor="#ffd166" /></linearGradient>
                    <linearGradient id="flame-in" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffc93c" /><stop offset="1" stopColor="#fff3c4" /></linearGradient>
                  </defs>
                  <path fill="url(#flame-out)" d="M8.6 0.6c0.5 3.2-1.2 4.9-2.9 6.8C4 9.300 2 11.1 2 13.800 2 17.200 4.700 19.500 8 19.500s6-2.300 6-5.700c0-2.100-0.900-3.800-2-5.200-0.300 1.200-0.900 2-1.800 2.500C10.900 7.300 10.600 3.200 8.600 0.600z" />
                  <path fill="url(#flame-in)" d="M8 19c-1.900 0-3.300-1.300-3.300-3.100 0-1.700 1.200-2.700 2.200-3.900 0.600-0.700 1-1.500 1.100-2.500 1.500 1.300 3.300 3.300 3.300 6 0 2-1.400 3.500-3.300 3.500z" />
                </svg>
              )}
              {t.streak(streak.n, streak.win)}
            </span>
          )}
        </div>
        <div className="my-auto grid grid-cols-3 gap-6 py-2">
          {stat(t.winRate, f.pct(wr / 100, 0), <><span className="ink-win">{all.wins}{t.w}</span> - <span className="ink-loss">{all.games - all.wins}{t.l}</span></>, wrTone(wr))}
          {stat("KDA", d(kda(all), 2), <>{d(all.k / n)} / <span className="text-enemy">{d(all.d / n)}</span> / {d(all.a / n)}</>, kdaTone(kda(all)))}
          {stat(t.avgScore, mvps + aces > 0 ? (
            <span className="flex items-center gap-3">
              <span>{avgScore}</span>
              {/* Small, beside the score that makes them: the same dots as under the games. */}
              <span className="mvp-ace"><span className="is-mvp">{mvps} MVP</span><span className="is-ace">{aces} ACE</span></span>
            </span>
          ) : String(avgScore), <span className={lines.filter((l) => l.me.teamPosition === "UTILITY").length * 2 > lines.length ? "" : "font-bold text-ink"}>{d(all.cs / Math.max(1, all.minutes))} CS/m</span>, scoreTone(avgScore))}
        </div>
        {/* The games, oldest to newest: small pills tinted by the result, the champion played glowing behind. */}
        <div>
          <div className="pill-strip" role="img" aria-label={t.wrLabel(f.pct(wr / 100, 0))}>
            {[...lines].reverse().map((l) => {
              const c = championByKey(l.me.championId);
              return <span key={l.id} className={`pill ${l.remake ? "is-r" : l.win ? "is-w" : "is-l"}`} style={c ? ({ "--img": `url(/dd/champion/${c.id}.webp)` } as React.CSSProperties) : undefined}
                title={`${c?.name ?? ""} · ${l.remake ? t.remake : l.win ? t.victory : t.defeat} · ${l.me.kills}/${l.me.deaths}/${l.me.assists}${star(l) ? ` · ${star(l)}` : ""}`} />;
            })}
          </div>
          {/* Under each game where the player was MVP (gold) or ACE (lilac), a small dot: the row has the pills' own widths. */}
          <div className="pill-dots" aria-hidden>
            {[...lines].reverse().map((l) => <i key={l.id} className={star(l) === "MVP" ? "is-mvp" : star(l) === "ACE" ? "is-ace" : ""} />)}
          </div>
          {/* During a losing streak still going on, the line under the tiles says what usually comes next, in place of the captions. */}
          <p className={`top-foot flex gap-2 text-[10px] text-mute ${tilt ? "justify-center" : "justify-between"}`} style={{ marginTop: 0 }}>
            {tilt ? <span className={`tilt-note ${tilt.pause ? "is-pause" : ""}`} title={t.tiltHelp(f.n(tilt.games), tilt.n, f.pct(tilt.wr, 0), f.pct(tilt.avg, 0))}>{t.tilt(tilt.n, f.pct(tilt.wr, 0), tilt.pause)}</span>
              : <><span>{t.older}</span><span>{t.newer}</span></>}
          </p>
        </div>
        {form === "lab" && <FormLab lines={lines} L={L} kp={kp} />}
      </div>
    );
  }
  if (part === "summary") return (
      <section className={`${PANEL} p-4`}>
        <h2 className={HEAD}>{t.lastGames(lines.length)}</h2>
        <div className="mt-3 grid grid-cols-2 items-center gap-x-3 gap-y-5">
          <div className="justify-self-center text-center">
            <p className={`text-[34px] font-extrabold leading-none tabular-nums ${wrTone(wr)}`}>{f.pct(wr / 100, 0)}</p>
            <p className="cap mt-1 text-[9px] font-bold text-mute">{t.winRate}</p>
            <p className="mt-0.5 text-xs font-bold tabular-nums"><span className="text-ally">{all.wins}{t.w}</span> <span className="text-mute">-</span> <span className="text-enemy">{all.games - all.wins}{t.l}</span></p>
          </div>
          <ul className="space-y-1.5 justify-self-center">
            {champs.slice(0, 3).map((c) => {
              const ch = championByKey(c.championId), w = pct(c.wins, c.games);
              return ch && (
                <li key={c.championId} className="flex items-center gap-2.5 text-xs tabular-nums">
                  <Icon link kind="champion" id={ch.id} alt={ch.name} size={28} className="rounded" />
                  <span>
                    <span className="block"><span className={`font-bold ${wrTone(w)}`}>{f.pct(w / 100, 0)}</span> <span className="text-mute">{c.wins}{t.w} - {c.games - c.wins}{t.l}</span></span>
                    <span className={`block font-bold ${kdaTone(kda(c))}`}>{d(kda(c))} <span className="font-normal text-mute">KDA</span></span>
                  </span>
                </li>
              );
            })}
          </ul>
          {/* The games one by one, oldest to newest: the shape of the session shows at a glance (streaks, tilt). */}
          <div className="col-span-2 -mt-1">
            <div className="wl-strip" role="img" aria-label={t.wrLabel(f.pct(wr / 100, 0))}>
              {[...lines].reverse().map((l) => <span key={l.id} className={l.remake ? "wl-r" : l.win ? "wl-w" : "wl-l"} title={`${l.remake ? t.remake : l.win ? t.victory : t.defeat} · ${l.me.kills}/${l.me.deaths}/${l.me.assists}`} />)}
            </div>
            <p className="mt-1.5 flex justify-between text-[10px] text-mute"><span>{t.older}</span>{streak.n >= 2 && <span className={`font-bold ${streak.win ? "text-ally" : "text-enemy"}`}>{t.streak(streak.n, streak.win)}</span>}<span>{t.newer}</span></p>
          </div>
          <Stat label="KDA">
            <p className={`text-3xl font-extrabold leading-tight tabular-nums ${kdaTone(kda(all))}`}>{d(kda(all), 2)}</p>
            <p className="text-xs tabular-nums text-mute">{d(all.k / n)} / <span className="text-enemy">{d(all.d / n)}</span> / {d(all.a / n)}</p>
          </Stat>
          <Stat label={t.killPart}>
            <p className="text-3xl font-extrabold leading-tight tabular-nums">{f.pct(kp / 100, 0)}</p>
            <p className="text-xs tabular-nums text-mute">{d(all.cs / Math.max(1, all.minutes))} CS/m</p>
          </Stat>
        </div>
        {rated.length > 0 && (
          <div title={t.buildHelp} className={`build-sum mt-4 ${perfects ? "has-perfect" : ""}`}>
            <span className="build-sum-star" aria-hidden>★</span>
            <span className="mr-auto">
              <span className="cap block text-[10px] font-bold text-mute">{t.perfectBuilds}</span>
              <span className="text-lg font-extrabold tabular-nums leading-tight">{perfects}<span className="text-sm font-bold text-mute"> / {rated.length}</span></span>
            </span>
            <span className="text-right text-xs tabular-nums text-mute"><span className="block text-base font-extrabold text-ink">{f.pct(rated.reduce((x, s) => x + s.pct, 0) / rated.length / 100, 0)}</span>{t.avgBuild}</span>
          </div>
        )}
      </section>
  );
  const last = lines.find((l) => !l.remake);
  return (
    <>
      {last && <LastVerdict l={last} L={L} />}
      {[...days].map(([day, ls]) => {
        const real = ls.filter((l) => !l.remake), wins = real.filter((l) => l.win).length, losses = real.length - wins;
        const avg = real.length ? real.reduce((x, l) => x + l.me.score, 0) / real.length : 0;
        const ranked = snaps ? ls.filter((l) => l.queue === 420 && !l.remake) : [];
        const dayLp = ranked.reduce((x, l) => x + gameDelta(snaps!, l).d, 0);
        return (
          <section key={day}>
            <h2 className="mb-2 flex items-center gap-4 whitespace-nowrap px-1 max-sm:gap-3">
              <span className="text-[17px] font-extrabold">{day}</span>
              {/* What the day's solo games moved in total: +22, -20, +21 reads as +23 LP. */}
              {ranked.length > 0 && (
                <span className="day-lp" title={t.dayLpHelp}>
                  <svg aria-hidden viewBox="0 0 10 8" width="10" height="8" className={dayLp >= 0 ? "ink-up" : "ink-loss rotate-180"}><path d="M5 0 10 8H0z" fill="currentColor" /></svg>
                  <span>{dayLp >= 0 ? "+" : "−"}<CountUp to={Math.abs(dayLp)} /> {t.lp}</span>
                </span>
              )}
              <span className="mr-auto" />
              {real.length > 0 && <span className="text-[12px] font-medium text-mute"><span className="max-sm:hidden">{t.avgScore}</span><span className="sm:hidden">{t.avgShort}</span> <b className="ml-1 text-[13px] font-extrabold tabular-nums text-ink">{d(avg)}</b></span>}
              {/* The day's record: one small tile per game in the order played (the same tiles as the last 20 games), then the count. */}
              {real.length > 0 && (
                <span className="day-rec" title={[wins && t.wins(wins), losses && t.losses(losses)].filter(Boolean).join(" · ")}>
                  <span aria-hidden className="day-tiles">{[...real].reverse().map((l) => <i key={l.id} className={l.win ? "is-w" : "is-l"} />)}</span>
                  <span className="ink-win"><b>{wins}</b>{t.w}</span>
                  <span className="ink-loss"><b>{losses}</b>{t.l}</span>
                </span>
              )}
            </h2>
            <ul className="space-y-1.5">{ls.map((l) => <Row key={l.id} hint={l.id === lines.find((x) => !x.remake)?.id} l={l} now={now} region={region} puuid={puuid} L={L} snaps={snaps} bs={scores.get(l.id)} dr={drOf(l)} />)}</ul>
          </section>
        );
      })}
      <NewGames puuid={puuid} ids={lines.map((l) => l.id)} />
      {failed > 0 && <p className="text-sm text-mute">{t.failed(failed)}</p>}
    </>
  );
}

/**
 * The Champions tab: every champion of the ranked solo games of the last twelve months (what loadSolo keeps),
 * enriched with what only the 20 most recent full games know (score, CS, KP, build) and our own ladder.
 */
/**
 * The account analysis: the last 50 ranked solo games (the 20 newest are already cached by the profile), read
 * against the players of each rank. Ten games at a time, as the development key allows; a game Riot refuses is left out.
 * Remakes and games under 15 minutes are left out too: their per-minute numbers say nothing.
 */
async function AnalysisTab({ cluster, puuid, tier, lang }: { cluster: string; puuid: string; tier: string | null; lang: Lang }) {
  // A refused list (key expired, rate limit) is not "no game": the analysis says Riot is not answering.
  const ids = await getMatchIds(cluster, puuid, 420, 50).catch(() => null);
  const games: AnalysisGame[] = [];
  const bans: BanGame[] = [];
  let missing = 0;
  for (let i = 0; ids && i < ids.length; i += 10) {
    for (const r of await Promise.allSettled(ids.slice(i, i + 10).map((id) => getMatch(cluster, id)))) {
      if (r.status === "rejected") { missing++; continue; }
      const l = r.value ? lineOf(r.value, puuid) : null;
      if (!l || l.remake || l.minutes < 15 || !l.me.teamPosition) continue;
      const p = l.me;
      games.push({
        id: l.id, end: l.end, win: l.win, role: p.teamPosition, minutes: l.minutes, k: p.kills, d: p.deaths, a: p.assists, score: p.score,
        dmg: p.totalDamageDealtToChampions, gold: p.goldEarned, cs: l.cs, vision: p.visionScore, kp: l.kp,
        wards: p.wardsPlaced ?? 0, control: p.visionWardsBoughtInGame ?? 0, towers: p.damageDealtToTurrets ?? 0,
        heal: (p.totalHealsOnTeammates ?? 0) + (p.totalDamageShieldedOnTeammates ?? 0), cc: p.timeCCingOthers ?? 0,
      });
      bans.push({ end: l.end, win: l.win, champ: p.championId, role: p.teamPosition, foes: laneFoes(p.teamPosition, l.teams[1]) });
    }
  }
  games.sort((a, b) => b.end - a.end);
  return (
    <div className="space-y-3">
      <AccountAnalysis games={games} missing={missing} down={!ids} tier={tier} lang={lang} />
      <BanAdvice games={bans} tier={tier} lang={lang} />
      <ChampionsToTry cluster={cluster} puuid={puuid} tier={tier} lang={lang} />
    </div>
  );
}

const FAMILY: Record<string, [string, string]> = {
  Fighter: ["fighter", "combattant"], Tank: ["tank", "tank"], Mage: ["mage", "mage"], Assassin: ["assassin", "assassin"], Marksman: ["marksman", "tireur"], Support: ["support", "support"],
};
const RANK_NAME: Record<string, [string, string]> = {
  IRON: ["Iron", "Fer"], BRONZE: ["Bronze", "Bronze"], SILVER: ["Silver", "Argent"], GOLD: ["Gold", "Or"], PLATINUM: ["Platinum", "Platine"],
  EMERALD: ["Emerald", "Émeraude"], DIAMOND: ["Diamond", "Diamant"],
};

/**
 * Champions to try: three champions strong this patch at the player's rank and main position (tier S+ to A in our
 * tier list for that rank), of the same family as the champion they play best there (Data Dragon's classes), and that
 * they have played fewer than five times in solo queue in twelve months. The best champion: 10 games or more at that
 * position and the best win rate, else the most played there.
 */
async function ChampionsToTry({ cluster, puuid, tier, lang }: { cluster: string; puuid: string; tier: string | null; lang: Lang }) {
  const fr = lang === "fr";
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { return null; }
  const games = data.games.filter((g) => !g.remake && g.role);
  const count = <K,>(list: SoloGame[], key: (g: SoloGame) => K) => {
    const m = new Map<K, { n: number; w: number }>();
    for (const g of list) { const e = m.get(key(g)) ?? { n: 0, w: 0 }; e.n++; if (g.win) e.w++; m.set(key(g), e); }
    return [...m];
  };
  const role = count(games, (g) => g.role!).sort((a, b) => b[1].n - a[1].n)[0]?.[0] as TierRole | undefined;
  if (!role || !TIER_ROLES.some((r) => r.id === role)) return null;
  const played = new Map(count(games, (g) => g.championId));
  const there = count(games.filter((g) => g.role === role), (g) => g.championId);
  const steady = there.filter(([, e]) => e.n >= 10).sort((a, b) => b[1].w / b[1].n - a[1].w / a[1].n);
  const refKey = (steady[0] ?? there.sort((a, b) => b[1].n - a[1].n)[0])?.[0];
  const ref = refKey != null ? championByKey(refKey) : null;
  if (!ref) return null;
  const rankKey = tier && RANK_NAME[tier] ? tier : tier ? "MASTER" : "GOLD";
  const list = tierlistFor(rankKey === "MASTER" ? null : rankKey);
  const order: Tier[] = ["S+", "S", "A"];
  const picks = list.rows
    .filter((r) => r.role === role && order.includes(r.tier) && r.g >= list.minGames)
    .flatMap((r) => {
      const ch = championById(r.id);
      if (!ch || ch.id === ref.id || (played.get(Number(ch.key))?.n ?? 0) >= 5) return [];
      // Same family: the same main class; close: a class in common.
      const sim = ch.tags[0] === ref.tags[0] ? 2 : ch.tags.some((t) => ref.tags.includes(t)) ? 1 : 0;
      return [{ r, ch, sim, n: played.get(Number(ch.key))?.n ?? 0 }];
    })
    .sort((a, b) => b.sim - a.sim || order.indexOf(a.r.tier) - order.indexOf(b.r.tier) || b.r.wr - a.r.wr)
    .slice(0, 3);
  if (!picks.length) return null;
  const roleName = TIER_ROLES.find((r) => r.id === role)!.label;
  const rankName = rankKey === "MASTER" ? "Master+" : RANK_NAME[rankKey][fr ? 1 : 0];
  const fam = (t: string) => FAMILY[t]?.[fr ? 1 : 0] ?? t.toLowerCase();
  const nf = (x: number) => x.toLocaleString(fr ? "fr-FR" : "en-US");
  return (
    <section className={`${PANEL} ct`}>
      <header className="ct-head">
        <h2 className="aa-title">{fr ? "Champions à essayer" : "Champions to try"}</h2>
        <p className="aa-sub">{fr
          ? `Forts ce patch en ${rankName} ${roleName.toLowerCase()}, de la même famille que ${ref.name}, ton meilleur champion à ce poste, et encore peu joués.`
          : `Strong this patch in ${rankName} ${roleName.toLowerCase()}, of the same family as ${ref.name}, your best champion there, and barely played yet.`}</p>
      </header>
      <ul className="ct-grid">
        {picks.map(({ r, ch, sim, n }) => {
          // Data Dragon rates every champion from 1 to 10 (the shared type leaves it out).
          const diff = (ch.info as { difficulty?: number }).difficulty ?? 5;
          const why = [
            sim === 2 ? (fr ? `Même famille que ${ref.name} : ${fam(ch.tags[0])}.` : `Same family as ${ref.name}: ${fam(ch.tags[0])}.`)
              : sim === 1 ? (fr ? `Proche de ${ref.name} : ${fam(ch.tags.find((t) => ref.tags.includes(t))!)} aussi.` : `Close to ${ref.name}: ${fam(ch.tags.find((t) => ref.tags.includes(t))!)} too.`) : null,
            diff <= 3 ? (fr ? "Simple à prendre en main." : "Easy to pick up.") : diff >= 8 ? (fr ? "Exigeant : à travailler en normale d'abord." : "Demanding: practise it in normals first.") : null,
            n === 0 ? (fr ? "Jamais joué en classée cette année." : "Never played in ranked this year.") : (fr ? `Joué ${n} fois en classée cette année.` : `Played ${n} time${n > 1 ? "s" : ""} in ranked this year.`),
          ].filter(Boolean);
          return (
            <li key={ch.id}>
              <Link href={`/build/${ch.id}`} className="ct-card">
                <span className="ct-top">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/dd/champion/${ch.id}.webp`} alt="" width={48} height={48} />
                  <b className="ct-name">{ch.name}</b>
                  <b className={`ct-tier ${TIER_TEXT[r.tier]}`}>{r.tier}</b>
                </span>
                <span className="ct-wr"><b>{L_pct(r.wr, fr)}</b>{fr ? `de victoires en ${rankName} ${roleName.toLowerCase()} · ${nf(r.g)} parties ce patch` : `wins in ${rankName} ${roleName.toLowerCase()} · ${nf(r.g)} games this patch`}</span>
                <span className="ct-diff"><span>{fr ? "Difficulté" : "Difficulty"}</span><b>{diff}/10</b><i><u style={{ width: `${diff * 10}%` }} /></i></span>
                <span className="ct-why">
                  <em>{fr ? "Pourquoi toi" : "Why you"}</em>
                  {why.map((w) => <span key={w}>{w}</span>)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href={`/tier-list?rank=${rankKey.toLowerCase()}&role=${TIER_ROLES.find((x) => x.id === role)!.slug}`} className="season-more ct-more">
        <span>{fr ? "Voir la tier list" : "See the tier list"}</span>
        <svg aria-hidden viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
      </Link>
    </section>
  );
}
const L_pct = (x: number, fr: boolean) => `${(x * 100).toLocaleString(fr ? "fr-FR" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${fr ? " %" : "%"}`;

async function ChampionsTab({ cluster, puuid, snaps, ranks, lang, sort, self }: { cluster: string; puuid: string; snaps?: Snap[]; ranks: Promise<Map<number, { rank: number; total: number; games: number }>>; lang: Lang; sort: ChampSort; self: string }) {
  let data;
  try { data = await loadSolo(cluster, puuid); } catch { data = null; }
  const games = (data?.games ?? []).filter((g) => !g.remake && !g.gone && g.championId).sort((a, b) => a.end - b.end);
  const by = new Map<number, ChampStat & { roles: Map<string, number> }>();
  for (const g of games) {
    const ch = championByKey(g.championId);
    if (!ch) continue;
    const c = by.get(g.championId) ?? { key: g.championId, id: ch.id, name: ch.name, games: 0, wins: 0, k: 0, d: 0, a: 0, dur: 0, role: "", lp: 0, last: 0, form: [], blue: [0, 0], red: [0, 0], roles: new Map() };
    c.games++; if (g.win) c.wins++;
    c.k += g.k ?? 0; c.d += g.d ?? 0; c.a += g.a ?? 0; c.dur += g.dur ?? 0;
    c.lp += snaps ? gameDelta(snaps, g).d : g.win ? 20 : -20;
    c.last = Math.max(c.last, g.end);
    c.form = [...c.form, g.win].slice(-10);
    const side = g.side === 100 ? c.blue : g.side === 200 ? c.red : null;
    if (side) { side[0]++; if (g.win) side[1]++; }
    if (g.role) c.roles.set(g.role, (c.roles.get(g.role) ?? 0) + 1);
    by.set(g.championId, c);
  }
  let lines: Line[] = [];
  try { ({ lines } = await loadLines(cluster, puuid, 420)); } catch { /* the season numbers stand on their own */ }
  const recent = lines.filter((l) => !l.remake);
  const builds = new Map(await Promise.all(recent.map(async (l) => [l.id, await fullBuildScore(l, cluster).catch(() => null)] as const)));
  const ladder = await ranks.catch(() => new Map<number, { rank: number; total: number; games: number }>());
  const champs: ChampStat[] = [...by.values()].map(({ roles, ...c }) => {
    const mine = recent.filter((l) => l.me.championId === c.key), n = mine.length;
    const rated = mine.map((l) => builds.get(l.id)).filter((b) => b != null);
    const r = ladder.get(c.key);
    return {
      ...c, role: [...roles].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "", rank: r && r.total >= CHAMP_FIELD_MIN ? { rank: r.rank, total: r.total } : undefined,
      recent: n ? { n, score: mine.reduce((x, l) => x + l.me.score, 0) / n, cs: mine.reduce((x, l) => x + l.cs / Math.max(1, l.minutes), 0) / n, kp: mine.reduce((x, l) => x + l.kp, 0) / n,
        build: rated.length ? rated.reduce((x, b) => x + b.pct, 0) / rated.length : undefined } : undefined,
    };
  });
  return <ChampionAnalysis champs={champs} sort={sort} lang={lang} now={Date.now()} total={games.length} reading={!data || !data.complete}
    href={(s) => (s === "games" ? `${self}?view=champions` : `${self}?view=champions&sort=${s}`)} />;
}

export default async function PlayerPage({ params, searchParams }: Props) {
  const { region, riotId } = await params;
  const { q, view, sort, form } = await searchParams;
  const champView = view === "champions", analysisView = view === "analyse";
  const L = speak(await getLang());
  const { t } = L;
  const reg = regionInfo(region);
  if (!reg) notFound();
  const raw = decodeURIComponent(riotId);
  const id = parseRiotId(raw);
  const self = `/player/${region}/${riotId}`;
  const shell = (body: React.ReactNode) => (<><Header riotId={id ? `${id.name}#${id.tag}` : raw} region={region} />{body}</>);
  if (!id) {
    return shell(<StatePanel title={t.notId} tone="error"><p>{t.notIdText[0]}<span className="text-ink">Faker#KR1</span>{t.notIdText[1]}</p></StatePanel>);
  }

  let account, summoner, ranks, live, prefs: Prefs | null = null, viewer: Session | null = null;
  try {
    account = await getAccount(reg.cluster, id.name, id.tag);
    if (!account) {
      return shell(<StatePanel title={t.notFound} tone="error"><p>{t.notFoundText[0]}<span className="text-ink">{id.name}#{id.tag}</span>{t.notFoundText[1]}</p></StatePanel>);
    }
    // What the player set on /account (banner art, note, hidden), and whether the reader is that player. A hidden
    // profile shows only that to others, before anything is asked of Riot or recorded about the player.
    [prefs, viewer] = await Promise.all([getPrefs(account.puuid), getSession()]);
    if (prefs?.hidden && viewer?.puuid !== account.puuid) return shell(<StatePanel title={t.hiddenTitle}><p>{t.hiddenText}</p></StatePanel>);
    [summoner, ranks, live] = await Promise.all([
      getSummoner(reg.platform, account.puuid),
      getRanks(reg.platform, account.puuid),
      getActiveGame(reg.platform, account.puuid).then(Boolean),
    ]);
  } catch (e) {
    const rate = e instanceof RiotError && e.kind === "rate";
    return shell(
      <StatePanel title={rate ? t.rateTitle : t.downTitle} tone="error">
        <p>{rate ? t.rateText : t.downText}</p>
        <ButtonLink href={self} primary>{t.retry}</ButtonLink>
      </StatePanel>,
    );
  }
  if (!summoner) {
    return shell(<StatePanel title={t.notOn(reg.label)} tone="error"><p><span className="text-ink">{account.gameName}#{account.tagLine}</span>{t.notOnText(reg.label)[0]}</p></StatePanel>);
  }

  // Note the solo rank at each visit: it is the only way to know later what a game was worth.
  const solo = ranks.find((r) => r.queueType === "RANKED_SOLO_5x5");
  const snaps = solo && recordLp(account.puuid, ladder(solo.tier, solo.rank, solo.leaguePoints), solo.wins + solo.losses);
  const tab = TABS.find((t) => t[0] === q) ?? TABS[0];
  const queue = tab[1];
  const gameHref = `/game/${region}/${riotId}`;
  const tabCls = (on: boolean) => `-mb-px inline-flex h-11 shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold max-sm:px-2 ${on ? "ui-tab-on border-label text-ink" : "border-transparent text-mute hover:text-ink"}`;
  // On a phone the four tabs keep one line: each takes its short name.
  const tabLabel = (long: string, short: string) => <><span className="max-sm:hidden">{long}</span><span className="sm:hidden">{short}</span></>;
  const owner = viewer?.puuid === account.puuid;
  // Our champion ladder: recorded from this player's solo games, read by the header badge and the champion list.
  const champRanksP = loadChampRanks(reg.cluster, account.puuid, { name: account.gameName, tag: account.tagLine, region }, solo);
  return shell(
    <RelayIn>
    <main className="pf mx-auto max-w-[1240px] space-y-3 px-3 pb-12 pt-5 sm:px-6">
      <div className="pf-backdrop" aria-hidden />
      <section className={`${PANEL} rise`} style={{ position: "relative", zIndex: 20 }}>
        <Suspense fallback={null}><BannerArt cluster={reg.cluster} puuid={account.puuid} queue={queue} pick={prefs ? { champion: prefs.bannerChampion, skin: prefs.bannerSkin } : undefined} /></Suspense>
        {/* Reload the whole profile: in the header's top right corner, over the art. */}
        <RefreshButton href={self} label={t.update} done={t.updated} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 p-5" style={{ position: "relative" }}>
          <span className="relative shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/profileicon/${summoner.profileIconId}.png`} alt="" width={80} height={80} className="size-20 rounded-lg ring-1 ring-white/15" />
            <span className="absolute bottom-0 right-0 rounded-tl-md rounded-br-lg bg-black/80 px-1.5 text-[11px] font-bold tabular-nums">{summoner.summonerLevel}</span>
            {/* The owner customises banner and note from here: a small pencil on the avatar. */}
            {owner && (
              <Link href="/account" title={TA[L.lang].customize} aria-label={TA[L.lang].customize}
                className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-[#1b1f24] text-mute ring-1 ring-white/20 transition-colors hover:bg-[#262b31] hover:text-ink">
                <svg aria-hidden viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 2.5 13.5 5 6 12.5 2.5 13.5 3.5 10z" /></svg>
              </Link>
            )}
          </span>
          <div className="min-w-[13rem]">
            <h1 className="flex flex-wrap items-baseline gap-x-2 text-[26px] font-extrabold leading-tight tracking-tight">
              <span className="truncate">{account.gameName}</span>
              {/* The tag on the name's baseline, the region badge centred on the tag's line. */}
              <span className="inline-flex items-center gap-2">
                <span className="text-base font-semibold text-mute">#{account.tagLine}</span>
                <span className="cap rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-bold leading-none tracking-wider ring-1 ring-white/10">{reg.label}</span>
              </span>
            </h1>
            {/* The player's own words: plain text (React escapes it), never HTML. */}
            {prefs?.note && <p className="mt-1 max-w-[36rem] break-words text-sm italic text-mute">“{prefs.note}”</p>}
            {prefs?.hidden && owner && <p className="pf-hidden">{t.hiddenSelf}</p>}
            <p className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <Suspense fallback={null}><ChampBadge ranks={champRanksP} L={L} /></Suspense>
              <Suspense fallback={null}><Level cluster={reg.cluster} puuid={account.puuid} solo={solo} L={L} /></Suspense>
            </p>
          </div>
        </div>
        {/* The divider fades out before the splash art, so no line runs across it. */}
        <nav aria-label={t.profileNav} className="flex gap-1 px-4 max-sm:px-2" style={{ position: "relative", borderTop: "1px solid transparent", borderImage: "linear-gradient(90deg, rgb(255 255 255 / 0.08) 0%, rgb(255 255 255 / 0.08) 34%, transparent 52%) 1" }}>
          {champView || analysisView ? <Link href={self} className={tabCls(false)}>{tabLabel(t.overview, t.tabShort.overview)}</Link> : <span aria-current="page" className={tabCls(true)}>{tabLabel(t.overview, t.tabShort.overview)}</span>}
          {/* In a game right now: the Live tab turns green with a pulsing dot (no other notice needed). */}
          <Link href={`${gameHref}?from=profile`} title={live ? t.inGame : undefined} className={`${tabCls(false)} ${live ? "gap-2 !text-accent" : ""}`}>
            {live && <span aria-hidden className="size-2 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)] motion-safe:animate-pulse" />}{t.live}
          </Link>
          {champView ? <span aria-current="page" className={tabCls(true)}>{tabLabel(t.champsTab, t.tabShort.champs)}</span> : <Link href={`${self}?view=champions`} className={tabCls(false)}>{tabLabel(t.champsTab, t.tabShort.champs)}</Link>}
          {analysisView ? <span aria-current="page" className={tabCls(true)}>{tabLabel(t.analysisTab, t.tabShort.analysis)}</span> : <Link href={`${self}?view=analyse`} className={tabCls(false)}>{tabLabel(t.analysisTab, t.tabShort.analysis)}</Link>}
        </nav>
      </section>

      {!analysisView && !champView && <Suspense fallback={null}><ReadingNote cluster={reg.cluster} puuid={account.puuid} L={L} /></Suspense>}

      {analysisView ? (
        <Suspense fallback={<RelayOut><div className={`${PANEL} aa-wait`}><p>{t.analysisLoad}</p><div className="skel h-40 rounded-lg" /><div className="skel h-72 rounded-lg" /></div></RelayOut>}>
          <RelayIn><AnalysisTab cluster={reg.cluster} puuid={account.puuid} tier={solo?.tier ?? null} lang={L.lang} /></RelayIn>
        </Suspense>
      ) : champView ? (
        <Suspense fallback={<RelayOut><div className="space-y-1.5"><div className="skel h-32 rounded-lg" />{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skel h-24 rounded-2xl" />)}</div></RelayOut>}>
          <RelayIn><ChampionsTab cluster={reg.cluster} puuid={account.puuid} snaps={snaps} ranks={champRanksP} lang={L.lang}
            sort={(["games", "wr", "kda", "lp"] as const).find((x) => x === sort) ?? "games"} self={self} /></RelayIn>
        </Suspense>
      ) : (<>
      {/* Rank and LP history in one panel: they tell the same story. */}
      <section className={`${PANEL} grid lg:grid-cols-[308px_minmax(0,1fr)_minmax(0,360px)] xl:grid-cols-[320px_minmax(0,1fr)_440px]`}>
        <div className="flex flex-col border-white/[0.07] max-lg:border-b lg:border-r">
          <RankCard bare title={t.solo} r={solo} L={L}
            extra={solo && (
              // The peak and the estimated MMR on one plain line split by a thin rule; a hairline closes it above the Flex line.
              <div className="rank-meta">
                {snaps && <Suspense fallback={null}><PeakBox cluster={reg.cluster} puuid={account.puuid} solo={solo} snaps={snaps} L={L} /></Suspense>}
                <Suspense fallback={null}><MmrBox cluster={reg.cluster} platform={reg.platform} puuid={account.puuid} solo={solo} L={L} /></Suspense>
              </div>
            )} />
          {/* Flex: a small strip closing the rank column only, so it takes nothing from the rest of the panel. */}
          <FlexStrip r={ranks.find((r) => r.queueType === "RANKED_FLEX_SR")} L={L} />
        </div>
        <div className="flex min-w-0 flex-col">
          {solo && snaps && (
            <Suspense fallback={<RelayOut><div className="skel m-4 h-40 rounded-lg" /></RelayOut>}>
              <RelayIn><Elo bare cluster={reg.cluster} platform={reg.platform} puuid={account.puuid} solo={solo} snaps={snaps} L={L} /></RelayIn>
            </Suspense>
          )}
        </div>
        {/* The last 20 games (follow the queue filter), beside the curve. */}
        <div className="flex min-w-0 flex-col border-white/[0.07] max-lg:border-t lg:border-l">
          <Suspense key={`t-${tab[0]}`} fallback={<RelayOut><div className="skel m-4 h-32 rounded-lg" /></RelayOut>}>
            <RelayIn><History part="top" cluster={reg.cluster} puuid={account.puuid} queue={queue} region={region} L={L} form={form} /></RelayIn>
          </Suspense>
        </div>
      </section>

      {/* On a phone the side column opens up (display: contents): the queue tabs and the game list come first, right under
          the top panel, and the side blocks follow. What a player opens the profile for is the last game, not 8 screens down. */}
      <div className="grid gap-3 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="max-lg:contents lg:space-y-3">
          {/* Win rate per champion, right under the rank (with the queue filter it follows). */}
          <nav aria-label={t.queueNav} className={`${PANEL} grid grid-cols-4 gap-1 p-1 max-lg:-order-2`}>
            {TABS.map(([slug]) => (
              <Link key={slug} href={slug === "all" ? self : `${self}?q=${slug}`} aria-current={slug === tab[0] ? "page" : undefined}
                className={`inline-flex h-8 items-center justify-center rounded text-sm font-semibold ${slug === tab[0] ? "ui-pill-on bg-white/[0.12] text-ink ring-1 ring-white/15" : "text-mute hover:bg-white/[0.06] hover:text-ink"}`}>{t.tabs[slug]}</Link>
            ))}
          </nav>
          <Suspense key={tab[0]} fallback={<RelayOut><div className="skel h-64 rounded-lg" /></RelayOut>}>
            <RelayIn><Champions cluster={reg.cluster} puuid={account.puuid} queue={queue} L={L} ranks={champRanksP} solo={solo} snaps={snaps} champsHref={`${self}?view=champions`} /></RelayIn>
          </Suspense>
          <Suspense fallback={<RelayOut><div className="skel h-72 rounded-lg" /></RelayOut>}>
            <RelayIn><PlayTimes cluster={reg.cluster} puuid={account.puuid} region={region} L={L} /></RelayIn>
          </Suspense>
          <Suspense fallback={<RelayOut><div className="skel h-64 rounded-lg" /></RelayOut>}>
            <RelayIn><PersonalRecords cluster={reg.cluster} puuid={account.puuid} self={self} L={L} /></RelayIn>
          </Suspense>
          {solo && (
            <Suspense fallback={<RelayOut><div className="skel h-96 rounded-lg" /></RelayOut>}>
              <RelayIn><SeasonStats cluster={reg.cluster} puuid={account.puuid} L={L} /></RelayIn>
            </Suspense>
          )}
          <Suspense fallback={null}>
            <PlayedWith cluster={reg.cluster} puuid={account.puuid} region={region} L={L} />
          </Suspense>
          <Suspense fallback={null}>
            <PingStats cluster={reg.cluster} puuid={account.puuid} L={L} />
          </Suspense>
        </aside>
        <div className="min-w-0 space-y-3 max-lg:-order-1">
          <Suspense key={tab[0]} fallback={<RelayOut><div className="space-y-1.5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skel h-16 rounded-md" />)}</div></RelayOut>}>
            <RelayIn><History part="list" cluster={reg.cluster} puuid={account.puuid} queue={queue} region={region} L={L} snaps={snaps} solo={solo} /></RelayIn>
          </Suspense>
        </div>
      </div>
      </>)}
    </main>
    </RelayIn>,
  );
}
