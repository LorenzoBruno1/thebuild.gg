import { Fragment } from "react";
import SCALING from "@/data/scaling.json";
import SOUL_DATA from "@/data/souls.json";
import { championById, sheet } from "@/lib/dd";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import type { Role } from "@/lib/recommend";

/**
 * A champion's figures at the bottom of its page, all from our own high-elo games (the headline numbers are already at the
 * top of the page, so they are not repeated here): how it does in short and long games, its character (early game, kill threat, late game)
 * and the dragon soul it wins the most with. The buying pace is left out: the build at the top already gives each item's minute.
 * Lane matchups, roles and most bought items are left out: the champion's own pages (counters, role bar) already show them.
 * No boxes inside the card: blocks sit under hairlines. Colours: above 50% blue, below 50% rose (dataviz palette, checked on
 * the dark surface), the champion's own marks in the accent green; the numbers are always written next to the marks.
 */
const UP = "#86b9e8", DOWN = "#e8877c";

/**
 * Dragon souls, in the order the game lists them, each with its dragon's colour and portrait (public/objectives/souls/dragon-*.png,
 * the game's 128 px HUD portraits). The figures come from data/souls.json (souls.py, all roles together like the game length block):
 * games where the champion's team took that soul, and the share of them it won.
 */
const SOULS = { cloud: "#a9d4f5", mountain: "#c9a184", infernal: "#f0843c", ocean: "#72d3c2", hextech: "#74bfe6", chemtech: "#a6d14b" } as const;
type Soul = keyof typeof SOULS;
/** Bump when a portrait changes, so browsers drop the old picture. */
const SOUL_ART = 3;
/** A soul is shown only with this many games, so its win rate means something. */
const SOUL_MIN = 30;
const LENGTH = SCALING as unknown as { short: number; long: number; champions: Record<string, { short: number | null; long: number | null; shortGames: number; longGames: number }> };

const T = dict({
  title: "Statistics", sub: (r: string) => `${r} · high elo`,
  length: "By game length", lengthSub: "Win rate when the game ends early, and when it drags on",
  short: (m: number) => `Short games`, shortSub: (m: number) => `under ${m} min`, long: (m: number) => `Long games`, longSub: (m: number) => `over ${m} min`,
  late: (c: string, d: string) => `${c} wins ${d} more when the game goes long.`, early: (c: string, d: string) => `${c} wins ${d} more when the game ends early.`, flat: (c: string) => `${c} wins about as often whatever the length.`,
  noLength: "Not enough short and long games yet.",
  gamesN: (n: string) => `${n} games`,
  profile: "Character", profileSub: "Our rating out of 5, from the champion's kit",
  pEarly: "Early game", pKill: "Kill threat", pLate: "Late game",
  souls: "Dragon souls", soulsSub: "Win rate when your team takes the soul",
  soul: { cloud: "Cloud", mountain: "Mountain", infernal: "Infernal", ocean: "Ocean", hextech: "Hextech", chemtech: "Chemtech" } as Record<Soul, string>,
  bestSoul: (c: string, names: React.ReactNode, many: boolean): React.ReactNode => <>{c} wins the most with the {names} soul{many ? "s" : ""}</>,
  and: " and ",
}, {
  fr: {
    title: "Statistiques", sub: (r) => `${r} · high elo`,
    length: "Selon la durée de la partie", lengthSub: "Taux de victoire quand la partie finit tôt, et quand elle s'éternise",
    short: () => "Parties courtes", shortSub: (m) => `moins de ${m} min`, long: () => "Parties longues", longSub: (m) => `plus de ${m} min`,
    late: (c, d) => `${c} gagne ${d} de plus quand la partie dure.`, early: (c, d) => `${c} gagne ${d} de plus quand la partie finit tôt.`, flat: (c) => `${c} gagne à peu près autant quelle que soit la durée.`,
    noLength: "Pas encore assez de parties courtes et longues.",
    gamesN: (n) => `${n} parties`,
    profile: "Caractère", profileSub: "Notre note sur 5, d'après le kit du champion",
    pEarly: "Début de partie", pKill: "Potentiel de kill", pLate: "Fin de partie",
    souls: "Âmes de dragon", soulsSub: "Taux de victoire quand ton équipe prend l'âme",
    soul: { cloud: "Nuage", mountain: "Montagne", infernal: "Infernal", ocean: "Océan", hextech: "Hextech", chemtech: "Chemtech" },
    bestSoul: (c, names, many) => <>{c} gagne le plus avec {many ? "les âmes" : "l'âme"} {names}</>,
    and: " et ",
  },
});

/** One block: a small-capitals title with its explanation on the same line (and its verdict at the end of it), then the chart. */
function Block({ title, sub, aside, children, className = "" }: { title: string; sub: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`cs-block ${className}`}>
      {aside ? <div className="cs-head"><h3>{title}<small>{sub}</small></h3><p className="cs-aside">{aside}</p></div> : <h3>{title}<small>{sub}</small></h3>}
      {children}
    </div>
  );
}

