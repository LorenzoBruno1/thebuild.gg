import Link from "next/link";
import SCALING from "@/data/scaling.json";
import { championById, championByKey, sheet } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import type { RealRole } from "@/lib/plan";
import type { Role } from "@/lib/recommend";
import { tierlist } from "@/lib/tierlist";
import { Icon } from "./Icon";
import { TierBadge } from "./TierBadge";

/**
 * A champion's figures at the bottom of its page, all from our own high-elo games, in the order other stat sites give them:
 * the headline numbers (win rate, pick rate, games, rank and tier in the role), where it sits among the role's champions,
 * how it does in short and long games, its character (early game, kill threat, late game), the minute each purchase lands,
 * its easiest and hardest lane opponents, the roles it is played in and the items it finishes most.
 * No boxes inside the card: blocks sit under hairlines. Colours: above 50% blue, below 50% rose (dataviz palette, checked on
 * the dark surface), the champion's own marks in the accent green; the numbers are always written next to the marks.
 */
const UP = "#86b9e8", DOWN = "#e8877c", NEUTRAL = "rgb(255 255 255 / 0.26)", ME = "var(--color-accent)";
const LENGTH = SCALING as unknown as { short: number; long: number; champions: Record<string, { short: number | null; long: number | null; shortGames: number; longGames: number }> };

