"use client";
import { useEffect, useState } from "react";

/** A number that counts up once, written with the language's thousands separator. */
export function Count({ to, fr, ms = 1800 }: { to: number; fr: boolean; ms?: number }) {
  const [v, setV] = useState(to);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0; const t0 = performance.now();
    const step = (now: number) => { const k = Math.min(1, (now - t0) / ms); setV(Math.round(to * (1 - (1 - k) ** 4))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v.toLocaleString(fr ? "fr-FR" : "en-US")}</>;
}
