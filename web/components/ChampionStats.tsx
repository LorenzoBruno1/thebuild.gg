import SCALING from "@/data/scaling.json";
import SOUL_DATA from "@/data/souls.json";
import { championById, sheet } from "@/lib/dd";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import type { RealRole } from "@/lib/plan";
import type { Role } from "@/lib/recommend";

/**
 * A champion's figures at the bottom of its page, all from our own high-elo games (the headline numbers are already at the
 * top of the page, so they are not repeated here): how it does in short and long games, its character (early game, kill threat, late game) and the minute each purchase lands.
 * Lane matchups, roles and most bought items are left out: the champion's own pages (counters, role bar) already show them.
 * No boxes inside the card: blocks sit under hairlines. Colours: above 50% blue, below 50% rose (dataviz palette, checked on
 * the dark surface), the champion's own marks in the accent green; the numbers are always written next to the marks.
 */
const UP = "#86b9e8", DOWN = "#e8877c";

/**
 * Dragon souls, in the order the game lists them, each with the colour of its icon (public/objectives/souls, from the
 * game's minimap icons). The figures come from data/souls.json (souls.py, all roles together like the game length block):
 * games where the champion's team took that soul, and the share of them it won.
 */
const SOULS = { cloud: "#a9d4f5", mountain: "#c9a184", infernal: "#f0843c", ocean: "#72d3c2", hextech: "#74bfe6", chemtech: "#a6d14b" } as const;
type Soul = keyof typeof SOULS;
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
  tempo: "Buying pace", tempoSub: "Average minute each purchase is finished",
  back: "First back", boots: "Boots", item: (n: number) => `Item ${n}`, min: "min",
  souls: "Dragon souls", soulsSub: "Win rate when your team takes the soul",
  soul: { cloud: "Cloud", mountain: "Mountain", infernal: "Infernal", ocean: "Ocean", hextech: "Hextech", chemtech: "Chemtech" } as Record<Soul, string>,
  bestSoul: (c: string, s: string) => `${c} wins the most with the ${s} soul.`,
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
    tempo: "Rythme d'achat", tempoSub: "Minute moyenne à laquelle chaque achat est terminé",
    back: "Premier retour", boots: "Bottes", item: (n) => `Objet ${n}`, min: "min",
    souls: "Âmes de dragon", soulsSub: "Taux de victoire quand ton équipe prend l'âme",
    soul: { cloud: "Nuage", mountain: "Montagne", infernal: "Infernal", ocean: "Océan", hextech: "Hextech", chemtech: "Chemtech" },
    bestSoul: (c, s) => `${c} gagne le plus avec l'âme ${s}.`,
  },
});

/** One block: a small-capitals title with its explanation on the same line, then the chart. */
function Block({ title, sub, children, className = "" }: { title: string; sub: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`cs-block ${className}`}>
      <h3>{title}<small>{sub}</small></h3>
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

export function ChampionStats({ championId, role, data, lang }: { championId: string; role: Role; data: RealRole; lang: Lang }) {
  const t = T[lang], f = fmt(lang), ROLE = COMMON[lang].roles;
  const champ = championById(championId);

  // Short against long games (all roles together): shown only with 100 games on each side.
  const len = champ ? LENGTH.champions[champ.key] : undefined;
  const length = len && len.short != null && len.long != null && len.shortGames >= 100 && len.longGames >= 100 ? { short: len.short, long: len.long, sg: len.shortGames, lg: len.longGames } : null;
  const gap = length ? length.long - length.short : 0;
  const lenScale = length ? Math.max(0.06, Math.abs(length.short - 0.5), Math.abs(length.long - 0.5)) : 0.06;
  const sh = sheet(championId, lang);

  // The minute each purchase lands: first back, boots, then each finished item.
  const back = data.firstBack?.even?.minute;
  const stops = [
    ...(back ? [{ k: "back", label: t.back, at: back, up: true }] : []),
    ...(data.bootsAt ? [{ k: "boots", label: t.boots, at: data.bootsAt, up: true }] : []),
    ...(data.pace ?? []).slice(0, 6).map((at, i) => ({ k: `i${i}`, label: t.item(i + 1), at, up: false })),
  ];
  const end = Math.max(30, Math.ceil(Math.max(...stops.map((x) => x.at), 0) / 5) * 5 + 2);

  // Dragon souls with enough games, best first; the block needs at least three of them.
  const soulData = (SOUL_DATA as { champions: Record<string, Partial<Record<Soul, { games: number; winRate: number }>>> }).champions[championId] ?? {};
  const souls = (Object.keys(SOULS) as Soul[]).flatMap((k) => { const x = soulData[k]; return x && x.games >= SOUL_MIN ? [{ k, ...x }] : []; }).sort((a, b) => b.winRate - a.winRate);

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

      {stops.length >= 3 && (
        <Block title={t.tempo} sub={t.tempoSub} className="cs-wide">
          <div className="cs-tempo" role="img" aria-label={stops.map((x) => `${x.label} ${f.n(x.at)} ${t.min}`).join(", ")}>
            <span className="cs-tempo-line" />
            {[0, 10, 20, 30, 40].filter((m) => m <= end).map((m) => <span key={m} className="cs-tempo-tick" style={{ left: `${(m / end) * 100}%` }}>{m} {t.min}</span>)}
            {stops.map((x) => (
              <span key={x.k} className={`cs-stop ${x.up ? "is-up" : ""}`} style={{ left: `${(x.at / end) * 100}%` }}>
                <b>{f.n(Math.round(x.at * 10) / 10)}</b><small>{x.label}</small>
              </span>
            ))}
          </div>
        </Block>
      )}

      {souls.length >= 3 && (
        <Block title={t.souls} sub={t.soulsSub} className="cs-wide">
          <ul className="cs-souls">
            {souls.map((x) => (
              <li key={x.k} style={{ "--s": SOULS[x.k] } as React.CSSProperties} title={t.gamesN(f.n(x.games))}>
                <img src={`/objectives/souls/${x.k}.png`} alt="" width={34} height={34} />
                <span className="cs-soul-name">{t.soul[x.k]}</span>
                <b>{f.pct(x.winRate)}</b>
                <small>{t.gamesN(f.n(x.games))}</small>
              </li>
            ))}
          </ul>
          <p className="cs-say">{t.bestSoul(champ?.name ?? "", t.soul[souls[0].k])}</p>
        </Block>
      )}

    </section>
  );
}