/** A 1-to-5 rating as five pips. */
function Pips({ label, n }: { label: string; n: number }) {
  return (
    <li>
      <span>{label}</span>
      <span className="cs-pips" role="img" aria-label={`${n} / 5`}>{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= n ? "is-on" : ""} />)}</span>
      <b>{n}<small>/5</small></b>
    </li>
  );
}

export function ChampionStats({ championId, role, lang }: { championId: string; role: Role; lang: Lang }) {
  const t = T[lang], f = fmt(lang), ROLE = COMMON[lang].roles;
  const champ = championById(championId);

  // Short against long games (all roles together): shown only with 100 games on each side.
  const len = champ ? LENGTH.champions[champ.key] : undefined;
  const length = len && len.short != null && len.long != null && len.shortGames >= 100 && len.longGames >= 100 ? { short: len.short, long: len.long, sg: len.shortGames, lg: len.longGames } : null;
  const gap = length ? length.long - length.short : 0;
  const lenScale = length ? Math.max(0.06, Math.abs(length.short - 0.5), Math.abs(length.long - 0.5)) : 0.06;
  const sh = sheet(championId, lang);

  // Dragon souls with enough games, best first; the block needs at least three of them.
  const soulData = (SOUL_DATA as { champions: Record<string, Partial<Record<Soul, { games: number; winRate: number }>>> }).champions[championId] ?? {};
  const souls = (Object.keys(SOULS) as Soul[]).flatMap((k) => { const x = soulData[k]; return x && x.games >= SOUL_MIN ? [{ k, ...x }] : []; }).sort((a, b) => b.winRate - a.winRate);
  // The best soul, or every soul tied with it once rounded to the tenth of a percent shown.
  const best = souls.filter((x) => souls.length && Math.round(x.winRate * 1000) === Math.round(souls[0].winRate * 1000));

  return (
    <section id="stats" className="card cs scroll-mt-20 p-4 sm:p-6">
      <h2 className="hud"><span className="hud-n auto" />{t.title}<span className="text-xs font-normal text-mute">{t.sub(ROLE[role])}</span></h2>

      <div className="cs-duo">
        <Block title={t.length} sub={t.lengthSub}>
          {!length ? <p className="cs-none">{t.noLength}</p> : (
            <>
              <ul className="cs-length">
                {([[t.short(0), t.shortSub(LENGTH.short), length.short, length.sg], [t.long(0), t.longSub(LENGTH.long), length.long, length.lg]] as const).map(([name, sub, wr, g]) => (
                  <li key={name} title={t.gamesN(f.n(g))}>
                    <span className="cs-length-name">{name}<small>{sub}</small></span>
                    <span aria-hidden className="cs-div"><i style={wr >= 0.5 ? { left: "calc(50% + 1px)", width: `${Math.min(50, (Math.abs(wr - 0.5) / lenScale) * 50)}%`, background: UP } : { right: "calc(50% + 1px)", width: `${Math.min(50, (Math.abs(wr - 0.5) / lenScale) * 50)}%`, background: DOWN }} /></span>
                    <b style={{ color: wr >= 0.5 ? UP : DOWN }}>{f.pct(wr)}</b>
                  </li>
                ))}
              </ul>
              <p className="cs-say">{Math.abs(gap) < 0.01 ? t.flat(champ?.name ?? "") : gap > 0 ? t.late(champ?.name ?? "", `${f.n(Math.round(gap * 1000) / 10)} pt`) : t.early(champ?.name ?? "", `${f.n(Math.round(-gap * 1000) / 10)} pt`)}</p>
            </>
          )}
        </Block>
        {sh && (
          <Block title={t.profile} sub={t.profileSub}>
            <ul className="cs-profile"><Pips label={t.pEarly} n={sh.early} /><Pips label={t.pKill} n={sh.kill} /><Pips label={t.pLate} n={sh.scaling} /></ul>
          </Block>
        )}
      </div>

      {souls.length >= 3 && (
        <Block title={t.souls} sub={t.soulsSub} className="cs-wide" aside={t.bestSoul(champ?.name ?? "", best.map((x, i) => (
          <Fragment key={x.k}>{i > 0 && (i === best.length - 1 ? t.and : ", ")}<b style={{ color: SOULS[x.k] }}>{t.soul[x.k]}</b></Fragment>
        )), best.length > 1)}>
          <ul className="cs-souls">
            {souls.map((x) => (
              <li key={x.k} className={best.includes(x) ? "is-best" : undefined} style={{ "--s": SOULS[x.k] } as React.CSSProperties} title={t.gamesN(f.n(x.games))}>
                <img src={`/objectives/souls/dragon-${x.k}.png?v=${SOUL_ART}`} alt="" width={64} height={64} />
                <span className="cs-soul-name">{t.soul[x.k]}</span>
                <b>{f.pct(x.winRate)}</b>
                <small>{t.gamesN(f.n(x.games))}</small>
              </li>
            ))}
          </ul>
        </Block>
      )}

    </section>
  );
}
