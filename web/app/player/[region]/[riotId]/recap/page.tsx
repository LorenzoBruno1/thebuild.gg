import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Header } from "@/components/Header";
import { RecapCard, type RecapData } from "@/components/RecapCard";
import { ButtonLink, StatePanel } from "@/components/StatePanel";
import { TIER_MARK } from "@/components/TierMark";
import { championByKey } from "@/lib/dd";
import { fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import type { SoloGame } from "@/lib/lp";
import { parseRiotId, regionInfo, riotIdSlug } from "@/lib/regions";
import { getAccount, getRanks } from "@/lib/riot";
import { getSession } from "@/lib/session";
import { splashSrc } from "@/lib/skins";
import { getPrefs } from "@/lib/userPrefs";
import { REGION_TZ, loadSolo } from "../solo";

type Props = { params: Promise<{ region: string; riotId: string }> };

const T = {
  en: {
    meta: (who: string) => `${who}: year recap`, title: (y: number) => `Your ${y} recap`, recap: "RECAP",
    intro: "Your year of ranked solo in one picture, ready for Discord or Instagram.",
    games: "games", hours: "hours played", wins: "won", main: "Your champion", best: "Your best game",
    download: "Download the image", share: "Share", shareText: "My year on League, by thebuild.gg",
    back: "Back to the profile", reading: (n: string, of: string) => `We are still reading your history: ${n} of ${of} games. The recap fills in by itself.`,
    few: (y: number) => `Fewer than 10 ranked solo games in ${y}: not enough for a recap yet.`,
    notId: "This is not a Riot ID", notFound: "Player not found", hidden: "Hidden profile", busy: "Riot is busy, try again in a minute",
    alt: (who: string, y: number) => `${who}'s ${y} recap`, how: "Counted on ranked solo games of the year; each badge shows what earned it.",
    tiers: {} as Record<string, string>, perGames: (n: string, p: string) => `${n} games · ${p}`,
  },
  fr: {
    meta: (who: string) => `${who} : récap de l'année`, title: (y: number) => `Ton récap ${y}`, recap: "RÉCAP",
    intro: "Ton année de classé solo en une image, prête pour Discord ou Instagram.",
    games: "parties", hours: "heures de jeu", wins: "de victoires", main: "Ton champion", best: "Ta meilleure partie",
    download: "Télécharger l'image", share: "Partager", shareText: "Mon année sur League, par thebuild.gg",
    back: "Retour au profil", reading: (n: string, of: string) => `On lit encore ton historique : ${n} parties sur ${of}. Le récap se complète tout seul.`,
    few: (y: number) => `Moins de 10 parties en classé solo en ${y} : pas encore assez pour un récap.`,
    notId: "Ce n'est pas un Riot ID", notFound: "Joueur introuvable", hidden: "Profil masqué", busy: "Riot est occupé, réessaie dans une minute",
    alt: (who: string, y: number) => `Récap ${y} de ${who}`, how: "Compté sur les parties classées solo de l'année ; chaque badge montre ce qui l'a mérité.",
    tiers: { IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant", MASTER: "Maître", GRANDMASTER: "Grand Maître", CHALLENGER: "Challenger" } as Record<string, string>,
    perGames: (n: string, p: string) => `${n} parties · ${p}`,
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseRiotId(decodeURIComponent((await params).riotId));
  const t = T[await getLang()];
  return { title: id ? t.meta(`${id.name}#${id.tag}`) : t.notId, robots: { index: false, follow: false } };
}

/**
 * The badges a year earned, each with its proof (a number the player can check), in the order they are worth sharing.
 * Only those that apply; the card prints the first two.
 */
function badges(games: SoloGame[], lang: Lang, tz: string) {
  const fr = lang === "fr", { pct, n } = fmt(lang);
  const out: { title: string; proof: string }[] = [];
  const wr = games.filter((g) => g.win).length / games.length;
  // Longest run of wins, oldest first.
  let run = 0, streak = 0;
  for (const g of games) { run = g.win ? run + 1 : 0; streak = Math.max(streak, run); }
  if (streak >= 6) out.push({ title: fr ? "En feu" : "On fire", proof: fr ? `${streak} victoires d'affilée` : `${streak} wins in a row` });
  // After two losses in a row in one session (two hours without a game end it): still winning as usual?
  let lost = 0, after = 0, won = 0;
  games.forEach((g, i) => {
    if (i > 0 && g.end - (g.dur ?? 0) * 1000 - games[i - 1].end > 2 * 3_600_000) lost = 0;
    if (lost >= 2) { after++; if (g.win) won++; }
    lost = g.win ? 0 : lost + 1;
  });
  if (after >= 15 && won / after >= wr) out.push({ title: fr ? "Increvable" : "Unbreakable", proof: fr ? `après 2 défaites, encore ${pct(won / after, 0)} de victoires` : `after 2 losses, still ${pct(won / after, 0)} won` });
  // Night games: started between midnight and 6 in the player's time zone.
  const hour = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hourCycle: "h23" });
  const night = games.filter((g) => Number(hour.format(new Date(g.end - (g.dur ?? 0) * 1000))) < 6).length;
  if (night / games.length >= 0.2) out.push({ title: fr ? "Oiseau de nuit" : "Night owl", proof: fr ? `${n(night)} parties entre minuit et 6 h` : `${n(night)} games between midnight and 6 am` });
  const by = new Map<number, number>();
  for (const g of games) by.set(g.championId, (by.get(g.championId) ?? 0) + 1);
  const [mainId, mainN] = [...by].sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
  if (mainN / games.length >= 0.4) out.push({ title: fr ? `Fidèle à ${championByKey(mainId)?.name ?? "?"}` : `Loyal to ${championByKey(mainId)?.name ?? "?"}`, proof: fr ? `${pct(mainN / games.length, 0)} de tes parties` : `${pct(mainN / games.length, 0)} of your games` });
  const hours = games.reduce((x, g) => x + (g.dur ?? 0), 0) / 3600;
  if (hours >= 150) out.push({ title: fr ? "Sans pause" : "No breaks", proof: fr ? `${n(Math.round(hours))} h de classé solo` : `${n(Math.round(hours))} h of ranked solo` });
  const long = games.filter((g) => (g.dur ?? 0) > 35 * 60);
  if (long.length >= 20 && long.filter((g) => g.win).length / long.length >= wr + 0.03) out.push({ title: fr ? "Fin de partie" : "Late game", proof: fr ? `${pct(long.filter((g) => g.win).length / long.length, 0)} de victoires après 35 min` : `${pct(long.filter((g) => g.win).length / long.length, 0)} won past 35 min` });
  return out;
}

/**
 * The year recap: the ranked solo games of the calendar year (what the profile keeps on disk) as one shareable picture.
 * Opened from a small link in the profile banner.
 */
export default async function RecapPage({ params }: Props) {
  const { region, riotId } = await params;
  const lang = await getLang();
  const t = T[lang], { n, pct } = fmt(lang), fr = lang === "fr";
  const reg = regionInfo(region);
  if (!reg) notFound();
  const id = parseRiotId(decodeURIComponent(riotId));
  const self = `/player/${region}/${riotId}`;
  const shell = (body: React.ReactNode) => (<><Header riotId={id ? `${id.name}#${id.tag}` : undefined} region={region} />{body}</>);
  if (!id) return shell(<StatePanel title={t.notId} tone="error"><p>{decodeURIComponent(riotId)}</p></StatePanel>);

  let account, ranks, data;
  try {
    account = await getAccount(reg.cluster, id.name, id.tag);
    if (!account) return shell(<StatePanel title={t.notFound} tone="error"><p>{id.name}#{id.tag}</p></StatePanel>);
    // A hidden profile hides its recap too, from everyone but its owner.
    const [prefs, viewer] = await Promise.all([getPrefs(account.puuid), getSession()]);
    if (prefs?.hidden && viewer?.puuid !== account.puuid) return shell(<StatePanel title={t.hidden}><p>{account.gameName}#{account.tagLine}</p></StatePanel>);
    [ranks, data] = await Promise.all([getRanks(reg.platform, account.puuid).catch(() => []), loadSolo(reg.cluster, account.puuid)]);
  } catch {
    return shell(<StatePanel title={t.busy} tone="error"><p className="mt-2"><ButtonLink href={`${self}/recap`} primary>{fr ? "Réessayer" : "Try again"}</ButtonLink></p></StatePanel>);
  }

  const tz = REGION_TZ[region] ?? "UTC";
  const yearOf = new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric" });
  const year = Number(yearOf.format(new Date()));
  const games = data.games.filter((g) => !g.remake && Number(yearOf.format(new Date(g.end))) === year).sort((a, b) => a.end - b.end);
  const back = <Link href={self} className="recap-back">← {t.back}</Link>;
  const reading = !data.complete && <p className="pf-reading" role="status" style={{ "--p": data.read / Math.max(1, data.total) } as React.CSSProperties}>{t.reading(n(data.read), n(data.total))}<AutoRefresh /></p>;
  if (games.length < 10) {
    return shell(
      <main className="mx-auto max-w-[1100px] space-y-4 px-4 pb-16 pt-6">
        {reading}
        <StatePanel title={t.title(year)}><p>{t.few(year)}</p><p className="mt-4">{back}</p></StatePanel>
      </main>,
    );
  }

  const wins = games.filter((g) => g.win).length;
  const hours = games.reduce((x, g) => x + (g.dur ?? 0), 0) / 3600;
  const by = new Map<number, { games: number; wins: number }>();
  for (const g of games) { const e = by.get(g.championId) ?? { games: 0, wins: 0 }; e.games++; if (g.win) e.wins++; by.set(g.championId, e); }
  const [mainId, main] = [...by].sort((a, b) => b[1].games - a[1].games)[0];
  const mainChamp = championByKey(mainId);
  // Best game: the best KDA among games with kills and deaths stored, a perfect one counted as its kills plus assists.
  const rated = games.filter((g) => g.k != null);
  const ratio = (g: SoloGame) => ((g.k ?? 0) + (g.a ?? 0)) / Math.max(1, g.d ?? 0);
  const best = rated.length ? rated.reduce((b, g) => (ratio(g) > ratio(b) ? g : b), rated[0]) : null;
  const solo = ranks.find((r) => r.queueType === "RANKED_SOLO_5x5");
  const apex = solo && ["MASTER", "GRANDMASTER", "CHALLENGER"].includes(solo.tier);
  const tierName = (x: string) => t.tiers[x] ?? x[0] + x.slice(1).toLowerCase();

  const card: RecapData = {
    year, name: account.gameName, tag: account.tagLine,
    url: `thebuild.gg/player/${region}/${riotIdSlug(account.gameName, account.tagLine)}`,
    rank: solo ? { label: `${tierName(solo.tier)}${apex ? "" : ` ${solo.rank}`} · ${n(solo.leaguePoints)} LP`, color: TIER_MARK[solo.tier.toLowerCase()] ?? "#f2f5f1" } : null,
    stats: [
      { value: n(games.length), label: t.games },
      { value: `${n(Math.round(hours))} h`, label: t.hours },
      { value: pct(wins / games.length, 0), label: t.wins },
    ],
    main: mainChamp ? `${mainChamp.name} · ${t.perGames(n(main.games), pct(main.wins / main.games, 0))}` : null,
    best: best ? `${championByKey(best.championId)?.name ?? "?"} · ${best.k}/${best.d}/${best.a} · KDA ${(best.d ?? 0) === 0 ? (fr ? "parfait" : "perfect") : fmt(lang).n(Math.round(ratio(best) * 10) / 10)}` : null,
    badges: badges(games, lang, tz).slice(0, 2),
    splash: mainChamp ? splashSrc(mainChamp.id) : null,
  };
  const labels = {
    recap: t.recap, main: t.main, best: t.best, download: t.download, share: t.share, shareText: t.shareText,
    ready: t.alt(`${account.gameName}#${account.tagLine}`, year), file: `thebuild-recap-${year}-${account.gameName.replace(/[^\w-]+/g, "")}.png`,
  };

  return shell(
    <main className="mx-auto max-w-[1100px] space-y-4 px-4 pb-16 pt-6">
      {reading}
      <div className="recap-page">
        <div className="recap-text">
          {back}
          <h1 className="recap-title">{t.title(year)}</h1>
          <p className="recap-intro">{t.intro}</p>
          {/* What the card says, as text too: for screen readers, and to read before downloading. */}
          <ul className="recap-list">
            {card.stats.map((s) => <li key={s.label}><b>{s.value}</b> {s.label}</li>)}
            {card.main && <li><span>{t.main}</span> <b>{card.main}</b></li>}
            {card.best && <li><span>{t.best}</span> <b>{card.best}</b></li>}
            {card.badges.map((b) => <li key={b.title}><b className="text-accent-hi">{b.title}</b> {b.proof}</li>)}
          </ul>
          <p className="recap-how">{t.how}</p>
        </div>
        {/* The picture on the right, with its buttons under it. */}
        <RecapCard data={card} labels={labels} />
      </div>
    </main>,
  );
}