const T = dict({
  title: "Statistics", sub: (r: string) => `${r} · high elo`,
  win: "Win rate", pick: "Pick rate", games: "Games", rank: "Rank in the role", tier: "Tier",
  vs50: (d: string) => `${d} against 50%`, ofGames: (r: string) => `of ${r} games`, onPatch: "on this patch", outOf: (n: number, r: string) => `of ${n} ${r} champions`, ourList: "our list",
  nth: (n: number) => `#${n}`,
  place: "Place in the role", placeSub: (n: number, r: string) => `${n} ${r} champions: how often picked, how often it wins`,
  length: "By game length", lengthSub: "Win rate when the game ends early, and when it drags on",
  short: (m: number) => `Short games`, shortSub: (m: number) => `under ${m} min`, long: (m: number) => `Long games`, longSub: (m: number) => `over ${m} min`,
  late: (c: string, d: string) => `${c} wins ${d} more when the game goes long.`, early: (c: string, d: string) => `${c} wins ${d} more when the game ends early.`, flat: (c: string) => `${c} wins about as often whatever the length.`,
  noLength: "Not enough short and long games yet.",
  profile: "Character", profileSub: "Our rating out of 5, from the champion's kit",
  pEarly: "Early game", pKill: "Kill threat", pLate: "Late game",
  tempo: "Buying pace", tempoSub: "Average minute each purchase is finished",
  back: "First back", boots: "Boots", item: (n: number) => `Item ${n}`, min: "min",
  matchups: "Lane matchups", matchupsSub: "Win rate against the lane opponents met most often", best: "Easiest", worst: "Hardest",
  gamesN: (n: string) => `${n} games`, noMatchups: "Not enough games per opponent yet.",
  roles: "Roles played", rolesSub: "Share of this champion's games in each role, and the win rate there",
  items: "Most bought items", itemsSub: "Share of games where the item is finished, and the win rate with it",
}, {
  fr: {
    title: "Statistiques", sub: (r) => `${r} · high elo`,
    win: "Taux de victoire", pick: "Pick rate", games: "Parties", rank: "Rang dans le rôle", tier: "Tier",
    vs50: (d) => `${d} par rapport à 50 %`, ofGames: (r) => `des parties en ${r}`, onPatch: "sur ce patch", outOf: (n, r) => `sur ${n} champions ${r}`, ourList: "notre classement",
    nth: (n) => (n === 1 ? "1er" : `${n}e`),
    place: "Place dans le rôle", placeSub: (n, r) => `${n} champions ${r} : à quel point ils sont joués, à quel point ils gagnent`,
    length: "Selon la durée de la partie", lengthSub: "Taux de victoire quand la partie finit tôt, et quand elle s'éternise",
    short: () => "Parties courtes", shortSub: (m) => `moins de ${m} min`, long: () => "Parties longues", longSub: (m) => `plus de ${m} min`,
    late: (c, d) => `${c} gagne ${d} de plus quand la partie dure.`, early: (c, d) => `${c} gagne ${d} de plus quand la partie finit tôt.`, flat: (c) => `${c} gagne à peu près autant quelle que soit la durée.`,
    noLength: "Pas encore assez de parties courtes et longues.",
    profile: "Caractère", profileSub: "Notre note sur 5, d'après le kit du champion",
    pEarly: "Début de partie", pKill: "Potentiel de kill", pLate: "Fin de partie",
    tempo: "Rythme d'achat", tempoSub: "Minute moyenne à laquelle chaque achat est terminé",
    back: "Premier retour", boots: "Bottes", item: (n) => `Objet ${n}`, min: "min",
    matchups: "Matchups de lane", matchupsSub: "Taux de victoire contre les adversaires de lane les plus croisés", best: "Les plus faciles", worst: "Les plus durs",
    gamesN: (n) => `${n} parties`, noMatchups: "Pas encore assez de parties par adversaire.",
    roles: "Rôles joués", rolesSub: "Part des parties de ce champion dans chaque rôle, et taux de victoire",
    items: "Objets les plus achetés", itemsSub: "Part des parties où l'objet est terminé, et taux de victoire avec",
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

export type RolePoint = { id: string; name: string; wr: number; pr: number };

/** Pick rate (x) against win rate (y) for every champion of the role; this one is the lit dot. */
function Scatter({ points, me, lang }: { points: RolePoint[]; me: string; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  const W = 560, H = 300, L = 44, R = 16, TOP = 14, B = 34;
  const maxPr = Math.max(...points.map((p) => p.pr)) * 1.08;
  // A champion far below the pack (a handful of games) would flatten everyone else: the scale stops at 44% and such a dot sits on the floor.
  const lo = Math.max(0.44, Math.min(0.46, ...points.map((p) => p.wr)) - 0.005), hi = Math.min(0.6, Math.max(0.54, ...points.map((p) => p.wr)) + 0.005);
  const x = (v: number) => L + (v / maxPr) * (W - L - R), y = (v: number) => TOP + (1 - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (H - TOP - B);
  const yt = [0.46, 0.48, 0.5, 0.52, 0.54, 0.56, 0.58].filter((v) => v >= lo && v <= hi);
  const xt = [0.25, 0.5, 0.75, 1].map((k) => k * maxPr / 1.08);
  const mine = points.find((p) => p.id === me);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={t.place}>
      {yt.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0.5 ? "rgb(255 255 255 / 0.28)" : "rgb(255 255 255 / 0.07)"} strokeDasharray={v === 0.5 ? "4 4" : undefined} />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-mute)">{f.pct(v, 0)}</text>
        </g>
      ))}
      {xt.map((v) => <text key={v} x={x(v)} y={H - B + 16} textAnchor="middle" fontSize="11" fill="var(--color-mute)">{f.pct(v, 1)}</text>)}
      <text x={W - R} y={H - 4} textAnchor="end" fontSize="11" fill="var(--color-mute)">{t.pick} →</text>
      <text x={L} y={10} fontSize="11" fill="var(--color-mute)">↑ {t.win}</text>
      {points.filter((p) => p.id !== me).map((p) => (
        <circle key={p.id} cx={x(p.pr)} cy={y(p.wr)} r="4.5" fill={NEUTRAL}>
          <title>{`${p.name} · ${f.pct(p.wr)} · ${t.pick} ${f.pct(p.pr)}`}</title>
        </circle>
      ))}
      {mine && (
        <g>
          <circle cx={x(mine.pr)} cy={y(mine.wr)} r="15" fill={ME} opacity="0.18" />
          <circle cx={x(mine.pr)} cy={y(mine.wr)} r="8" fill={ME} stroke="#151a17" strokeWidth="2">
            <title>{`${mine.name} · ${f.pct(mine.wr)} · ${t.pick} ${f.pct(mine.pr)}`}</title>
          </circle>
          <text x={x(mine.pr) + (x(mine.pr) > W - 150 ? -20 : 20)} y={y(mine.wr) + 4} textAnchor={x(mine.pr) > W - 150 ? "end" : "start"} fontSize="13" fontWeight="700" fill="var(--color-ink)"
            stroke="#151a17" strokeWidth="3" paintOrder="stroke">{mine.name} · {f.pct(mine.wr)}</text>
        </g>
      )}
    </svg>
  );
}

