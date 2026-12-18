import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { GameEndWatcher } from "@/components/GameEndWatcher";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Intro, Teams, type Slot } from "@/components/Draft";
import { BuildView, NoBuildData } from "@/components/BuildView";
import { ChampionPicker } from "@/components/ChampionPicker";
import { ButtonLink, StatePanel } from "@/components/StatePanel";
import { Icon } from "@/components/Icon";
import { GameClock } from "@/components/GameClock";
import { parseRiotId, regionInfo } from "@/lib/regions";
import { RiotError, getAccount, getActiveGame, getMatch, getMatchIds, getSoloRank, getSummoner, hasSummoner, type Participant } from "@/lib/riot";
import { NotInGame } from "@/components/NotInGame";
import { WinOdds } from "@/components/WinOdds";
import { LaneFront, type Lane } from "@/components/LaneFront";
import { getPrefs } from "@/lib/userPrefs";
import { isSkin } from "@/lib/skins";
import { allChampions, antiHeal, championById, championByKey, ddVersion, compModel, loadBuild, offense, profiles, rolePriors, rune, spell } from "@/lib/dd";
import { bestBuild, compLifts, playstyle, type RealRole } from "@/lib/plan";
import { ROLES, recommend, type Role } from "@/lib/recommend";
import { deduceRoles } from "@/lib/roles";
import { dict, fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";

const T = dict({
  liveGameOf: (id: string) => `${id} live game`,
  liveGame: "Live game",
  unranked: "Unranked",
  rankLabel: (rank: string, lp: string, wr: string) => `${rank}, ${lp} LP, ${wr} win rate`,
  rankUnavailable: "Rank unavailable",
  bot: "Bot",
  hidden: "Hidden player",
  keystone: "Keystone",
  notRiotId: "That's not a Riot ID",
  notRiotIdText: ["A Riot ID is your name, then #, then your tag, like ", ". You'll find it in the League client, at the top of your profile."] as readonly [string, string],
  idleKicker: "Live", idleTitle: "is not in a game right now", idleText: "As soon as a game starts, this page shows both teams, the builds and the plan for the match.", idleWatching: "Checking automatically — the page opens by itself when a game starts", idleProfile: "View profile", idleRetry: "Check again",
  notFound: "Riot ID not found",
  notFoundText: ["No account is called ", ". Check the spelling and the tag: tags are not always your server name."] as readonly [string, string],
  notOn: (r: string) => `Not on ${r}`,
  notOnText: (r: string) => ` exists but has never played on ${r}. Pick the right server in the search bar above.`,
  busy: "Riot's servers are busy",
  busyText: (s: number) => `Too many lookups at once. Try again in a few seconds${s > 2 ? ` (about ${s} s)` : ""}.`,
  retry: "Try again",
  down: "Live games are unavailable",
  downText: "We can't reach Riot right now. Your build is still one click away: pick your champion below.",
  yourChampion: "Your champion",
  hiddenTitle: "This player is hidden",
  hiddenText: "This account is in streamer mode for this game, so we don't show it. Pick your champion to get the build anyway.",
  live: "Live",
  loadingScreen: "Loading screen",
  profile: "Profile",
  rolesGuessed: "Roles guessed",
  rolesGuessedTip: "Riot does not send roles for a live game: we deduce them from champions and summoner spells. Use the role tabs if yours is wrong.",
  bans: "Bans",
  banned: (c: string) => `${c} banned`,
  thisChampion: "This champion",
  another: "See another champion's build against these opponents",
  tier: (t: string) => t[0] + t.slice(1).toLowerCase(),
  queues: { 420: "Solo/Duo", 440: "Flex", 400: "Normal Draft", 430: "Normal Blind", 490: "Quickplay", 450: "ARAM", 1700: "Arena", 1900: "URF" } as Record<number, string>,
}, {
  fr: {
    liveGameOf: (id) => `Partie en cours de ${id}`,
    liveGame: "Partie en cours",
    unranked: "Non classé",
    rankLabel: (rank, lp, wr) => `${rank}, ${lp} LP, ${wr} de victoires`,
    rankUnavailable: "Rang indisponible",
    bot: "Bot",
    hidden: "Joueur masqué",
    keystone: "Rune principale",
    notRiotId: "Ce n'est pas un Riot ID",
    notRiotIdText: ["Un Riot ID, c'est ton pseudo, puis #, puis ton tag, comme ", ". Tu le trouves dans le client League, en haut de ton profil."],
    idleKicker: "En direct", idleTitle: "n'est pas en partie actuellement", idleText: "Dès qu'une partie commence, cette page affiche les deux équipes, les builds et le plan de jeu.", idleWatching: "Vérification automatique : la page s'ouvre toute seule au début de la partie", idleProfile: "Voir le profil", idleRetry: "Vérifier à nouveau",
    notFound: "Riot ID introuvable",
    notFoundText: ["Aucun compte ne s'appelle ", ". Vérifie l'orthographe et le tag : le tag n'est pas toujours le nom de ton serveur."],
    notOn: (r) => `Absent de ${r}`,
    notOnText: (r) => ` existe mais n'a jamais joué sur ${r}. Choisis le bon serveur dans la barre de recherche en haut.`,
    busy: "Les serveurs de Riot sont saturés",
    busyText: (s) => `Trop de recherches en même temps. Réessaie dans quelques secondes${s > 2 ? ` (environ ${s} s)` : ""}.`,
    retry: "Réessayer",
    down: "Les parties en cours sont indisponibles",
    downText: "On n'arrive pas à joindre Riot pour le moment. Ton build reste à un clic : choisis ton champion ci-dessous.",
    yourChampion: "Ton champion",
    hiddenTitle: "Ce joueur est masqué",
    hiddenText: "Ce compte est en mode streamer pour cette partie, donc on ne l'affiche pas. Choisis ton champion pour avoir le build quand même.",
    live: "En direct",
    loadingScreen: "Écran de chargement",
    profile: "Profil",
    rolesGuessed: "Rôles devinés",
    rolesGuessedTip: "Riot n'envoie pas les rôles d'une partie en cours : on les déduit des champions et des sorts d'invocateur. Utilise les onglets de rôle si le tien est faux.",
    bans: "Bans",
    banned: (c) => `${c} banni`,
    thisChampion: "Ce champion",
    another: "Voir le build d'un autre champion contre ces adversaires",
    tier: (t) => ({ IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant", MASTER: "Maître", GRANDMASTER: "Grand Maître", CHALLENGER: "Challenger" } as Record<string, string>)[t] ?? t,
    queues: { 420: "Solo/Duo", 440: "Flex", 400: "Normale (draft)", 430: "Normale (aveugle)", 490: "Partie rapide", 450: "ARAM", 1700: "Arena", 1900: "URF" },
  },
});

type Props = { params: Promise<{ region: string; riotId: string }>; searchParams: Promise<{ role?: string; from?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { riotId } = await params;
  const id = parseRiotId(decodeURIComponent(riotId));
  const t = T[await getLang()];
  return {
    title: id ? t.liveGameOf(`${id.name}#${id.tag}`) : t.liveGame,
    robots: { index: false, follow: false },
  };
}

const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);

/** Rank as the game shows it: the tier crest (public/dd/rank, from CommunityDragon), division and LP, then the win rate. */
async function RankLine({ platform, puuid, lang }: { platform: string; puuid: string; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  try {
    const r = await getSoloRank(platform, puuid);
    if (!r) {
      return (
        <span className="grid grid-cols-[1.9em_8.8em] items-center gap-x-1 whitespace-nowrap text-mute">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dd/rank/unranked.svg" alt="" width={24} height={18} className="h-[18px] w-6 opacity-60" />{t.unranked}
        </span>
      );
    }
    const full = t.tier(r.tier);
    const apex = APEX.has(r.tier);
    const wr = Math.round((100 * r.wins) / Math.max(1, r.wins + r.losses));
    const wrText = f.pct(wr / 100, 0);
    const label = t.rankLabel(`${full}${apex ? "" : ` ${r.rank}`}`, f.n(r.leaguePoints), wrText);
    return (
      <span className="grid grid-cols-[1.9em_6.3em_2.5em] items-center gap-x-1 whitespace-nowrap" title={label}>
        <span className="sr-only">{label}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/dd/rank/${r.tier.toLowerCase()}.svg`} alt="" width={24} height={18} className="h-[18px] w-6 drop-shadow-[0_0_8px_rgb(255_255_255/0.25)]" />
        <span aria-hidden className="font-display font-bold text-ink">{apex ? "" : `${r.rank} · `}{f.n(r.leaguePoints)} LP</span>
        <span aria-hidden className={`text-right font-semibold ${wr >= 55 ? "text-ally" : wr < 50 ? "text-enemy" : "text-mute"}`}>{wrText}</span>
      </span>
    );
  } catch {
    return <span className="text-mute">{t.rankUnavailable}</span>;
  }
}

/** One colour per group of players queued together, so the two (or more) marks of a group match. */
const DUO_COLORS = ["#f2c94c", "#cf8bff", "#6ee7ff", "#ff9d5c"];
type Premade = { color: string; mates: string[]; shared: number };

/**
 * Who queued together: for each named player, their last 20 games; two teammates with at least two of them in common
 * (very unlikely by chance) are checked on one shared game, where they must have been on the same team. Linked pairs
 * form groups (a flex team of five is one group). Up to ten calls for the lists and one per pair to check; if Riot is
 * busy the marks are simply left out.
 */
async function findPremades(cluster: string, participants: Participant[]): Promise<Map<string, Premade>> {
  const named = participants.filter((p) => p.puuid && !p.bot);
  const ids = new Map<string, Set<string>>();
  await Promise.all(named.map(async (p) => {
    const list = await getMatchIds(cluster, p.puuid!).catch(() => [] as string[]);
    ids.set(p.puuid!, new Set(list));
  }));
  const parent = new Map(named.map((p) => [p.puuid!, p.puuid!]));
  const root = (x: string): string => (parent.get(x) === x ? x : root(parent.get(x)!));
  const shared = new Map<string, number>();
  const checks: Promise<void>[] = [];
  for (const [i, a] of named.entries()) {
    for (const b of named.slice(i + 1)) {
      if (a.teamId !== b.teamId) continue;
      const both = [...ids.get(a.puuid!)!].filter((id) => ids.get(b.puuid!)!.has(id));
      if (both.length < 2) continue;
      checks.push(getMatch(cluster, both[0]).then((m) => {
        const ta = m?.info.participants.find((x) => x.puuid === a.puuid)?.teamId, tb = m?.info.participants.find((x) => x.puuid === b.puuid)?.teamId;
        if (ta == null || ta !== tb) return;
        parent.set(root(a.puuid!), root(b.puuid!));
        for (const x of [a.puuid!, b.puuid!]) shared.set(x, Math.max(shared.get(x) ?? 0, both.length));
      }).catch(() => {}));
    }
  }
  await Promise.all(checks);
  const groups = new Map<string, Participant[]>();
  for (const p of named) if (shared.has(p.puuid!)) groups.set(root(p.puuid!), [...(groups.get(root(p.puuid!)) ?? []), p]);
  const out = new Map<string, Premade>();
  [...groups.values()].filter((g) => g.length > 1).forEach((g, i) => {
    for (const p of g) {
      out.set(p.puuid!, { color: DUO_COLORS[i % DUO_COLORS.length], mates: g.filter((x) => x !== p).map((x) => x.riotId.split("#")[0]), shared: shared.get(p.puuid!)! });
    }
  });
  return out;
}

/** The small round mark beside a player queued with others: the same colour on each of them, who and how often on hover. */
async function DuoMark({ premades, puuid, lang }: { premades: Promise<Map<string, Premade>>; puuid: string; lang: Lang }) {
  const p = (await premades).get(puuid);
  if (!p) return null;
  const fr = lang === "fr";
  const who = p.mates.join(fr ? " et " : " and ");
  const label = p.mates.length > 1
    ? (fr ? `Joue en groupe avec ${who}` : `Queued as a group with ${who}`)
    : (fr ? `Joue en duo avec ${who} : ${p.shared} parties ensemble sur ses 20 dernières` : `Queued with ${who}: ${p.shared} games together in their last 20`);
  return (
    <span className="duo-mark" style={{ "--dc": p.color } as React.CSSProperties} title={label}>
      <span className="sr-only">{label}</span>
      <svg aria-hidden viewBox="0 0 16 16" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6.6 9.4l2.8-2.8" /><path d="M7.4 4.2l1.1-1.1a2.6 2.6 0 0 1 3.7 3.7l-1.1 1.1M8.6 11.8l-1.1 1.1a2.6 2.6 0 0 1-3.7-3.7l1.1-1.1" /></svg>
    </span>
  );
}

function slotOf(p: Participant, role: Role | undefined, platform: string, region: string, me: boolean, lang: Lang, premades?: Promise<Map<string, Premade>>): Slot {
  const t = T[lang];
  const c = championByKey(p.championId);
  const hidden = !p.puuid;
  return {
    champ: c && { id: c.id, name: c.name },
    role,
    me,
    // Hidden (streamer mode) players: never show or look up who they are.
    riotId: p.bot ? t.bot : hidden ? t.hidden : p.riotId,
    // Resting the pointer on a named player's name shows their last five games.
    form: hidden || p.bot ? undefined : { region, puuid: p.puuid!, lang },
    spells: [p.spell1Id, p.spell2Id].map((s) => spell(s, lang)).filter((s) => s !== undefined),
    keystone: p.perks?.perkIds?.[0] ? { id: p.perks.perkIds[0], name: rune(p.perks.perkIds[0], lang)?.name ?? t.keystone } : undefined,
    rank: hidden || p.bot ? undefined : (
      <Suspense fallback={<span className="skel inline-block h-3 w-20 align-middle" />}>
        <RankLine platform={platform} puuid={p.puuid!} lang={lang} />
      </Suspense>
    ),
    duo: hidden || p.bot || !premades ? undefined : <Suspense fallback={null}><DuoMark premades={premades} puuid={p.puuid!} lang={lang} /></Suspense>,
  };
}

export default async function GamePage({ params, searchParams }: Props) {
  const { region, riotId } = await params;
  const { role: roleParam, from } = await searchParams;
  const reg = regionInfo(region);
  if (!reg) notFound();
  const lang = await getLang();
  const t = T[lang];
  const raw = decodeURIComponent(riotId);
  const id = parseRiotId(raw);
  const self = `/game/${region}/${riotId}`;
  const shell = (body: React.ReactNode) => (
    <>
      <Header riotId={id ? `${id.name}#${id.tag}` : raw} region={region} />
      {body}
    </>
  );

  if (!id) {
    return shell(
      <StatePanel title={t.notRiotId} tone="error">
        <p>{t.notRiotIdText[0]}<span className="text-ink">Faker#KR1</span>{t.notRiotIdText[1]}</p>
      </StatePanel>,
    );
  }

  let account, game, notPlaying = false;
  try {
    account = await getAccount(reg.cluster, id.name, id.tag);
    if (!account) {
      return shell(
        <StatePanel title={t.notFound} tone="error">
          <p>{t.notFoundText[0]}<span className="text-ink">{id.name}#{id.tag}</span>{t.notFoundText[1]}</p>
        </StatePanel>,
      );
    }
    game = await getActiveGame(reg.platform, account.puuid);
    if (!game) {
      const onServer = await hasSummoner(reg.platform, account.puuid);
      // Not playing: the profile (rank, recent games) is more useful than an empty page.
      if (onServer) notPlaying = true;
      else return shell(
        <StatePanel title={t.notOn(reg.label)} tone="error">
          <p><span className="text-ink">{account.gameName}#{account.tagLine}</span>{t.notOnText(reg.label)}</p>
        </StatePanel>,
      );
    }
  } catch (e) {
    if (e instanceof RiotError && e.kind === "rate") {
      return shell(
        <StatePanel title={t.busy} tone="error">
          <p>{t.busyText(e.retryAfter)}</p>
          <ButtonLink href={self} primary>{t.retry}</ButtonLink>
        </StatePanel>,
      );
    }
    return shell(
      <StatePanel title={t.down} tone="error">
        <p>{t.downText}</p>
        <ChampionPicker champions={allChampions()} hrefTemplate="/build/{id}" label={t.yourChampion} />
      </StatePanel>,
    );
  }

  // Asked for from the profile's live tab: say so on its own screen. From a search, the profile is the useful answer.
  if ((notPlaying || !game) && from === "profile" && account) {
    const [summoner, prefs] = await Promise.all([getSummoner(reg.platform, account.puuid).catch(() => null), getPrefs(account.puuid)]);
    const champ = prefs?.bannerChampion ? championById(prefs.bannerChampion) : null;
    return shell(
      <NotInGame name={account.gameName} tag={account.tagLine} profile={`/player/${region}/${riotId}`} retry={`${self}?from=profile`}
        icon={summoner ? `https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/profileicon/${summoner.profileIconId}.png` : undefined}
        art={champ ? { champion: champ.id, skin: prefs?.bannerSkin && isSkin(champ.id, prefs.bannerSkin) ? prefs.bannerSkin : 0 } : undefined}
        labels={{ kicker: t.idleKicker, title: t.idleTitle, text: t.idleText, watching: t.idleWatching, profile: t.idleProfile, retry: t.idleRetry }} />,
    );
  }
  if (notPlaying || !game) redirect(`/player/${region}/${riotId}`); // outside the try: redirect() works by throwing

  const me = game.participants.find((p) => p.puuid === account.puuid);
  if (!me) {
    return shell(
      <StatePanel title={t.hiddenTitle}>
        <p>{t.hiddenText}</p>
        <ChampionPicker champions={allChampions()} hrefTemplate="/build/{id}" label={t.yourChampion} />
      </StatePanel>,
    );
  }

  const classic = game.gameMode === "CLASSIC";
  const sides = [me.teamId, me.teamId === 100 ? 200 : 100].map((t) => game.participants.filter((p) => p.teamId === t));
  const roleMap = new Map<Participant, Role>();
  if (classic) {
    for (const team of sides) {
      const roles = deduceRoles(team.map((p) => ({ ...p, tags: championByKey(p.championId)?.tags })), rolePriors);
      team.forEach((p, i) => roleMap.set(p, roles[i]));
    }
    // One-click correction of the searched player's role: swap with the teammate who had it.
    const asked = ROLES.find((r) => r === roleParam);
    if (asked && roleMap.get(me) !== asked) {
      const mate = sides[0].find((p) => roleMap.get(p) === asked);
      if (mate) roleMap.set(mate, roleMap.get(me)!);
      roleMap.set(me, asked);
    }
  }
  const order = (team: Participant[]) => (classic ? [...team].sort((a, b) => ROLES.indexOf(roleMap.get(a)!) - ROLES.indexOf(roleMap.get(b)!)) : team);
  const [allies, enemies] = sides.map(order);

  const myChamp = championByKey(me.championId);
  const build = myChamp ? await loadBuild(myChamp.id) : null;
  const enemyChamps = enemies.map((p) => championByKey(p.championId)).filter((c) => c !== null);
  const rec = build ? recommend(build, roleMap.get(me) ?? null, enemyChamps, lang) : null;
  const data = rec ? (rec.picks.data as RealRole) : null;
  const players = (team: Participant[]) => team.flatMap((p) => { const champ = championByKey(p.championId); return champ ? [{ champ, role: roleMap.get(p), keystone: p.perks?.perkIds?.[0] }] : []; });

  // Who queued together: looked up once for the ten players, streamed in beside their names.
  const premades = findPremades(reg.cluster, game.participants).catch(() => new Map<string, Premade>());
  // The lanes face to face (same role order on both sides), for the front line between the two teams.
  const lanes: Lane[] = classic && allies.length === 5 && enemies.length === 5 ? allies.flatMap((p, i) => {
    const role = roleMap.get(p), ally = championByKey(p.championId), foe = championByKey(enemies[i].championId);
    return role && ally && foe ? [{ role, ally, foe }] : [];
  }) : [];
  const allySlots = allies.map((p) => slotOf(p, roleMap.get(p), reg.platform, region, p === me, lang, premades));
  const enemySlots = enemies.map((p) => slotOf(p, roleMap.get(p), reg.platform, region, false, lang, premades));

  return shell(
    <main className="mx-auto grid max-w-[1240px] gap-x-6 gap-y-4 px-3 pb-12 pt-5 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* The same green and blue halos as the profile page, so this page is not darker than the one the reader came from. */}
      <div className="pf-backdrop" aria-hidden />
      <h1 className="sr-only">{t.liveGameOf(`${account.gameName}#${account.tagLine}`)}</h1>
      {/* When the game ends, its analysis opens by itself. */}
      <GameEndWatcher region={region} puuid={account.puuid} gameId={game.gameId} profile={`/player/${region}/${riotId}`}
        labels={lang === "fr" ? { over: "Partie terminée : l'analyse arrive dans un instant…", ready: "Analyse prête", open: "Ouvrir" } : { over: "Game over: the analysis is on its way…", ready: "Analysis ready", open: "Open" }} />
      {/* The face-off plays once on arrival, not again when the role is corrected. */}
      {!roleParam && <Intro allies={allySlots} enemies={enemySlots} />}

      <aside className="flex flex-col gap-3 lg:sticky lg:top-[5.25rem] lg:h-[calc(100dvh-6.25rem)] lg:self-start">
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-2 rounded-full bg-enemy/10 py-1 pl-2.5 pr-3 ring-1 ring-enemy/30">
            <span aria-hidden className="size-2 rounded-full bg-enemy shadow-[0_0_10px_var(--color-enemy)] motion-safe:animate-pulse" />
            <span className="cap text-[10px] font-bold text-enemy">{t.live}</span>
            {game.gameStartTime > 0 ? <GameClock start={game.gameStartTime} /> : <span className="font-semibold text-ink">{t.loadingScreen}</span>}
          </span>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-mute ring-1 ring-white/10">{t.queues[game.gameQueueConfigId] ?? game.gameMode}</span>
          <Link href={`/player/${region}/${riotId}`} className="rounded-full bg-white/[0.06] px-2.5 py-1 font-semibold text-ink ring-1 ring-white/10 hover:bg-white/[0.12]">{t.profile}</Link>
          {/* With the lane front line, the note moves there (the lanes rest on the guessed roles) and frees this line. */}
          {classic && lanes.length !== 5 && <span className="ml-auto text-mute underline decoration-dotted underline-offset-2" title={t.rolesGuessedTip}>{t.rolesGuessed}</span>}
        </div>
        {/* Ranks and mastery are looked up for ten players: streamed in, so nothing waits for them. */}
        {classic && allies.length === 5 && enemies.length === 5 && (
          <Suspense fallback={<div className="wo is-wait" aria-hidden />}>
            <WinOdds allies={allies} enemies={enemies} roles={allies.map((p) => roleMap.get(p))} platform={reg.platform} blueSide={me.teamId === 100} lang={lang} />
          </Suspense>
        )}
        <Teams allies={allySlots} enemies={enemySlots} between={lanes.length === 5 ? <LaneFront lanes={lanes} lang={lang} note={{ text: t.rolesGuessed, tip: t.rolesGuessedTip }} /> : undefined} />
        {game.bannedChampions.some((b) => b.championId > 0) && (
          <div className="flex shrink-0 flex-wrap items-center gap-1 text-xs text-mute">
            <span className="cap mr-1">{t.bans}</span>
            {game.bannedChampions.map((b) => {
              const c = championByKey(b.championId);
              return c && <Icon key={`${b.teamId}-${b.pickTurn}`} kind="champion" id={c.id} alt={t.banned(c.name)} size={22} className="grayscale" />;
            })}
          </div>
        )}
      </aside>

      <div className="min-w-0">
        {myChamp && rec && build ? (
          <BuildView
            championId={myChamp.id}
            championName={myChamp.name}
            patch={build.patch}
            role={rec.picks.role}
            data={data!}
            roles={Object.keys(build.roles) as Role[]}
            roleHref={(r) => `${self}?role=${r}`}
            build={bestBuild(data!, compLifts(compModel, data!, enemyChamps, profiles, players(allies).map((p) => p.champ).filter((c) => c.id !== myChamp.id), lang), offense, rec.picks.boots, antiHeal, lang)}
            style={playstyle({ champ: myChamp, role: rec.picks.role }, players(allies), players(enemies), data!.vs, profiles, lang)}
            enemies={enemyChamps}
            start={game.gameStartTime > 0 ? game.gameStartTime : undefined}
          />
        ) : (
          <NoBuildData championName={myChamp?.name ?? t.thisChampion}>
            <ChampionPicker
              champions={allChampions()}
              hrefTemplate={`/build/{id}?vs=${enemyChamps.map((c) => c.id).join(",")}`}
              label={t.another}
            />
          </NoBuildData>
        )}
      </div>
    </main>,
  );
}
