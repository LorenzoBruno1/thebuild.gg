import Link from "next/link";
import SCALING from "@/data/scaling.json";
import { championById, championByKey, sheet } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import type { RealRole } from "@/lib/plan";
import type { Role } from "@/lib/recommend";
import { Icon } from "./Icon";

/**
 * A champion's figures at the bottom of its page, all from our own high-elo games (the headline numbers are already at the
 * top of the page, so they are not repeated here): how it does in short and long games, its character (early game, kill threat, late game), the minute each purchase lands,
 * its easiest and hardest lane opponents, the roles it is played in and the items it finishes most.
 * No boxes inside the card: blocks sit under hairlines. Colours: above 50% blue, below 50% rose (dataviz palette, checked on
 * the dark surface), the champion's own marks in the accent green; the numbers are always written next to the marks.
 */
const UP = "#86b9e8", DOWN = "#e8877c";
const LENGTH = SCALING as unknown as { short: number; long: number; champions: Record<string, { short: number | null; long: number | null; shortGames: number; longGames: number }> };

const T = dict({
  title: "Statistics", sub: (r: string) => `${r} · high elo`,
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

export function ChampionStats({ championId, role, data, roles, lang }: {
  championId: string; role: Role; data: RealRole; roles: Partial<Record<Role, { games: number; winRate: number }>>; lang: Lang;
}) {
  const t = T[lang], f = fmt(lang), ROLE = COMMON[lang].roles;
  const wrTone = (wr: number) => (wr >= 0.5 ? "text-ally" : "text-enemy");
  const champ = championById(championId);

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
