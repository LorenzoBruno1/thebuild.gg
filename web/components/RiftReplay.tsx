"use client";

import { useEffect, useState } from "react";

/**
 * The real Rift (Spirit Blossom, seen from above) with the ten players where Riot saw them at each minute of the game,
 * and the player's deaths numbered on it. A slider and a play button walk through the minutes; clicking a death, on
 * the slider or in the list beside the map, jumps to the minute before it and says what went wrong.
 * Riot records each player's position once a minute: between two minutes nobody knows, so the portraits glide.
 */

// From game coordinates (0 to 14,870 on both axes) to a share of the picture's width and height. The picture is a
// slightly tilted view, so it is a perspective (homography), fitted on both nexuses and both pits and checked on the
// fountains, the destroyed towers and the laners' spots at 3 and 6 minutes.
const H = [[5.8475e-5, 9.2576e-6, 0.0253537], [-3.3528e-6, -5.63385e-5, 0.927329], [-6.5489e-6, 1.68279e-5, 1]];
const SRC = "/map/rift-replay.webp";
const RATIO = "1000 / 855";
const at = (x: number, y: number) => {
  const w = H[2][0] * x + H[2][1] * y + H[2][2];
  const u = (H[0][0] * x + H[0][1] * y + H[0][2]) / w, v = (H[1][0] * x + H[1][1] * y + H[1][2]) / w;
  return { left: `${Math.max(3, Math.min(97, u * 100))}%`, top: `${Math.max(3, Math.min(97, v * 100))}%` };
};
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
const ALLY = "#86b9e8", ENEMY = "#e8877c", ME = "#f0cf6c";

export type ReplayPlayer = { champ: string; name: string; ally: boolean; me: boolean };
export type ReplayDeath = { t: number; x: number; y: number; faults: string[] };
export type ReplayMark = { t: number; x: number; y: number; kind: "kill" | "assist" };

export function RiftReplay({ players, frames, deaths, marks, rows, fr, children }: {
  players: ReplayPlayer[];
  /** One entry per minute: each player's [x, y], in the order of `players`. */
  frames: [number, number][][];
  deaths: ReplayDeath[]; marks: ReplayMark[];
  /** Each death's line for the list beside the map, already written. */
  rows: React.ReactNode[];
  fr: boolean;
  /** Under the list (the ward tiles). */
  children?: React.ReactNode;
}) {
  const last = frames.length - 1;
  const minuteOf = (t: number) => Math.min(last, Math.floor(t / 60000));
  // It opens on the minute before the first death: the first thing to look at.
  const [m, setM] = useState(deaths.length ? minuteOf(deaths[0].t) : Math.min(last, 3));
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => setStill(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setM((x) => {
      if (x >= last) { setPlaying(false); return x; }
      return x + 1;
    }), 900);
    return () => window.clearInterval(id);
  }, [playing, last]);

  const here = deaths.map((d, i) => ({ d, i })).filter(({ d }) => minuteOf(d.t) === m);
  const shown = marks.filter((k) => minuteOf(k.t) === m);
  const t = (en: string, f: string) => (fr ? f : en);
  const glide = still ? "none" : playing ? "left 0.9s linear, top 0.9s linear" : "left 0.45s var(--ease-out), top 0.45s var(--ease-out)";
  const go = (minute: number) => { setPlaying(false); setM(minute); };

  return (
    <div className="rr">
      <div className="rr-left">
        <div className="rr-map" style={{ aspectRatio: RATIO }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SRC} alt="" className="rr-img" />
          {deaths.map((d, i) => (
            <button key={`d${i}`} type="button" className={`rr-death${here.some((h) => h.i === i) ? " is-on" : ""}`} style={at(d.x, d.y)}
              onClick={() => go(minuteOf(d.t))} aria-label={t(`Death ${i + 1} at ${clock(d.t)}`, `Mort ${i + 1} à ${clock(d.t)}`)}>{i + 1}</button>
          ))}
          {shown.map((k, i) => <span key={`k${i}`} className={`rr-mark is-${k.kind}`} style={at(k.x, k.y)} aria-hidden />)}
          {(frames[m] ?? []).map(([x, y], i) => {
            const p = players[i];
            if (!p) return null;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={`/dd/champion/${p.champ}.webp`} alt={p.name} title={p.name} className={`rr-p${p.me ? " is-me" : ""}`}
                style={{ ...at(x, y), "--ring": p.me ? ME : p.ally ? ALLY : ENEMY, transition: glide } as React.CSSProperties} />
            );
          })}
          {here.map(({ d, i }) => (
            <div key={`c${i}`} className={`rr-call${d.x > 9000 ? " is-left" : ""}${d.y > 11000 ? " is-down" : ""}`} style={at(d.x, d.y)}>
              <b>{t(`Death ${i + 1}`, `Mort ${i + 1}`)} · {clock(d.t)}</b>
              {d.faults.length > 0 && <span>{d.faults.join(" · ")}</span>}
            </div>
          ))}
        </div>

        <div className="rr-bar">
          <button type="button" className="rr-play" onClick={() => { if (m >= last) setM(0); setPlaying((p) => !p); }} aria-label={playing ? t("Pause", "Pause") : t("Play", "Lecture")}>
            {playing
              ? <svg viewBox="0 0 16 16" aria-hidden><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" /></svg>
              : <svg viewBox="0 0 16 16" aria-hidden><path d="M4.5 2.5v11l9-5.5z" fill="currentColor" /></svg>}
          </button>
          <div className="rr-track">
            <input type="range" min={0} max={last} step={1} value={m} onChange={(e) => go(Number(e.target.value))}
              aria-label={t("Minute", "Minute")} aria-valuetext={`${m}:00`} style={{ "--p": `${(m / Math.max(1, last)) * 100}%` } as React.CSSProperties} />
            {deaths.map((d, i) => (
              <button key={i} type="button" className="rr-tick" style={{ left: `${(Math.min(last, d.t / 60000) / Math.max(1, last)) * 100}%` }}
                onClick={() => go(minuteOf(d.t))} aria-label={t(`Go to death ${i + 1}`, `Aller à la mort ${i + 1}`)}>{i + 1}</button>
            ))}
          </div>
          <span className="rr-now">{m}:00</span>
        </div>
        <ul className="rr-legend">
          <li><i style={{ "--ring": ME } as React.CSSProperties} />{t("You", "Toi")}</li>
          <li><i style={{ "--ring": ALLY } as React.CSSProperties} />{t("Your team", "Ton équipe")}</li>
          <li><i style={{ "--ring": ENEMY } as React.CSSProperties} />{t("Enemies", "Adversaires")}</li>
          <li><b>1</b>{t("Your deaths", "Tes morts")}</li>
        </ul>
      </div>

      <div className="rr-right">
        {rows.length === 0 ? (
          <p style={{ fontSize: 14, fontWeight: 700 }}>{t("No death in this game.", "Aucune mort dans cette partie.")}</p>
        ) : (
          <ol className="rr-list">
            {rows.map((row, i) => (
              <li key={i}>
                <button type="button" className={here.some((h) => h.i === i) ? "is-on" : ""} onClick={() => go(minuteOf(deaths[i].t))}>{row}</button>
              </li>
            ))}
          </ol>
        )}
        {children ? <div className="rr-foot">{children}</div> : null}
      </div>
    </div>
  );
}
