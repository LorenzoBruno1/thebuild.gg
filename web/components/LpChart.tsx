"use client";
import { useEffect, useId, useRef, useState } from "react";
import { TIER_MARK, TierMark } from "./TierMark";
import { CountUp } from "./CountUp";
import { SWING_TRANSITION, useSwing } from "./useSwing";

/** One solo game on the chart. Every text is formatted on the server for the reader's language. */
export type LpChartPoint = {
  v: number; d: number; est: boolean; win: boolean;
  champ: string; champId: string; rank: string; when: string; delta: string;
  /** Replaces "champion · result" in the tooltip (a point that sums up a day). */
  title?: string;
};
export type LpChartDay = { date: string; games: number; wins: number; record: string; delta: string; sign: number; rank: string; tier: string; est: boolean; picks: { id: string; win: boolean }[] };
export type LpChartLabels = {
  title: string; period: string; total: string; totalSign: number; now: string; open: string; close: string;
  win: string; loss: string; estNote: string; span: string; mmr: string; mmrTier: string; mmrHelp: string; hasEst: boolean; cols: [string, string, string, string, string]; start: string;
  /** The panel version (bare): 30 and 7 day totals as chips, the peak under the curve. */
  l30?: string; l7?: string; total7?: string; total7Sign?: number; peakLabel?: string; peak?: string; peakTier?: string;
};
type Tick = { v: number; label: string; tier: string };

// One colour per tier, the same as the rank emblems: the curve takes the colour of the rank it crosses.
const TIER_COLORS = ["#8a8784", "#c98a5c", "#e4e7ec", "#f2c94c", "#2fb3de", "#3ed083", "#86b1ff", "#cf8bff"];
const TIER_HEX: Record<string, string> = { iron: TIER_COLORS[0], bronze: TIER_COLORS[1], silver: TIER_COLORS[2], gold: TIER_COLORS[3], platinum: TIER_COLORS[4], emerald: TIER_COLORS[5], diamond: TIER_COLORS[6], master: TIER_COLORS[7], grandmaster: "#ff6b6b", challenger: "#ffd54a" };
const MINI = ["iron", "bronze", "silver", "gold", "platinum", "emerald", "diamond", "master"];
// Riot's mini crests (public/rank-mini) come in different boxes: each one drawn at its own box size times the same scale, centred on (cx, cy).
const MINI_BOX: Record<string, [number, number]> = { iron: [17, 12], bronze: [18, 12], silver: [18, 12], gold: [17, 13], platinum: [20, 20], emerald: [20, 20], diamond: [20, 20], master: [17, 15], grandmaster: [17, 15], challenger: [17, 15] };
function Crest({ tier, cx, cy, k = 1.15 }: { tier: string; cx: number; cy: number; k?: number }) {
  const t = tier.toLowerCase(), [w, h] = MINI_BOX[t] ?? MINI_BOX.iron;
  return <image href={`/rank-mini/${MINI_BOX[t] ? t : "iron"}.svg`} x={cx - (w * k) / 2} y={cy - (h * k) / 2} width={w * k} height={h * k} />;
}
const tierColor = (v: number) => TIER_COLORS[Math.max(0, Math.min(7, Math.floor(v / 400)))];

const GOOD = "#8fd07f";
const BAD = "#e8877c";
const WIN = "#86b9e8";
const LOSS = "#e8877c";

/** A smooth curve through the points that never overshoots them (monotone cubic), as bezier control points per segment. */
function smooth(xs: number[], ys: number[]) {
  const n = xs.length, dx: number[] = [], m: number[] = [], t: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { dx.push(xs[i + 1] - xs[i]); m.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])); }
  t[0] = m[0] ?? 0; t[n - 1] = m[n - 2] ?? 0;
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i]);
  return dx.map((d, i) => `C${(xs[i] + d / 3).toFixed(1)} ${(ys[i] + (t[i] * d) / 3).toFixed(1)} ${(xs[i + 1] - d / 3).toFixed(1)} ${(ys[i + 1] - (t[i + 1] * d) / 3).toFixed(1)} ${xs[i + 1].toFixed(1)} ${ys[i + 1].toFixed(1)}`);
}

const tone = (sign: number) => (sign > 0 ? GOOD : sign < 0 ? BAD : undefined);
const arrow = (sign: number) => (sign > 0 ? "▲" : sign < 0 ? "▼" : "•");

