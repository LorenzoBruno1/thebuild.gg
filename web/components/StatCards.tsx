"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The three scored cards of a game (combat, vision, economy or utility), measured against what the reader picks: the
 * players of a rank at the same position (data/benchmarks) or the nine other players of the game. Starts on the
 * player's own rank. Hovering (or tapping) a stat opens the detail: the rank's weaker quarter, average and best
 * quarter, the player's value, and how many of those players they did better than.
 *
 * Each stat: its name and value, and one thin line of the compared players from the weakest (left) to the best
 * (right), filled up to the player's mark and coloured by the quarter they land in.
 */
export const RANKS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"] as const;
const COLOR: Record<string, string> = { IRON: "#8a8784", BRONZE: "#c98a5c", SILVER: "#e4e7ec", GOLD: "#f2c94c", PLATINUM: "#2fb3de", EMERALD: "#3ed083", DIAMOND: "#86b1ff", game: "#b5d6a7" };

/** The mascot peeking over the cards. Under the pointer it wriggles, but only while its head is out: hidden, it stays still. */
function Peek() {
  const box = useRef<HTMLSpanElement>(null), inner = useRef<HTMLSpanElement>(null);
  const [wriggle, setWriggle] = useState(false);
  const over = useRef(false), timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  // Its head is out when the moving part sits near the top of its window.
  const check = () => {
    const a = box.current?.getBoundingClientRect(), b = inner.current?.getBoundingClientRect();
    setWriggle(over.current && !!a && !!b && b.top - a.top < 8);
  };
  return (
    <span className="gs-peek" aria-hidden ref={box} onMouseEnter={() => { over.current = true; check(); clearInterval(timer.current); timer.current = setInterval(check, 120); }} onMouseLeave={() => { over.current = false; clearInterval(timer.current); setWriggle(false); }}>
      <span className="gs-peek-in" ref={inner}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={`gs-peek-body${wriggle ? " is-wriggle" : ""}`} src="/mascot/poussin-serviette-256.webp" alt="" width={84} height={84} draggable={false} />
      </span>
    </span>
  );
}

export type Unit = "int" | "pct" | "sec" | "dec1";
export type StatIn = {
  label: string; value: string; unit: Unit;
  /** The player's value, in the units shown. */
  mine: number; low?: boolean;
  /** Each rank's percentiles (5, 10 … 95) at the player's position, in the units shown. */
  qs: Partial<Record<string, number[]>>;
  /** The ten players of the game, in the units shown. */
  game: { v: number; champ: string; me: boolean; ally: boolean }[];
};
export type CardIn = { title: string; art?: string; stats: StatIn[] };
type Lbl = { fr: boolean; role: string; vs: string; game: string; ranks: Record<string, string>; noteGame: string; noteRank: string };

/** Where a value stands among a rank's players, 0 to 100, from its percentiles. */
function rankStanding(v: number, qs: number[], low = false) {
  let p: number;
  if (v <= qs[0]) p = qs[0] > 0 ? (v / qs[0]) * 5 : 5;
  else if (v >= qs[qs.length - 1]) p = 97;
  else {
    const i = qs.findIndex((q) => q > v);
    const a = qs[i - 1], b = qs[i];
    p = 5 * i + (b > a ? ((v - a) / (b - a)) * 5 : 0);
  }
  p = Math.max(0, Math.min(100, p));
  return Math.round(low ? 100 - p : p);
}

/** What a stat is compared with: the reference values and where the player stands, whatever the comparison. */
function compare(s: StatIn, cmp: string) {
  if (cmp === "game") {
    const others = s.game.filter((g) => !g.me).map((g) => g.v).sort((a, b) => a - b);
    const avg = others.reduce((a, b) => a + b, 0) / Math.max(1, others.length);
    const better = others.filter((v) => (s.low ? v > s.mine : v < s.mine)).length;
    const place = s.game.filter((g) => !g.me && (s.low ? g.v < s.mine : g.v > s.mine)).length + 1;
    const worst = s.low ? others[others.length - 1] : others[0], best = s.low ? others[0] : others[others.length - 1];
    return { avg, weak: worst, strong: best, pct: Math.round((better / Math.max(1, others.length)) * 100), better, of: others.length, place };
  }
  const q = s.qs[cmp];
  if (!q) return null;
  // The weaker quarter and the best quarter: the 25th and 75th percentiles, swapped when fewer is better.
  return { avg: q[9], weak: s.low ? q[14] : q[4], strong: s.low ? q[4] : q[14], pct: rankStanding(s.mine, q, s.low), better: 0, of: 0, place: 0 };
}
/** The gap to the average player, as a share of the average: positive when better (fewer deaths too). */
const gapOf = (mine: number, avg: number, low?: boolean) => (avg > 0 ? ((low ? avg - mine : mine - avg) / avg) : mine > 0 ? 1 : 0);

