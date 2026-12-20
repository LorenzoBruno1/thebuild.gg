"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Phase = "idle" | "bar" | "fill" | "done";

/**
 * The profile's "Update" pill. On click it flattens and stretches into a progress bar while the page is fetched again,
 * fills up when the new page is there, then rounds back into a green pill that says the profile is up to date.
 * Without JavaScript it stays a plain link that reloads the page.
 */
export function RefreshButton({ href, label, done }: { href: string; label: string; done: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [phase, setPhase] = useState<Phase>("idle");
  const [p, setP] = useState(0);
  const box = useRef<HTMLAnchorElement>(null);
  const pill = useRef(0); // the pill's own width, measured on the click
  const [width, setWidth] = useState<number>();

  // No real progress to show: the bar creeps towards 90% so it reads as moving, and the page's arrival fills the rest.
  useEffect(() => {
    if (phase !== "bar") return;
    const t0 = performance.now();
    const id = window.setInterval(() => setP(0.9 * (1 - Math.exp(-(performance.now() - t0) / 1400))), 120);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "bar" && !pending) { setP(1); setPhase("fill"); }
  }, [phase, pending]);

  useEffect(() => {
    if (phase === "fill") { const id = window.setTimeout(() => { setPhase("done"); setWidth(pill.current); }, 340); return () => window.clearTimeout(id); }
    if (phase === "done") {
      const id = window.setTimeout(() => { setPhase("idle"); setP(0); setWidth(undefined); }, 1800);
      return () => window.clearTimeout(id);
    }
  }, [phase]);

  return (
    <a
      ref={box}
      href={href}
      className="pf-refresh"
      data-phase={phase}
      aria-busy={phase === "bar" || undefined}
      style={{ "--p": p, width } as React.CSSProperties}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (phase !== "idle") return;
        const a = box.current;
        if (!a) return;
        pill.current = a.offsetWidth;
        a.style.width = `${pill.current}px`; // from "auto" no width can be animated: pin it first, then stretch it
        void a.offsetWidth;
        setWidth(Math.round(pill.current * 1.7));
        setP(0.04);
        setPhase("bar");
        start(() => router.refresh());
      }}
    >
      {phase === "done" ? (
        <svg aria-hidden viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5l3 3 7-7" /></svg>
      ) : (
        <svg aria-hidden viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" /><path d="M13.6 2.2v2.7h-2.7" /></svg>
      )}
      <span role="status">{phase === "done" ? done : label}</span>
    </a>
  );
}