/**
 * The elo curve: one point per solo game, the ladder value after it. A single 2px line over faint division lines,
 * the current rank labelled at the end; estimated stretches are paler. Hover shows the game under the pointer.
 */
function Plot({ start, points, ticks, labels, width, height, big, wide, dpm }: { start: number; points: LpChartPoint[]; ticks: Tick[]; labels: LpChartLabels; width: number; height: number; big?: boolean; wide?: boolean; dpm?: boolean }) {
  const float = big || wide;
  const [at, setAt] = useState<number | null>(null);
  const [tip, swing] = useSwing<HTMLDivElement>();
  const gid = useId();
  const padL = big ? 34 : dpm ? 32 : 26, padR = big ? 20 : dpm ? 1 : 10, padT = big ? 18 : dpm ? 8 : 10, padB = big ? 30 : dpm ? 8 : 20;
  const raw = [start, ...points.map((p) => p.v)];
  const vs = raw;
  const lo = Math.min(...vs), hi = Math.max(...vs);
  // Zoomed out: at least a whole rank (400 LP) on screen, with room above and below the curve.
  // The panel version: a thick rounded line through the games (no sharp teeth), at least 360 LP on screen so a single game is a ripple.
  const span = Math.max(dpm ? 360 : 400, hi - lo);
  // Panel version is zoomed out to whole tiers: from a little under the tier below the lowest point to a little into the tier above the highest.
  // Panel version: from the rank line under the lowest point to the rank line over the highest, both lines drawn at the edges.
  // A low point a few LP under a line stays just below it rather than opening a whole empty rank.
  // Full screen: the whole ladder from Iron, up to at least the top of Emerald (and one rank over the peak), so the climb reads against every rank.
  // Panel: always at least four rank lines (three ranks), whatever the player's range, added on the side with the
  // least room (above first while under Master), so a player who stayed in one rank still sees the ranks around it.
  let p0 = Math.max(0, Math.floor((lo + 30) / 400) * 400), p1 = Math.max(p0 + 400, Math.ceil((hi - 30) / 400) * 400);
  while (p1 - p0 < 1200) {
    if (p1 < 2800 && (p1 - hi <= lo - p0 || p0 === 0)) p1 += 400;
    else if (p0 > 0) p0 -= 400;
    else p1 += 400;
  }
  // Panel: the window keeps that height but is centred on the curve (not snapped to whole ranks), so a player who
  // stayed between Silver and Gold does not see a whole empty Bronze band under the line.
  const mid = (lo + hi) / 2, top = Math.max(2800, p1);
  const c0 = Math.max(0, Math.min(top - (p1 - p0), mid - (p1 - p0) / 2));
  if (dpm) [p0, p1] = [c0, c0 + (p1 - p0)];
  const y0 = dpm ? p0 : big ? 0 : Math.max(0, lo - span * 0.3);
  const y1 = dpm ? p1 : big ? Math.min(2800, Math.max(2400, Math.ceil((hi + 1) / 400) * 400 + 400)) : hi + span * 0.3;
  const X = (i: number) => padL + ((width - padL - padR) * i) / Math.max(1, vs.length - 1);
  const Y = (v: number) => padT + (height - padT - padB) * (1 - (v - y0) / (y1 - y0));
  // Compact card: a thin straight line from game to game, like a stock chart. Large view: a gentle curve through the dots.
  const curve = smooth(vs.map((_, i) => X(i)), vs.map(Y));
  // Panel version: straight segments game to game (the jagged line of a ladder), like the big stats sites.
  const seg = (i: number) => `M${X(i).toFixed(1)} ${Y(vs[i]).toFixed(1)}${curve[i]}`;
  const area = `M${X(0).toFixed(1)} ${Y(vs[0]).toFixed(1)}${dpm ? vs.slice(1).map((v, i) => `L${X(i + 1).toFixed(1)} ${Y(v).toFixed(1)}`).join("") : curve.join("")}L${X(vs.length - 1).toFixed(1)} ${height - padB}L${X(0).toFixed(1)} ${height - padB}Z`;
  const shown = ticks.filter((t) => t.v > y0 && t.v < y1);
  // One emblem per rank, in the middle of the part of its band that is on screen (not one per division: they pile up).
  const bands = [...new Map(ticks.map((t) => [t.v >= 2800 ? 2800 : t.v - (t.v % 400), t.tier])).entries()].flatMap(([b, tier]) => {
    const top = Y(Math.min(b >= 2800 ? Infinity : b + 400, y1)), bottom = Y(Math.max(b, y0));
    return bottom - top >= (big ? 18 : 12) ? [{ tier, y: (top + bottom) / 2 }] : [];
  });
  // One colour, the one of the current rank: switching colour at each rank boundary looked like a glitch.
  const lastColor = tierColor(vs[vs.length - 1]);
  // The curve and its fill take the colour of the rank they are in, with a hard edge at each rank line (Silver grey,
  // then Gold above the Gold line…): a promotion reads at a glance, like the big stats sites draw it.
  const off = (v: number) => Math.max(0, Math.min(1, (y1 - v) / (y1 - y0)));
  const stops: { o: number; c: string }[] = [];
  // Top band first (offset 0 is the top of the chart): each band adds its top edge then its bottom edge, so two bands
  // meeting on a rank line switch colour exactly there (a sort would mix the order of equal offsets).
  const bandsDown: number[] = [];
  for (let b = Math.floor(y0 / 400) * 400; b < y1; b += 400) bandsDown.unshift(b);
  for (const b of bandsDown) {
    const c = tierColor(Math.min(b, 2800));
    // Panel: the colours melt into each other around the rank line instead of switching on it.
    const e = 0;
    stops.push({ o: Math.min(1, off(b >= 2800 ? y1 : b + 400) + e), c }, { o: Math.max(0, off(b) - e), c });
  }
  const p = at != null ? points[at] : null;
  // In the large view, a date under the first game of each day (not every game: they would collide).
  const dayMarks = big ? points.map((q, i) => ({ i, day: q.when.split(" · ")[0] })).filter((m, k, all) => k === 0 || m.day !== all[k - 1].day)
    .reduce<{ i: number; day: string }[]>((keep, m) => (keep.length && X(m.i + 1) - X(keep[keep.length - 1].i + 1) < 58 ? keep : [...keep, m]), []) : [];

  return (
    <div style={{ position: "relative" }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * width;
        const i = Math.round(((x - padL) / (width - padL - padR)) * (vs.length - 1));
        setAt(Math.max(0, Math.min(points.length - 1, i - 1)));
        if (float) swing(e); // the floating bubble follows the pointer: it leans with its speed
      }}
      onPointerLeave={() => setAt(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={`${labels.title}: ${labels.total}, ${labels.period}`} style={{ display: "block", overflow: "visible" }}>
        <defs>
          <linearGradient id={`${gid}t`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={Y(y1)} y2={Y(y0)}>
            {stops.map((st, i) => <stop key={i} offset={st.o} stopColor={st.c} />)}
          </linearGradient>
          <linearGradient id={`${gid}f`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={padT} y2={height - padB}>
            <stop offset="0" stopColor="#fff" stopOpacity="0.38" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={`${gid}m`}><rect x="0" y="0" width={width} height={height} fill={`url(#${gid}f)`} /></mask>
        </defs>
        {/* Panel: one dashed line per rank boundary, Riot's mini crest of that rank at its left end. */}
        {dpm && Array.from({ length: Math.floor(y1 / 400) - Math.ceil(y0 / 400) + 1 }, (_, k) => (Math.ceil(y0 / 400) + k) * 400).map((v) => (
          <g key={`d${v}`}>
            <line x1={padL} x2={width - padR} y1={Y(v)} y2={Y(v)} stroke="rgb(255 255 255 / 0.26)" strokeWidth="1" strokeDasharray="5 4" />
            <Crest tier={MINI[Math.min(7, Math.floor(v / 400))]} cx={12} cy={Y(v)} />
          </g>
        ))}
        {!dpm && shown.map((t) => (
          <g key={t.v}>
            {/* A rank boundary is a solid line, a division a dotted one. */}
            <line x1={padL} x2={width - padR} y1={Y(t.v)} y2={Y(t.v)} stroke={t.v % 400 || t.v > 2800 ? "rgb(255 255 255 / 0.06)" : tierColor(t.v)} strokeOpacity={t.v % 400 || t.v > 2800 ? 1 : 0.55} strokeWidth="1" strokeDasharray={t.v % 400 || t.v > 2800 ? "2 5" : "6 4"} />
          </g>
        ))}
        {/* Riot's mini crest of each rank in the middle of its band. */}
        {!dpm && bands.map((b) => <Crest key={b.tier} tier={b.tier} cx={big ? 14 : 12} cy={b.y} k={big ? 1.45 : 1.15} />)}
        <path d={area} fill={`url(#${gid}t)`} mask={`url(#${gid}m)`} opacity={dpm ? 0.75 : 1} />
        {/* Panel version: one continuous path, so the line is even (segment by segment, the round ends beaded it). */}
        {/* Panel: a fine line drawn straight from point to point, so the small ups and downs stay crisp. */}
        {dpm && <path d={`M${vs.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("L")}`} fill="none" stroke={`url(#${gid}t)`} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 5px rgb(255 255 255 / 0.18))" }} />}
        {!dpm && points.map((q, i) => <path key={i} d={seg(i)} fill="none" stroke={`url(#${gid}t)`} strokeWidth={big ? (points.length > 200 ? 1.5 : 2.5) : dpm ? 2.8 : 2} strokeLinecap="round" strokeLinejoin="round" opacity={q.est ? 0.8 : 1} />)}
        {/* Compact card: a dot per day and the first and last day under the curve. */}
        {!big && !dpm && points.length <= 40 && points.map((q, i) => <circle key={i} cx={X(i + 1)} cy={Y(q.v)} r="2.2" fill={tierColor(q.v)} opacity="0.8" />)}
        {!big && !dpm && points.length > 0 && (
          <>
            <text x={X(0)} y={height - 5} fontSize="10" fill="rgb(255 255 255 / 0.4)">{points[0].when}</text>
            <text x={X(vs.length - 1)} y={height - 5} textAnchor="end" fontSize="10" fill="rgb(255 255 255 / 0.4)">{points[points.length - 1].when}</text>
          </>
        )}
        {/* Large view: one dot per game, blue for a win and red for a loss. */}
        {big && points.length <= 160 && points.map((q, i) => <circle key={i} cx={X(i + 1)} cy={Y(q.v)} r={points.length > 60 ? 3 : 4} fill={q.win ? WIN : LOSS} stroke="#141917" strokeWidth="2" />)}
        {dayMarks.map((m) => (
          <text key={m.i} x={X(m.i + 1)} y={height - 8} textAnchor="middle" fontSize="11" fill="rgb(255 255 255 / 0.45)">{m.day}</text>
        ))}
        {/* The last point: where the player stands now. */}
        {!dpm && <circle cx={X(vs.length - 1)} cy={Y(vs[vs.length - 1])} r="4.5" fill={lastColor} stroke="#141917" strokeWidth="2" />}
        {p && at != null && (
          <>
            <line x1={X(at + 1)} x2={X(at + 1)} y1={padT - 4} y2={height - padB} stroke="rgb(255 255 255 / 0.3)" strokeWidth="1" />
            <circle cx={X(at + 1)} cy={Y(vs[at + 1])} r="5" fill={tierColor(p.v)} stroke="#141917" strokeWidth="2" />
          </>
        )}
      </svg>
      {p && at != null && (
        <div ref={tip} role="status" style={{ position: "absolute", ...(float ? { top: 0, left: `${(X(at + 1) / width) * 100}%`, transform: `translate(${at > points.length / 2 ? "calc(-100% - 12px)" : "12px"}, 0)`, transformOrigin: at > points.length / 2 ? "100% 0" : "0 0", transition: SWING_TRANSITION } : { top: "calc(100% + 6px)", left: 0, right: 0 }), pointerEvents: "none", zIndex: 5, minWidth: 150, padding: "8px 10px", borderRadius: 10, background: "rgb(16 20 18 / 0.94)", backdropFilter: "blur(12px)", boxShadow: "0 0 0 1px rgb(255 255 255 / 0.14), 0 12px 30px -10px rgb(0 0 0 / 0.9)", fontSize: 12, lineHeight: 1.35, whiteSpace: "nowrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/dd/champion/${p.champId}.webp`} alt="" width={26} height={26} style={{ borderRadius: 6 }} />
            <div>
              <div style={{ fontWeight: 700 }}>{p.title ?? `${p.champ} · ${p.win ? labels.win : labels.loss}`}</div>
              <div style={{ color: "rgb(255 255 255 / 0.55)" }}>{p.when}</div>
            </div>
          </div>
          <div style={{ marginTop: 6, display: "flex", justifyContent: "space-between", gap: 14 }}>
            <span style={{ fontWeight: 700 }}><span aria-hidden style={{ color: tone(p.d), marginRight: 4 }}>{arrow(p.d)}</span>{p.delta}</span>
            <span style={{ color: "rgb(255 255 255 / 0.7)" }}>{p.rank}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** "+401 LP": the number counts up from 0 on load (CSS .count), the sign and unit stay put. */
function Counted({ text }: { text: string }) {
  const m = /^(\D*?)(\d+)(.*)$/.exec(text);
  if (!m) return <>{text}</>;
  return <span aria-label={text}>{m[1]}<CountUp to={Number(m[2])} ms={2000} />{m[3]}</span>;
}

export function LpChart({ start, points, trendStart, trend, ticks, days, labels, wide, bare }: { start: number; points: LpChartPoint[]; trendStart: number; trend: LpChartPoint[]; ticks: Tick[]; days: LpChartDay[]; labels: LpChartLabels; wide?: boolean; bare?: boolean }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  // The entrance starts once the heavy content (the full curve, the day list) is painted: started with the
  // opening itself, the browser spent the whole animation rendering and the window just popped in.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!open) { setShown(false); return; }
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setShown(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [open]);

  const Chip = ({ label, text, sign }: { label?: string; text?: string; sign?: number }) => text ? (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, borderRadius: 8, padding: "2px 9px", background: "rgb(255 255 255 / 0.05)", boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.07)", fontSize: 11, whiteSpace: "nowrap" }}>
      <span className="text-mute">{label}</span>
      <span style={{ fontSize: 13.5, fontWeight: 800 }}><span aria-hidden style={{ color: tone(sign ?? 0), fontSize: 9, marginRight: 5 }}>{arrow(sign ?? 0)}</span><Counted text={text} /></span>
    </span>
  ) : null;

  return (
    <section className={bare ? "top-col" : "rounded-lg glass ring-1 ring-white/[0.08]"} style={{ position: "relative", padding: bare ? undefined : "12px 16px 12px" }}>
      {/* Compact: the numbers on the left, the trend on the right. Everything else is in the large view. */}
      <button type="button" onClick={() => setOpen(true)} aria-label={labels.open} title={labels.open} className="text-mute transition-colors hover:text-ink" style={{ position: "absolute", top: 8, right: 8, zIndex: 2, display: "grid", placeItems: "center", width: 24, height: 24, borderRadius: 6, cursor: "pointer" }}>
        <svg aria-hidden viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" /></svg>
      </button>
      {bare ? (
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          {/* No visible title: the curve speaks for itself beside the rank. */}
          <h2 className="sr-only">{labels.title}</h2>
          {/* The curve takes the height; the two totals sit on the footer line, level with the neighbouring columns' last line. */}
          <div onClick={() => setOpen(true)} style={{ flex: 1, minWidth: 0, cursor: "zoom-in", marginTop: 2, marginBottom: 6 }}>
            <Plot start={trendStart} points={trend} ticks={ticks} labels={labels} width={380} height={140} wide dpm />
          </div>
          <div className="top-foot" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 11, whiteSpace: "nowrap" }}>
            {[[labels.l30, labels.total, labels.totalSign], [labels.l7, labels.total7, labels.total7Sign]].map(([label, text, sign], i) => text ? (
              <span key={i} style={{ display: "inline-flex", alignItems: "baseline", gap: 6 }}>
                <span className="text-mute">{label}</span>
                <span style={{ fontSize: 13, fontWeight: 800 }}><span aria-hidden style={{ color: tone(Number(sign ?? 0)), fontSize: 9, marginRight: 4 }}>{arrow(Number(sign ?? 0))}</span><Counted text={String(text)} /></span>
              </span>
            ) : null)}
          </div>
        </div>
      ) : (
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px 20px" }}>
          <div style={{ flex: "0 0 auto", minWidth: 190 }}>
            <h2 className="cap text-[11px] font-bold tracking-wider text-label">{labels.title}</h2>
            <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.1, marginTop: 6 }}>
              <span aria-hidden style={{ color: tone(labels.totalSign), fontSize: 13, marginRight: 6, verticalAlign: "middle" }}>{arrow(labels.totalSign)}</span><Counted text={labels.total} />
            </div>
            <div className="text-mute" style={{ fontSize: 11, marginTop: 3, maxWidth: 210 }}>{labels.period}</div>
            {labels.mmr && (
              <div className="text-mute" title={labels.mmrHelp} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, marginTop: 8, padding: "4px 9px 4px 6px", borderRadius: 7, background: "rgb(255 255 255 / 0.05)", boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.1)", cursor: "help" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/rank/${labels.mmrTier}.webp`} alt="" style={{ height: 14, width: "auto" }} />{labels.mmr}
              </div>
            )}
          </div>
          <div onClick={() => setOpen(true)} style={{ flex: "1 1 320px", minWidth: 0, cursor: "zoom-in", paddingRight: 22 }}>
            <Plot start={trendStart} points={trend} ticks={ticks} labels={labels} width={bare ? 380 : wide ? 620 : 264} height={bare ? 96 : wide ? 100 : 118} wide />
          </div>
        </div>
      )}

      <dialog ref={dlg} className={`lpd ${shown ? "is-in" : ""}`} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === dlg.current) setOpen(false); }}
        style={{ width: "min(960px, calc(100vw - 32px))", maxHeight: "calc(100dvh - 48px)", margin: "auto", padding: 0, border: 0, borderRadius: 16, background: "rgb(20 25 23 / 0.92)", backdropFilter: "blur(18px)", color: "inherit", boxShadow: "0 0 0 1px rgb(255 255 255 / 0.12), 0 40px 80px -20px rgb(0 0 0 / 0.9)", overflow: "auto" }}>
        {open && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 18px 14px 24px" }}>
              <h2 className="cap text-sm font-bold tracking-wider text-label">{labels.title}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={labels.close} className="text-mute transition-colors hover:text-ink" style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 8, cursor: "pointer" }}>
                <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m3.5 3.5 9 9M12.5 3.5l-9 9" /></svg>
              </button>
            </div>
            {/* The figures on one band, split by hairlines: same language as the rank column. */}
            <div className="lpd-stats">
              {labels.total && <div><span>{labels.l30}</span><b><i aria-hidden style={{ color: tone(labels.totalSign) }}>{arrow(labels.totalSign)}</i>{labels.total}</b></div>}
              {labels.total7 && <div><span>{labels.l7}</span><b><i aria-hidden style={{ color: tone(labels.total7Sign ?? 0) }}>{arrow(labels.total7Sign ?? 0)}</i>{labels.total7}</b></div>}
              {labels.peak && <div><span>{labels.peakLabel}</span><b style={{ color: TIER_MARK[labels.peakTier ?? ""] }}><TierMark tier={labels.peakTier ?? ""} size={15} />{labels.peak}</b></div>}
            </div>
            <div style={{ padding: "18px 24px 4px" }}>
              <Plot start={start} points={points} ticks={ticks} labels={labels} width={900} height={300} big />
            </div>
            <p className="text-mute" style={{ fontSize: 11.5, padding: "0 24px 16px" }}>{labels.span}{labels.hasEst ? ` · ${labels.estNote}` : ""}</p>
            {/* Day by day, most recent first: one line per day, every column on the same verticals. */}
            <div className="lpd-row lpd-head"><span>{labels.cols[0]}</span><span>{labels.cols[2]}</span><span /><span>{labels.cols[4]}</span><span>{labels.cols[3]}</span></div>
            <ul className="lpd-list">
              {days.map((d) => (
                <li key={d.date} className="lpd-row">
                  <b>{d.date}</b>
                  <span className="lpd-rec">
                    <span className="day-tiles" aria-hidden>{d.picks.map((g, k) => <i key={k} className={g.win ? "is-w" : "is-l"} />)}</span>
                    <span className="text-mute">{d.record}</span>
                  </span>
                  <span className="lpd-picks">
                    {d.picks.slice(0, 9).map((g, k) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <span key={k} className="pt" style={{ width: 22, height: 22, borderRadius: 6 }}><img src={`/dd/champion/${g.id}.webp`} alt="" width={22} height={22} /></span>
                    ))}
                    {d.picks.length > 9 && <span className="text-mute" style={{ fontSize: 11 }}>+{d.picks.length - 9}</span>}
                  </span>
                  <span className="lpd-rank" style={{ color: TIER_MARK[d.tier] }}><TierMark tier={d.tier} size={15} />{d.rank}</span>
                  <b className="lpd-delta"><i aria-hidden style={{ color: tone(d.sign) }}>{arrow(d.sign)}</i>{d.delta}</b>
                </li>
              ))}
            </ul>
          </div>
        )}
      </dialog>
    </section>
  );
}
