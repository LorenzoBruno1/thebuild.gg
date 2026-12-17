"use client";

import { useEffect, useRef, useState } from "react";

export type Slide = { src: string; title: string; sub?: string; tag?: string; href?: string; pos?: string };

/**
 * Big splash arts that slide: swipe, scroll, the arrows or the dots. The slide in the middle is sharp and lit,
 * its neighbours dim and slightly smaller. Built on CSS scroll snapping, so it works without the script too.
 */
export function Carousel({ slides, label }: { slides: Slide[]; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  // The slide on: the one whose middle is closest to the track's middle (several are more than half visible at once,
  // so "visible" alone picked the second slide on arrival).
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0, gap = Infinity;
      ([...el.children] as HTMLElement[]).forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < gap) { gap = d; best = i; }
      });
      setAt(best);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(pick); };
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    pick();
    return () => { el.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);

  const go = (i: number) => {
    const el = track.current, n = slides.length;
    const target = el?.children[(i + n) % n] as HTMLElement | undefined;
    if (el && target) el.scrollTo({ left: target.offsetLeft - (el.clientWidth - target.clientWidth) / 2, behavior: "smooth" });
  };

  return (
    <div className="pc" role="region" aria-roledescription="carousel" aria-label={label}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); }}>
      <div ref={track} className="pc-track" tabIndex={0}>
        {slides.map((s, i) => {
          const body = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.src} alt="" loading={i < 2 ? "eager" : "lazy"} style={s.pos ? { objectPosition: s.pos } : undefined} />
              <span className="pc-cap">
                {s.tag && <span className="pc-tag">{s.tag}</span>}
                <b>{s.title}</b>
                {s.sub && <span>{s.sub}</span>}
              </span>
            </>
          );
          return (
            <figure key={s.src + i} className={`pc-slide ${i === at ? "is-on" : ""}`} aria-label={`${i + 1} / ${slides.length}`}>
              {s.href ? <a href={s.href}>{body}</a> : body}
            </figure>
          );
        })}
      </div>
      <button type="button" className="pc-arrow is-prev" onClick={() => go(at - 1)} aria-label="Précédent">
        <svg aria-hidden viewBox="0 0 16 16" width="18" height="18"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button type="button" className="pc-arrow is-next" onClick={() => go(at + 1)} aria-label="Suivant">
        <svg aria-hidden viewBox="0 0 16 16" width="18" height="18"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div className="pc-dots">
        {slides.map((s, i) => <button key={i} type="button" aria-label={s.title} className={i === at ? "is-on" : ""} onClick={() => go(i)} />)}
      </div>
    </div>
  );
}
