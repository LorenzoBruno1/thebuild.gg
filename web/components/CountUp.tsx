"use client";
import { useEffect, useRef, useState } from "react";

/**
 * A number that counts up from 0 when it comes into view (score, LP). The server sends the final value hidden
 * (data-pending), so nothing flashes before the count starts; with reduced motion it simply shows the value.
 */
export function CountUp({ to, ms = 1600, className, style }: { to: number; ms?: number; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);
  const [pending, setPending] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || to === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) { setPending(false); return; }
    setV(0); setPending(false);
    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); // ease-out cubic
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setTimeout(run, 150); } }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to, ms]);
  return <span ref={ref} className={className} style={style} data-pending={pending ? "" : undefined} aria-label={String(to)}>{v}</span>;
}
