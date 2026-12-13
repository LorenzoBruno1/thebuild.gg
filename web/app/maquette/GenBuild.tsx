"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Scene } from "./data";

const TYPE_MS = 26, SLOT_MS = 150, HOLD_MS = 4200, OUT_MS = 420;

/**
 * Mock-up E: the build writes itself. A glass panel under the search plays real situations in a loop: the request is
 * typed, the six slots shimmer, the items land one by one, those picked because of the enemy team light up with
 * their reason, and the win rate counts up. It waits while the pointer is on it, and shows the first build, finished,
 * when motion is reduced.
 */
export function GenBuild({ scenes, fr }: { scenes: Scene[]; fr: boolean }) {
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState(0);
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  const [out, setOut] = useState(false);
  const [wr, setWr] = useState(0);
  const hold = useRef(false);
  const s = scenes[i];
  const ask = `${s.champion} ${s.roleLabel.toLowerCase()} ${fr ? "contre" : "against"} ${s.enemies.join(", ")}`;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTyped(ask.length); setShown(s.items.length); setDone(true); setWr(s.wr); return; }
    let dead = false, raf = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(() => { if (!dead) fn(); }, ms));
    setTyped(0); setShown(0); setDone(false); setOut(false); setWr(0);
    for (let c = 1; c <= ask.length; c++) at(350 + c * TYPE_MS, () => setTyped(c));
    const t1 = 350 + ask.length * TYPE_MS + 520;
    s.items.forEach((_, k) => at(t1 + k * SLOT_MS, () => setShown(k + 1)));
    const t2 = t1 + s.items.length * SLOT_MS + 200;
    at(t2, () => {
      setDone(true);
      const t0 = performance.now();
      const tick = (now: number) => { const p = Math.min(1, (now - t0) / 900); setWr(s.wr * (1 - (1 - p) ** 4)); if (p < 1 && !dead) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    });
    const leave = () => { if (hold.current) return void at(600, leave); setOut(true); at(OUT_MS, () => setI((v) => (v + 1) % scenes.length)); };
    at(t2 + HOLD_MS, leave);
    return () => { dead = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf); };
  }, [i, ask, s, scenes.length]);

  const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", fr ? "," : ".")}${fr ? " %" : "%"}`;
  // One line per reason, naming every item it explains.
  const reasons = [...new Set(s.items.flatMap((it) => (it.why ? [it.why] : [])))].map((why) => ({ why, names: s.items.filter((it) => it.why === why).map((it) => it.name).join(" + ") }));
  return (
    <div className={`g-panel${done ? " is-done" : ""}${out ? " is-out" : ""}`} onPointerEnter={() => { hold.current = true; }} onPointerLeave={() => { hold.current = false; }}>
      <div className="g-head">
        <span className="g-spark" aria-hidden>
          <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2c.6 5.2 2.8 7.400 8 8-5.2.6-7.400 2.800-8 8-.6-5.200-2.800-7.400-8-8 5.200-.6 7.400-2.800 8-8Z" /></svg>
        </span>
        <p className="g-ask">{ask.slice(0, typed)}<span className="g-caret" aria-hidden /></p>
        <div className="g-wr">
          <strong>{pct(wr)}</strong>
          <span>{fr ? `de victoires · ${s.games} parties` : `win rate · ${s.games} games`}</span>
        </div>
      </div>
      <ol className="g-slots">
        {Array.from({ length: 6 }, (_, k) => {
          const it = s.items[k], on = k < shown && !!it;
          return (
            <li key={`${i}-${k}`} className={`g-slot${on ? " on" : ""}${it?.why ? " adapt" : ""}${!it ? " none" : ""}`} style={{ "--k": k } as React.CSSProperties}>
              <span className="g-ring" aria-hidden />
              {it && (
                <Link href={`/item/${it.id}`} className="g-orb orb" title={it.name} tabIndex={on ? 0 : -1}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/items-hd/${it.id}.webp`} alt={it.name} width={96} height={96} />
                </Link>
              )}
              {it && <span className="g-name">{it.name}</span>}
            </li>
          );
        })}
      </ol>
      <ul className="g-why">
        {reasons.slice(0, 2).map((it, k) => (
          <li key={`${i}-${k}`} style={{ "--k": k } as React.CSSProperties}><b>{it.names}</b>{it.why}</li>
        ))}
        {reasons.length === 0 && <li>{fr ? "Le build le plus gagnant sur ce rôle." : "The winningest build for this role."}</li>}
      </ul>
      <div className="g-dots" role="tablist" aria-label={fr ? "Situations" : "Situations"}>
        {scenes.map((x, k) => (
          <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`${x.champion} ${x.roleLabel}`} className={k === i ? "on" : ""} onClick={() => setI(k)} />
        ))}
      </div>
    </div>
  );
}
