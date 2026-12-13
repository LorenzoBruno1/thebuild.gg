"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Pick = { id: string; name: string; roleLabel: string; tier: string; wrText: string; prText: string };
const DUR = 5200;

/**
 * Mock-up A: the first screen cuts from one of the patch's strongest champions to the next, like a video edit
 * (a flash, a zoom that settles, the name sliding in behind). The glass dock at the bottom is the timeline:
 * it shows whose turn it is and lets the visitor pick. It stops while the pointer is on it or the search has focus.
 */
export function HeroEdit({ picks, children }: { picks: Pick[]; children: React.ReactNode }) {
  const [cur, setCur] = useState(0);
  const [prev, setPrev] = useState(-1);
  const [held, setHeld] = useState(false);
  const go = (i: number) => { if (i !== cur) { setPrev(cur); setCur(i); } };
  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => { setPrev(cur); setCur((cur + 1) % picks.length); }, DUR);
    return () => clearTimeout(t);
  }, [cur, held, picks.length]);
  const p = picks[cur];
  return (
    <section className={`e-stage ${held ? "is-held" : ""}`} style={{ "--dur": `${DUR}ms` } as React.CSSProperties}>
      <div className="e-reel" aria-hidden>
        {picks.map((c, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={c.id} src={`/dd/splash/${c.id}.webp`} alt="" className={i === cur ? "is-on" : i === prev ? "is-out" : ""} />
        ))}
        <span key={`f${cur}`} className="e-flash" />
        <span className="e-shade" />
        <span key={`g${cur}`} className="e-ghost">{p.name}</span>
      </div>
      <div className="e-center" onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>{children}</div>
      <div className="e-dock" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
        <ol>
          {picks.map((c, i) => (
            <li key={c.id}>
              <button type="button" onClick={() => go(i)} aria-label={c.name} aria-current={i === cur} className={i === cur ? "is-on" : ""}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/champion/${c.id}.webp`} alt="" width={52} height={52} />
                {i === cur && <i key={`${cur}${held}`} />}
              </button>
            </li>
          ))}
        </ol>
        <div key={cur} className="e-now">
          <b>{p.name}</b>
          <span>{p.roleLabel} · tier {p.tier} · {p.wrText} de victoires</span>
        </div>
        <Link href={`/build/${p.id}`} className="e-go">Voir le build
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 8h10M9 4l4 4-4 4" /></svg>
        </Link>
      </div>
    </section>
  );
}
