"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";

export type Orb = { id: number; name: string };

/**
 * Mock-up B: the shop's items orbit the search like planets, on two tilted rings. Items at the back are smaller,
 * dimmer and pass behind the glass; those at the front pass over it. The rings lean towards the pointer, and
 * spin up while the search has focus.
 */
export function HeroOrbit({ items, children }: { items: Orb[]; children: React.ReactNode }) {
  const stage = useRef<HTMLElement>(null);
  const focus = useRef(false);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const orbs = [...el.querySelectorAll<HTMLElement>(".o-orb")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const outer = Math.ceil(orbs.length * 0.6);
    let raf = 0, last = performance.now(), turn = 0, speed = 1, px = 0, py = 0, tx = 0, ty = 0;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; };
    const frame = (now: number) => {
      const dt = Math.min(50, now - last); last = now;
      speed += ((focus.current ? 3.2 : 1) - speed) * 0.04;
      turn += dt * 0.00016 * speed;
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      const w = el.clientWidth, h = el.clientHeight;
      orbs.forEach((o, i) => {
        const ring = i < outer ? 0 : 1, n = ring ? orbs.length - outer : outer, k = ring ? i - outer : i;
        const a = (k / n) * Math.PI * 2 + turn * (ring ? -1.5 : 1) * Math.PI * 2;
        const rx = Math.min(w * (ring ? 0.3 : 0.44), ring ? 430 : 640), ry = Math.min(h * (ring ? 0.2 : 0.3), ring ? 150 : 230);
        const tilt = (ring ? 0.22 : -0.16) + px * 0.25;
        const x0 = Math.cos(a) * rx, y0 = Math.sin(a) * ry, depth = Math.sin(a);
        const x = x0 * Math.cos(tilt) - y0 * Math.sin(tilt) + px * 30 * (1 + depth), y = x0 * Math.sin(tilt) + y0 * Math.cos(tilt) + py * 24 * (1 + depth);
        const s = 0.62 + 0.42 * (depth + 1) / 2;
        o.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
        o.style.opacity = (0.45 + 0.55 * (depth + 1) / 2).toFixed(2);
        o.style.zIndex = depth > 0 ? "3" : "1";
        o.style.filter = depth < -0.2 ? `blur(${(-depth * 1.6).toFixed(1)}px)` : "";
      });
      if (!still) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    el.addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); };
  }, []);
  return (
    <section ref={stage} className="o-stage">
      <div className="o-glow" aria-hidden />
      <div className="o-field">
        {items.map((it) => (
          <Link key={it.id} href={`/item/${it.id}`} title={it.name} tabIndex={-1} className="o-orb orb">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/items-hd/${it.id}.webp`} alt="" width={64} height={64} />
          </Link>
        ))}
      </div>
      <div className="o-center" onFocus={() => { focus.current = true; }} onBlur={() => { focus.current = false; }}>{children}</div>
    </section>
  );
}
