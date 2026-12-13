"use client";
import { useEffect, useRef } from "react";

/**
 * The build timeline's plot: plays the rows' entrance when it scrolls into view, and shows a playhead under the pointer
 * with the minute and the gold spent by then. `spend`: [minute, gold spent up to that purchase], in time order.
 */
export function BuildClock({ max, spend, label, locale, children }: { max: number; spend: [number, number][]; /** "{m}" and "{g}" are replaced. */ label: string; locale: string; children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (node.getBoundingClientRect().top < innerHeight * 0.85) return; // already on screen: nothing to replay
    node.classList.add("tl-wait");
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { node.classList.replace("tl-wait", "tl-go"); io.disconnect(); } }, { rootMargin: "0px 0px -18% 0px" });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  const n = new Intl.NumberFormat(locale);
  return (
    <div ref={el} className="tl-plot"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !el.current || !tag.current) return;
        const r = el.current.getBoundingClientRect();
        const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), m = f * max;
        let g = 0;
        for (const [at, sum] of spend) { if (at <= m) g = sum; else break; }
        el.current.style.setProperty("--ph", `${(f * 100).toFixed(2)}%`);
        el.current.dataset.ph = f > 0.86 ? "end" : "on";
        tag.current.textContent = label.replace("{m}", String(Math.round(m))).replace("{g}", n.format(g));
      }}
      onPointerLeave={() => { if (el.current) delete el.current.dataset.ph; }}>
      {children}
      <span aria-hidden className="tl-head"><span ref={tag} className="tl-head-tag" /></span>
    </div>
  );
}