const verdictOf = (s: number, fr: boolean) =>
  s >= 85 ? (fr ? "Exceptionnel" : "Outstanding") : s >= 65 ? (fr ? "Très bon" : "Great") : s >= 45 ? (fr ? "Correct" : "Fair") : (fr ? "À améliorer" : "To improve");
const toneOf = (s: number) => (s >= 85 ? "is-top" : s >= 65 ? "is-good" : s >= 45 ? "is-mid" : "is-low");
const crest = (r: string) => `/rank-mini/${r.toLowerCase()}.svg`;

function Arc({ score }: { score: number }) {
  const r = 52, c = 2 * Math.PI * r, len = c * 0.75;
  return (
    <svg viewBox="0 0 128 128" className="gs-arc" aria-hidden>
      <circle cx="64" cy="64" r={r} className="gs-arc-bg" strokeDasharray={`${len} ${c}`} transform="rotate(135 64 64)" />
      <circle cx="64" cy="64" r={r} className="gs-arc-fg" strokeDasharray={`${(len * score) / 100} ${c}`} transform="rotate(135 64 64)" />
    </svg>
  );
}

export function StatCards({ cards, start, L, children, peek = false }: { cards: CardIn[]; start: string; L: Lbl; children?: React.ReactNode; /** Show the mascot peeking over the cards. */ peek?: boolean }) {
  const has = RANKS.filter((r) => cards.some((c) => c.stats.some((s) => s.qs[r])));
  const [cmp, setCmp] = useState<string>(has.includes(start as (typeof RANKS)[number]) ? start : "game");
  const [open, setOpen] = useState(false);
  const fr = L.fr;
  const nf = new Intl.NumberFormat(fr ? "fr-FR" : "en-US");
  const fmt = (v: number, u: Unit) =>
    u === "pct" ? `${Math.round(v * 100)} %` : u === "sec" ? `${Math.round(v)} s` : u === "dec1" ? v.toFixed(1).replace(".", fr ? "," : ".") : nf.format(Math.round(v));
  const who = cmp === "game" ? L.game : L.ranks[cmp];

  return (
    <>
      <div className="sc-bar">
        {/* The comparison: a crest that opens into the row of every rank (and the game itself). */}
        <div className={`sc-pick${open ? " is-open" : ""}`}>
          <span className="sc-pick-lbl">{L.vs}</span>
          <button type="button" className="sc-cur" onClick={() => setOpen((o) => !o)} aria-expanded={open} style={{ "--c": COLOR[cmp] } as React.CSSProperties}>
            {cmp === "game" ? <TenDots /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={crest(cmp)} alt="" />}
            <b>{who}</b>
            <svg aria-hidden viewBox="0 0 10 6" width="9" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
          {open && (
            <div className="sc-row" role="listbox" aria-label={L.vs}>
              {[...has, "game"].map((r) => (
                <button key={r} type="button" role="option" aria-selected={r === cmp} className="sc-opt" style={{ "--c": COLOR[r] } as React.CSSProperties}
                  onClick={() => { setCmp(r); setOpen(false); }}>
                  {r === "game" ? <TenDots /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={crest(r)} alt="" />}
                  <span>{r === "game" ? L.game : L.ranks[r]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="gs-cards" style={{ "--rc": COLOR[cmp] } as React.CSSProperties}>
        {/* The mascot peeking over the top edge of the cards, at the right end; it ducks behind them now and then until only its towel shows. */}
        {peek && (
          <Peek />
        )}
        {cards.map((c) => {
          const rows = c.stats.map((s) => ({ s, r: compare(s, cmp) }));
          const score = Math.round(rows.reduce((a, x) => a + (x.r?.pct ?? 50), 0) / rows.length);
          return (
            <article key={c.title} className={`gs-card ${toneOf(score)}${c.art ? " has-art" : ""}`} style={c.art ? ({ "--art": `url(${c.art})` } as React.CSSProperties) : undefined}>
              <p className="gs-role">{L.role}</p>
              <div className="gs-gauge"><Arc score={score} /><b>{score}</b></div>
              <h3>{c.title}</h3>
              <p className="gs-verdict">{verdictOf(score, fr)}</p>
              <ul className="sc-list">
                {rows.map(({ s, r }) => r && (
                  <li key={s.label} tabIndex={0} className={`sc-stat ${zoneOf(r.pct)}`} style={{ "--p": `${Math.max(2, Math.min(98, r.pct))}%` } as React.CSSProperties}>
                    <Line s={s} />
                    <Detail s={s} r={r} who={who} cmp={cmp} fmt={fmt} L={L} />
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
        {children}
      </div>
      <p className="gs-note">{cmp === "game" ? L.noteGame : L.noteRank}</p>
    </>
  );
}

type R = NonNullable<ReturnType<typeof compare>>;

function TenDots() {
  return <svg aria-hidden viewBox="0 0 20 14" width="20" height="14" className="sc-ten-ico">{Array.from({ length: 10 }, (_, i) => <circle key={i} cx={2 + (i % 5) * 4} cy={i < 5 ? 3.5 : 10.5} r="1.6" fill="currentColor" opacity={i === 2 ? 1 : 0.5} />)}</svg>;
}
function Mark({ cmp }: { cmp: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return cmp === "game" ? <TenDots /> : <img src={crest(cmp)} alt="" className="sc-crest" />;
}

/** Which quarter of the compared players the player is in: the colour of the mark. */
const zoneOf = (p: number) => (p >= 75 ? "z-4" : p >= 50 ? "z-3" : p >= 25 ? "z-2" : "z-1");

/** One thin line, the compared players from the weakest (left) to the best (right), filled up to the player's mark. */
function Line({ s }: { s: StatIn }) {
  return (
    <>
      <p className="sc-head"><span>{s.label}</span><b>{s.value}</b></p>
      <span className="sc-line" aria-hidden><i className="sc-fill" /><span className="sc-you" /></span>
    </>
  );
}

/** The detail, on hover or tap: one sentence, then the reference values and the player's. */
function Detail({ s, r, who, cmp, fmt, L }: { s: StatIn; r: R; who: string; cmp: string; fmt: (v: number, u: Unit) => string; L: Lbl }) {
  const fr = L.fr, g = gapOf(s.mine, r.avg, s.low), pc = Math.abs(Math.round(g * 100));
  const game = cmp === "game";
  const ref = game ? (fr ? "la moyenne de la partie" : "the game's average") : fr ? `le joueur ${who} moyen (${L.role.toLowerCase()})` : `the average ${who} ${L.role}`;
  // First what the big percentage means, then the gap to the average player.
  const line = game ? (fr ? `${r.place}${r.place === 1 ? "er" : "e"} des 10 joueurs : mieux que ${r.better} sur ${r.of}.` : `#${r.place} of the 10 players: better than ${r.better} of ${r.of}.`)
    : fr ? `Tu fais mieux que ${r.pct} % des ${who} à ce poste.` : `You did better than ${r.pct}% of ${who} at this position.`;
  const gapLine = pc < 1 ? (fr ? `Pile comme ${ref}.` : `Exactly like ${ref}.`)
    : fr ? `${pc} % ${g > 0 ? "de mieux" : "de moins"} que ${ref}.` : `${pc}% ${g > 0 ? "better" : "worse"} than ${ref}.`;
  const rows: [string, number][] = game
    ? [[fr ? "Le moins bon de la partie" : "Weakest of the game", r.weak], [fr ? "Moyenne de la partie" : "Game average", r.avg], [fr ? "Le meilleur de la partie" : "Best of the game", r.strong]]
    : [[fr ? `${who} · 25 % les moins bons` : `${who} · bottom 25%`, r.weak], [fr ? `${who} · moyenne` : `${who} · average`, r.avg], [fr ? `${who} · 25 % les meilleurs` : `${who} · top 25%`, r.strong]];
  return (
    <div className="sc-detail" role="tooltip">
      <p className="sc-d-line"><Mark cmp={cmp} />{line}</p>
      <dl>
        {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{fmt(v, s.unit)}</dd></div>)}
        <div className="is-me"><dt>{fr ? "Toi" : "You"}</dt><dd>{s.value}</dd></div>
      </dl>
      <p className={`sc-d-foot${g < 0 && pc >= 1 ? " is-worse" : ""}`}>{gapLine}</p>
    </div>
  );
}
