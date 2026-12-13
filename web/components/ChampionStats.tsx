import Link from "next/link";
import { championByKey } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import type { RealRole } from "@/lib/plan";
import type { Role } from "@/lib/recommend";
import { Icon } from "./Icon";

/**
 * Charts at the bottom of a champion page, all from our own high-elo games:
 * where the champion sits in its role (pick rate x win rate), its best and worst lane matchups,
 * the roles it is played in and its most bought items.
 * Colours: above 50% blue, below 50% rose (checked with the dataviz palette validator on the dark surface),
 * everything else neutral; the numbers are always written next to the marks.
 */
const UP = "#86b9e8", DOWN = "#e8877c", NEUTRAL = "rgb(255 255 255 / 0.3)";

const T = dict({
  title: "Statistics", sub: (r: string) => `${r} · high elo`,
  place: "Place in the role", placeSub: (n: number, r: string) => `${n} ${r} champions: how often picked, how often it wins`,
  pick: "Pick rate", win: "Win rate", avg: "50%",
  matchups: "Lane matchups", matchupsSub: "Win rate against the lane opponents met most often", best: "Easiest", worst: "Hardest",
  games: (n: string) => `${n} games`, noMatchups: "Not enough games per opponent yet.",
  roles: "Roles played", rolesSub: "Share of this champion's games in each role",
  items: "Most bought items", itemsSub: "Share of games where the item is finished, and the win rate with it",
}, {
  fr: {
    title: "Statistiques", sub: (r) => `${r} · high elo`,
    place: "Place dans le rôle", placeSub: (n, r) => `${n} champions ${r} : à quel point ils sont joués, à quel point ils gagnent`,
    pick: "Pick rate", win: "Taux de victoire", avg: "50 %",
    matchups: "Matchups de lane", matchupsSub: "Taux de victoire contre les adversaires de lane les plus croisés", best: "Les plus faciles", worst: "Les plus durs",
    games: (n) => `${n} parties`, noMatchups: "Pas encore assez de parties par adversaire.",
    roles: "Rôles joués", rolesSub: "Part des parties de ce champion dans chaque rôle",
    items: "Objets les plus achetés", itemsSub: "Part des parties où l'objet est terminé, et taux de victoire avec",
  },
});

function Card({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.07] sm:p-5">
      <h3 className="font-display text-base font-bold tracking-tight">{title}</h3>
      <p className="mt-0.5 text-xs text-mute">{sub}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export type RolePoint = { id: string; name: string; wr: number; pr: number };

/** Pick rate (x) against win rate (y) for every champion of the role; this one is the lit dot. */
function Scatter({ points, me, lang }: { points: RolePoint[]; me: string; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  const W = 560, H = 300, L = 44, R = 16, TOP = 14, B = 34;
  const maxPr = Math.max(...points.map((p) => p.pr)) * 1.08;
  const lo = Math.min(0.46, ...points.map((p) => p.wr)) - 0.005, hi = Math.max(0.54, ...points.map((p) => p.wr)) + 0.005;
  const x = (v: number) => L + (v / maxPr) * (W - L - R), y = (v: number) => TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP - B);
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
          <circle cx={x(mine.pr)} cy={y(mine.wr)} r="8" fill={mine.wr >= 0.5 ? UP : DOWN} stroke="#151a17" strokeWidth="2">
            <title>{`${mine.name} · ${f.pct(mine.wr)} · ${t.pick} ${f.pct(mine.pr)}`}</title>
          </circle>
          <text x={x(mine.pr) + (x(mine.pr) > W - 150 ? -13 : 13)} y={y(mine.wr) + 4} textAnchor={x(mine.pr) > W - 150 ? "end" : "start"} fontSize="13" fontWeight="700" fill="var(--color-ink)"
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
      <Link href={`/build/${id}`} title={`${name} · ${f.pct(wr)} · ${t.games(f.n(games))}`} className="group grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_3.2rem] items-center gap-3 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/[0.05]">
        <span className="flex min-w-0 items-center gap-2">
          <Icon kind="champion" id={id} alt="" size={24} className="rounded-md ring-1 ring-white/10" />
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
    <li className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_3rem_3.6rem] items-center gap-3 px-1.5 py-1">
      <span className="flex min-w-0 items-center gap-2">{icon}<span className="truncate text-sm font-semibold">{name}</span></span>
      <span aria-hidden className="block h-3 overflow-hidden rounded-[4px] bg-white/[0.05]"><span className="block h-full rounded-[4px] bg-accent" style={{ width: `${Math.max(2, max * 100)}%` }} /></span>
      <span className="text-right text-sm font-semibold tabular-nums">{share}</span>
      <span className={`text-right text-xs tabular-nums ${tone ?? "text-mute"}`}>{extra}</span>
    </li>
  );
}

export function ChampionStats({ championId, role, data, roles, points, lang }: {
  championId: string; role: Role; data: RealRole; roles: Partial<Record<Role, { games: number; winRate: number }>>; points: RolePoint[]; lang: Lang;
}) {
  const t = T[lang], f = fmt(lang), ROLE = COMMON[lang].roles;
  const wrTone = (wr: number) => (wr >= 0.5 ? "text-ally" : "text-enemy");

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

  return (
    <section id="stats" className="card scroll-mt-20 p-4 sm:p-6">
      <h2 className="hud"><span className="hud-n auto" />{t.title}<span className="text-xs font-normal text-mute">{t.sub(ROLE[role])}</span></h2>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {points.length >= 8 && (
          <Card title={t.place} sub={t.placeSub(points.length, ROLE[role])}><Scatter points={points} me={championId} lang={lang} /></Card>
        )}
        <Card title={t.matchups} sub={t.matchupsSub}>
          {n === 0 ? <p className="text-sm text-mute">{t.noMatchups}</p> : (
            <div className="grid gap-4">
              {([[t.best, best], [t.worst, worst]] as const).map(([label, list]) => (
                <div key={label}>
                  <p className="cap mb-1 px-1.5 text-[10px] font-bold text-mute">{label}</p>
                  <ul>{list.map((m) => <MatchRow key={m.id} {...m} scale={scale} lang={lang} />)}</ul>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title={t.roles} sub={t.rolesSub}>
          <ul>
            {roleRows.map(([r, v]) => (
              <ShareRow key={r} name={ROLE[r]} share={f.pct(v.games / total, 0)} max={v.games / total} extra={f.pct(v.winRate)} tone={wrTone(v.winRate)}
                // eslint-disable-next-line @next/next/no-img-element
                icon={<img src={`/dd/position/${r}.svg`} alt="" width={18} height={18} className="size-[18px] shrink-0 opacity-80" />} />
            ))}
          </ul>
        </Card>
        <Card title={t.items} sub={t.itemsSub}>
          <ul>
            {items.map((i) => (
              <ShareRow key={i.item} name={itemText(i.item, lang)?.name ?? String(i.item)} share={f.pct(i.share, 0)} max={i.share / topShare} extra={f.pct(i.winRate)} tone={wrTone(i.winRate)}
                icon={<Link href={`/item/${i.item}`} className="item-link rounded-md"><Icon kind="item" id={i.item} alt="" size={24} className="rounded-md ring-1 ring-white/10" /></Link>} />
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}
