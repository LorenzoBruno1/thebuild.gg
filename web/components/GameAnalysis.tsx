"use client";
import { useEffect, useRef, useState } from "react";

// Charts of the game analysis page. One measure and one axis per chart; identity is never colour alone
// (legend + labels); numbers wear the text colours, the marks carry the colour.

const ALLY = "#86b9e8", ENEMY = "#e8877c", INK = "#f2f5f1", MUTE = "#98a39b", GRID = "rgba(255,255,255,0.07)", SURFACE = "#141917";

export type Marker = { t: number; kind: "obj" | "kill" | "death"; mine: boolean; label: string; glyph?: string };

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const nice = (max: number) => {
  const raw = max / 3, pow = 10 ** Math.floor(Math.log10(Math.max(1, raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  return Math.max(1, step);
};
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

/**
 * A difference over the minutes of the game (my side minus the other): blue above zero, red below.
 * `markers` adds two rows under the plot (objectives, then the player's kills and deaths).
 */
export function DiffChart({ values, height = 220, unit, fr, up, down, markers, band, rows }: {
  values: number[]; height?: number; unit: "gold" | "n"; fr: boolean; up: string; down: string;
  markers?: Marker[]; band?: { from: number; to: number; label: string }; rows?: [string, string];
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = values.length - 1;
  const padL = markers ? 66 : 46, padR = 24, padT = 10, rowH = 20, axisH = 20;
  const extra = markers ? rowH * 2 + 6 : 0;
  const H = height, plotH = H - padT - axisH - extra, plotW = Math.max(10, W - padL - padR);
  const peak = Math.max(1, ...values.map(Math.abs));
  const step = nice(peak), top = Math.ceil(peak / step) * step;
  const x = (i: number) => padL + (n ? (i / n) * plotW : 0);
  const y = (v: number) => padT + plotH / 2 - (v / top) * (plotH / 2);
  const y0 = y(0);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const area = `${line}L${x(n).toFixed(1)},${y0}L${x(0).toFixed(1)},${y0}Z`;
  const num = (v: number) => {
    const a = Math.abs(v);
    const s = unit === "gold" && a >= 1000 ? `${(a / 1000).toFixed(1).replace(".", fr ? "," : ".")}k` : String(Math.round(a));
    return `${v > 0 ? "+" : v < 0 ? "−" : ""}${s}`;
  };
  const ticks: number[] = [];
  for (let v = -top; v <= top + 1e-6; v += step) ticks.push(v);
  const every = n > 40 ? 10 : 5;
  const id = useRef(`d${Math.random().toString(36).slice(2, 8)}`).current;
  const mx = (t: number) => x(Math.min(n, t / 60000));
  const here = hover == null ? [] : (markers ?? []).filter((m) => Math.floor(m.t / 60000) === hover);
  const tipLeft = hover == null ? 0 : Math.min(Math.max(x(hover), padL + 80), W - 90);

  return (
    <div ref={ref} style={{ position: "relative", width: "100%" }}>
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label={`${up} / ${down}`} style={{ display: "block" }}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.min(n, Math.round(((e.clientX - r.left - padL) / plotW) * n))));
          }}
          onMouseLeave={() => setHover(null)}>
          <defs>
            <clipPath id={`${id}u`}><rect x={padL} y={padT} width={plotW} height={plotH / 2} /></clipPath>
            <clipPath id={`${id}d`}><rect x={padL} y={y0} width={plotW} height={plotH / 2} /></clipPath>
          </defs>
          {band && (<>
            <rect x={x(band.from)} y={padT} width={x(band.to) - x(band.from)} height={plotH} fill="rgba(232,135,124,0.10)" />
            <text x={(x(band.from) + x(band.to)) / 2} y={padT + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill={MUTE}>{band.label}</text>
          </>)}
          {ticks.map((v) => (
            <g key={v}>
              <line x1={padL} x2={padL + plotW} y1={y(v)} y2={y(v)} stroke={v === 0 ? "rgba(255,255,255,0.28)" : GRID} />
              <text x={padL - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10.5" fill={MUTE} style={{ fontVariantNumeric: "tabular-nums" }}>{v === 0 ? "0" : num(v)}</text>
            </g>
          ))}
          <path d={area} fill={ALLY} opacity="0.22" clipPath={`url(#${id}u)`} />
          <path d={area} fill={ENEMY} opacity="0.22" clipPath={`url(#${id}d)`} />
          <path d={line} fill="none" stroke={ALLY} strokeWidth="2" strokeLinejoin="round" clipPath={`url(#${id}u)`} />
          <path d={line} fill="none" stroke={ENEMY} strokeWidth="2" strokeLinejoin="round" clipPath={`url(#${id}d)`} />
          {Array.from({ length: Math.floor(n / every) + 1 }, (_, i) => i * every).map((m) => (
            <text key={m} x={x(m)} y={padT + plotH + 14} textAnchor="middle" fontSize="10.5" fill={MUTE}>{m} min</text>
          ))}
          {markers && rows && (<>
            {rows.map((label, r) => (
              <g key={label}>
                <line x1={padL} x2={padL + plotW} y1={padT + plotH + axisH + 6 + r * rowH + rowH / 2} y2={padT + plotH + axisH + 6 + r * rowH + rowH / 2} stroke={GRID} />
                <text x={padL - 8} y={padT + plotH + axisH + 6 + r * rowH + rowH / 2 + 3.5} textAnchor="end" fontSize="9.5" fontWeight="700" fill={MUTE}>{label}</text>
              </g>
            ))}
            {markers.map((m, i) => {
              const cy = padT + plotH + axisH + 6 + (m.kind === "obj" ? 0 : rowH) + rowH / 2, cx = mx(m.t), c = m.mine ? ALLY : ENEMY;
              if (m.kind === "death") return <path key={i} d={`M${cx - 3.5},${cy - 3.5}l7,7m0,-7l-7,7`} stroke={ENEMY} strokeWidth="2.2" strokeLinecap="round" />;
              if (m.kind === "kill") return <circle key={i} cx={cx} cy={cy} r="4" fill={ALLY} stroke={SURFACE} strokeWidth="1.5" />;
              return (
                <g key={i}>
                  <circle cx={cx} cy={cy} r="7.5" fill={c} stroke={SURFACE} strokeWidth="1.5" />
                  <text x={cx} y={cy + 3.2} textAnchor="middle" fontSize="9" fontWeight="800" fill="#0e1210">{m.glyph}</text>
                </g>
              );
            })}
          </>)}
          {hover != null && (<>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - 2} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(values[hover])} r="4.5" fill={values[hover] >= 0 ? ALLY : ENEMY} stroke={SURFACE} strokeWidth="2" />
          </>)}
        </svg>
      )}
      {hover != null && W > 0 && (
        <div style={{ position: "absolute", left: tipLeft, top: 0, transform: "translate(-50%, -6px)", pointerEvents: "none", background: "rgb(16 20 18 / 0.94)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 8, padding: "6px 10px", fontSize: 12, lineHeight: 1.45, whiteSpace: "nowrap", boxShadow: "0 8px 24px rgba(0,0,0,0.45)", zIndex: 5 }}>
          <div style={{ color: MUTE, fontSize: 11 }}>{hover} min</div>
          <div style={{ color: INK, fontWeight: 800, display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: values[hover] >= 0 ? ALLY : ENEMY }} />
            {num(values[hover])} <span style={{ color: MUTE, fontWeight: 500 }}>{values[hover] >= 0 ? up : down}</span>
          </div>
          {here.map((m, i) => (
            <div key={i} style={{ color: INK, display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 8, background: m.kind === "death" ? ENEMY : m.mine ? ALLY : ENEMY }} />
              <span style={{ color: MUTE, fontVariantNumeric: "tabular-nums" }}>{clock(m.t)}</span> {m.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export type BarPlayer = { /** The player's profile page, when his Riot ID is known. */ href?: string; name: string; champ: string; champName: string; ally: boolean; me: boolean; values: Record<string, number>; kda: string };

/** The ten players on one measure at a time (tabs), my team then the other; the reader's row is outlined. */
export function PlayerBars({ players, metrics, teams, fr }: { players: BarPlayer[]; metrics: { id: string; label: string }[]; teams: [string, string]; fr: boolean }) {
  const [metric, setMetric] = useState(metrics[0].id);
  const max = Math.max(1, ...players.map((p) => p.values[metric] ?? 0));
  const num = (v: number) => Math.round(v).toLocaleString(fr ? "fr-FR" : "en-US");
  const block = (ally: boolean) => (
    <div style={{ flex: "1 1 320px", minWidth: 0 }}>
      <p style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTE, marginBottom: 8 }}>
        <span style={{ width: 10, height: 10, borderRadius: 3, background: ally ? ALLY : ENEMY }} />{teams[ally ? 0 : 1]}
      </p>
      <ul style={{ display: "grid", gap: 6 }}>
        {players.filter((p) => p.ally === ally).map((p, i) => {
          const v = p.values[metric] ?? 0;
          return (
            <li key={i} title={`${p.champName} · ${p.name} · ${p.kda}`} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 8px 4px 4px", borderRadius: 8, background: p.me ? "rgba(255,255,255,0.07)" : "transparent", boxShadow: p.me ? "inset 0 0 0 1px rgba(255,255,255,0.22)" : "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <a href={`/build/${p.champ}`} className="champ-link" aria-label={p.champName} title={fr ? `Build de ${p.champName}` : `${p.champName} build`} style={{ flex: "none" }}><img src={`/dd/champion/${p.champ}.webp`} alt={p.champName} width={28} height={28} style={{ width: 28, height: 28, borderRadius: 6 }} /></a>
              {p.href
                ? <a href={p.href} className="pb-name" title={fr ? `Profil de ${p.name}` : `${p.name}'s profile`} style={{ width: 96, flex: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12, fontWeight: p.me ? 800 : 500, color: p.me ? INK : MUTE }}>{p.name}</a>
                : <span style={{ width: 96, flex: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12, fontWeight: p.me ? 800 : 500, color: p.me ? INK : MUTE }}>{p.name}</span>}
              <span style={{ flex: 1, height: 10, borderRadius: 4, background: "rgba(255,255,255,0.05)", overflow: "hidden" }}>
                <span style={{ display: "block", height: "100%", width: `${(v / max) * 100}%`, borderRadius: 4, background: ally ? ALLY : ENEMY, opacity: p.me ? 1 : 0.6, transition: "width .25s" }} />
              </span>
              <span style={{ width: 56, flex: "none", textAlign: "right", fontSize: 12, fontWeight: 700, color: INK, fontVariantNumeric: "tabular-nums" }}>{num(v)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return (
    <div>
      <div role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {metrics.map((m) => (
          <button key={m.id} type="button" role="tab" aria-selected={metric === m.id} onClick={() => setMetric(m.id)}
            style={{ padding: "5px 12px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", color: metric === m.id ? INK : MUTE, background: metric === m.id ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            {m.label}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>{block(true)}{block(false)}</div>
    </div>
  );
}

export type MapPoint = { t: number; x: number; y: number; kind: "kill" | "death" | "assist"; text: string; n?: number };

/** Where the player's kills, assists and deaths happened, on the minimap. Deaths are numbered like the list beside it. */
export function KillMap({ src, points, size = 340 }: { src: string; points: MapPoint[]; size?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const MAP = 14870;
  const pos = (p: MapPoint) => ({ left: `${Math.max(2, Math.min(98, (p.x / MAP) * 100))}%`, top: `${Math.max(2, Math.min(98, 100 - (p.y / MAP) * 100))}%` });
  const order = { assist: 0, kill: 1, death: 2 };
  const sorted = points.map((p, i) => ({ p, i })).sort((a, b) => order[a.p.kind] - order[b.p.kind]);
  return (
    <div style={{ position: "relative", width: "100%", maxWidth: size, aspectRatio: "1 / 1", borderRadius: 12, overflow: "hidden", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.1)", background: "#0b0d14" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.55, filter: "saturate(0.6)" }} />
      {sorted.map(({ p, i }) => {
        const death = p.kind === "death", kill = p.kind === "kill", s = death ? 20 : kill ? 13 : 9;
        return (
          <span key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            style={{ position: "absolute", ...pos(p), width: s + 8, height: s + 8, transform: "translate(-50%, -50%)", display: "grid", placeItems: "center", zIndex: hover === i ? 4 : death ? 3 : 2 }}>
            <span style={{ width: s, height: s, borderRadius: 99, display: "grid", placeItems: "center", background: death ? ENEMY : kill ? ALLY : "transparent", border: `2px solid ${death || kill ? "#0b0d14" : ALLY}`, color: "#0e1210", fontSize: 10, fontWeight: 800, lineHeight: 1 }}>{death ? p.n : ""}</span>
          </span>
        );
      })}
      {hover != null && (
        <div style={{ position: "absolute", ...pos(points[hover]), transform: `translate(${points[hover].x > MAP * 0.6 ? "-105%" : "14px"}, ${points[hover].y > MAP * 0.75 ? "10px" : "-110%"})`, pointerEvents: "none", background: "rgb(16 20 18 / 0.94)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 8, padding: "5px 9px", fontSize: 11.5, color: INK, whiteSpace: "nowrap", zIndex: 6, boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
          <span style={{ color: MUTE, fontVariantNumeric: "tabular-nums" }}>{clock(points[hover].t)}</span> · {points[hover].text}
        </div>
      )}
    </div>
  );
}
