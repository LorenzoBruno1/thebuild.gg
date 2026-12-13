"use client";
import { useEffect, useId, useRef } from "react";

/**
 * The site's mascot for the mock-ups: a glossy green orb, cousin of the glass item spheres, with a sprout on its head.
 * Its eyes follow the pointer, or `gaze` when given (-1..1 on each axis: where the parent wants it to look). It blinks
 * on its own. `mood`: "calm" by default, "happy" opens its mouth and lifts its cheeks.
 */
export function Mascot({ gaze, mood = "calm", className = "" }: { gaze?: { x: number; y: number } | null; mood?: "calm" | "happy"; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const forced = useRef(gaze);
  forced.current = gaze;
  const id = useId().replace(/:/g, "");
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    let raf = 0, x = 0, y = 0, tx = 0, ty = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.52), d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260);
      tx = (dx / d) * k; ty = (dy / d) * k;
    };
    const frame = () => {
      const g = forced.current;
      const gx = g ? g.x : tx, gy = g ? g.y : ty;
      x += (gx - x) * 0.14; y += (gy - y) * 0.14;
      el.style.setProperty("--ex", `${(x * 6.5).toFixed(2)}px`);
      el.style.setProperty("--ey", `${(y * 5.5).toFixed(2)}px`);
      el.style.setProperty("--hx", `${(x * 2.2).toFixed(2)}px`);
      el.style.setProperty("--hy", `${(y * 1.6).toFixed(2)}px`);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); };
  }, []);
  return (
    <svg ref={svg} viewBox="0 0 200 200" className={`mascot is-${mood} ${className}`} aria-hidden>
      <defs>
        <radialGradient id={`${id}b`} cx="36%" cy="26%" r="82%">
          <stop offset="0" stopColor="#e3f7b4" /><stop offset=".3" stopColor="#8fd277" /><stop offset=".68" stopColor="#3b9a56" /><stop offset="1" stopColor="#134a2b" />
        </radialGradient>
        <radialGradient id={`${id}s`} cx="50%" cy="96%" r="60%"><stop offset="0" stopColor="#0b2b1a" stopOpacity=".7" /><stop offset="1" stopColor="#0b2b1a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}r`} cx="50%" cy="50%" r="50%"><stop offset=".86" stopColor="#fff" stopOpacity="0" /><stop offset=".97" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity=".1" /></radialGradient>
        <linearGradient id={`${id}l`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#4fae5d" /><stop offset="1" stopColor="#d9f5a6" /></linearGradient>
        <filter id={`${id}f`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4" /></filter>
        <clipPath id={`${id}c`}><circle cx="100" cy="112" r="76" /></clipPath>
      </defs>
      {/* Sprout */}
      <g className="mascot-sprout">
        <path d="M100 40c0-10 2-17 8-23" fill="none" stroke="#2f8a4f" strokeWidth="5" strokeLinecap="round" />
        <path d="M108 17c8-10 24-11 31-4-5 12-21 16-31 4Z" fill={`url(#${id}l)`} />
        <path d="M105 22c-6-9-19-10-25-4 4 10 17 13 25 4Z" fill={`url(#${id}l)`} opacity=".85" />
      </g>
      {/* Body */}
      <circle cx="100" cy="112" r="76" fill={`url(#${id}b)`} />
      <circle cx="100" cy="112" r="76" fill={`url(#${id}s)`} />
      <circle cx="100" cy="112" r="76" fill={`url(#${id}r)`} />
      <g clipPath={`url(#${id}c)`}>
        <ellipse cx="70" cy="66" rx="34" ry="17" transform="rotate(-28 70 66)" fill="#fff" opacity=".5" filter={`url(#${id}f)`} />
        <ellipse cx="128" cy="176" rx="40" ry="9" fill="#c9f2a6" opacity=".28" filter={`url(#${id}f)`} />
      </g>
      <circle cx="121" cy="52" r="4.5" fill="#fff" opacity=".8" />
      {/* Face: moves a little with the gaze, the pupils move more. */}
      <g className="mascot-face">
        <ellipse className="mascot-cheek" cx="52" cy="134" rx="11" ry="6.5" fill="#ff9d8a" opacity=".42" />
        <ellipse className="mascot-cheek" cx="148" cy="134" rx="11" ry="6.5" fill="#ff9d8a" opacity=".42" />
        {[72, 128].map((cx) => (
          <g key={cx} className="mascot-eye" style={{ transformOrigin: `${cx}px 110px` }}>
            <ellipse cx={cx} cy="110" rx="17.5" ry="21" fill="#fff" />
            <g className="mascot-pupil">
              <circle cx={cx} cy="112" r="10.5" fill="#0e1210" />
              <circle cx={cx - 3.5} cy="107.500" r="3.600" fill="#fff" />
              <circle cx={cx + 4} cy="116" r="1.600" fill="#fff" opacity=".7" />
            </g>
          </g>
        ))}
        <path className="mascot-smile" d="M88 139q12 11 24 0" fill="none" stroke="#0f3f25" strokeWidth="4.500" strokeLinecap="round" />
        <path className="mascot-open" d="M86 137q14 22 28 0Z" fill="#0f3f25" />
        <path className="mascot-open" d="M93 147q7 5 14 0-7-5-14 0Z" fill="#ff8f8f" />
      </g>
    </svg>
  );
}