/** One row of a diverging bar: the bar grows right of the 50% line when the champion wins the lane, left when it loses. */
function MatchRow({ id, name, wr, games, scale, lang }: { id: string; name: string; wr: number; games: number; scale: number; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  const w = Math.min(50, (Math.abs(wr - 0.5) / scale) * 50);
  return (
    <li>
      <Link href={`/build/${id}`} title={`${name} · ${f.pct(wr)} · ${t.gamesN(f.n(games))}`} className="cs-match">
        <span className="flex min-w-0 items-center gap-2">
          <Icon kind="champion" id={id} alt="" size={30} className="rounded-lg ring-1 ring-white/10" />
          <span className="truncate text-sm font-semibold transition-colors group-hover:text-accent">{name}</span>
        </span>
        <span aria-hidden className="relative block h-3">
          <span className="absolute inset-y-[-3px] left-1/2 w-px bg-white/25" />
          <span className="absolute inset-y-0 rounded-[4px]" style={wr >= 0.5 ? { left: "calc(50% + 1px)", width: `${w}%`, background: UP } : { right: "calc(50% + 1px)", width: `${w}%`, background: DOWN }} />
        </span>
        <span className="text-right text-sm font-semibold tabular-nums">{f.pct(wr, 0)}</span>
      </Link>
    </li>
  );
}

/** A ranked bar: label, a single-colour bar for the share, the share and an extra number in text. */
function ShareRow({ icon, name, share, max, extra, tone }: { icon: React.ReactNode; name: string; share: string; max: number; extra: string; tone?: string }) {
  return (
    <li className="cs-share">
      <span className="flex min-w-0 items-center gap-2">{icon}<span className="truncate text-sm font-semibold">{name}</span></span>
      <span aria-hidden className="block h-3 overflow-hidden rounded-[4px] bg-white/[0.05]"><span className="block h-full rounded-[4px] bg-accent" style={{ width: `${Math.max(2, max * 100)}%` }} /></span>
      <span className="text-right text-sm font-semibold tabular-nums">{share}</span>
      <span className={`text-right text-xs tabular-nums ${tone ?? "text-mute"}`}>{extra}</span>
    </li>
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

export function ChampionStats({ championId, role, data, roles, points, lang }: {
  championId: string; role: Role; data: RealRole; roles: Partial<Record<Role, { games: number; winRate: number }>>; points: RolePoint[]; lang: Lang;
}) {
  const t = T[lang], f = fmt(lang), ROLE = COMMON[lang].roles;
  const wrTone = (wr: number) => (wr >= 0.5 ? "text-ally" : "text-enemy");
  const champ = championById(championId);
  const mine = roles[role], row = tierlist.rows.find((r) => r.id === championId && r.role === role);
  const pr = points.find((p) => p.id === championId)?.pr ?? data.pickRate;

  // Matchups: opponents met at least 30 times (20 when the champion is rare), five easiest and five hardest.
  const all = Object.entries(data.vs ?? {}).flatMap(([key, v]) => { const c = championByKey(key); return c ? [{ id: c.id, name: c.name, wr: v.winRate, games: v.games }] : []; });
  const enough = all.filter((m) => m.games >= 30).length >= 6 ? all.filter((m) => m.games >= 30) : all.filter((m) => m.games >= 20);
  const sorted = [...enough].sort((a, b) => b.wr - a.wr);
  const n = Math.min(5, Math.floor(sorted.length / 2));
  const best = sorted.slice(0, n), worst = sorted.slice(-n).reverse();
  const scale = Math.max(0.08, ...[...best, ...worst].map((m) => Math.abs(m.wr - 0.5)));

  const roleRows = (Object.entries(roles) as [Role, { games: number; winRate: number }][]).sort((a, b) => b[1].games - a[1].games);
  const total = roleRows.reduce((s, [, r]) => s + r.games, 0) || 1;
  const items = [...(data.items ?? [])].sort((a, b) => b.share - a.share).slice(0, 7);
  const topShare = Math.max(...items.map((i) => i.share), 0.01);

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
  const delta = mine ? mine.winRate - 0.5 : 0;

  return (
    <section id="stats" className="card cs scroll-mt-20 p-4 sm:p-6">
      <h2 className="hud"><span className="hud-n auto" />{t.title}<span className="text-xs font-normal text-mute">{t.sub(ROLE[role])}</span></h2>

      {mine && (
        <dl className="cs-top">
          <div><dt>{t.win}</dt><dd style={{ color: mine.winRate >= 0.5 ? UP : DOWN }}>{f.pct(mine.winRate)}</dd><small>{t.vs50(`${delta >= 0 ? "+" : "−"}${f.n(Math.round(Math.abs(delta) * 1000) / 10)} pt`)}</small></div>
          <div><dt>{t.pick}</dt><dd>{f.pct(pr)}</dd><small>{t.ofGames(ROLE[role])}</small></div>
          <div><dt>{t.games}</dt><dd>{f.n(mine.games)}</dd><small>{t.onPatch}</small></div>
          {row && <div><dt>{t.rank}</dt><dd>{t.nth(row.rank)}</dd><small>{t.outOf(points.length, ROLE[role])}</small></div>}
          {row && <div><dt>{t.tier}</dt><dd className="cs-tier"><TierBadge tier={row.tier} size={38} /></dd><small>{t.ourList}</small></div>}
        </dl>
      )}

      <div className="cs-duo">
        {points.length >= 8 && (
          <Block title={t.place} sub={t.placeSub(points.length, ROLE[role])}><Scatter points={points} me={championId} lang={lang} /></Block>
        )}
        <div className="cs-stack">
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

      <div className="cs-duo">
        <Block title={t.matchups} sub={t.matchupsSub}>
          {n === 0 ? <p className="cs-none">{t.noMatchups}</p> : (
            <div className="cs-matches">
              {([[t.best, best], [t.worst, worst]] as const).map(([label, list]) => (
                <div key={label}>
                  <p className="cs-cap">{label}</p>
                  <ul>{list.map((m) => <MatchRow key={m.id} {...m} scale={scale} lang={lang} />)}</ul>
                </div>
              ))}
            </div>
          )}
        </Block>
        <div className="cs-stack">
          <Block title={t.roles} sub={t.rolesSub}>
            <ul>
              {roleRows.map(([r, v]) => (
                <ShareRow key={r} name={ROLE[r]} share={f.pct(v.games / total, 0)} max={v.games / total} extra={f.pct(v.winRate)} tone={wrTone(v.winRate)}
                  // eslint-disable-next-line @next/next/no-img-element
                  icon={<img src={`/dd/position/${r}.svg`} alt="" width={18} height={18} className="size-[18px] shrink-0 opacity-80" />} />
              ))}
            </ul>
          </Block>
          <Block title={t.items} sub={t.itemsSub}>
            <ul>
              {items.map((i) => (
                <ShareRow key={i.item} name={itemText(i.item, lang)?.name ?? String(i.item)} share={f.pct(i.share, 0)} max={i.share / topShare} extra={f.pct(i.winRate)} tone={wrTone(i.winRate)}
                  icon={<Link href={`/item/${i.item}`} className="item-link rounded-md"><Icon kind="item" id={i.item} alt="" size={26} className="rounded-md ring-1 ring-white/10" /></Link>} />
              ))}
            </ul>
          </Block>
        </div>
      </div>
    </section>
  );
}
