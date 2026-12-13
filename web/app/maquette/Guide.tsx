"use client";
import { useEffect, useState } from "react";
import { Mascot } from "./Mascot";

/**
 * Mock-up K: the mascot as the page's host. It stands on its spot and says one true thing about the site at a time
 * in a glass bubble, cheering up for a moment whenever the line changes. The lines wait while the pointer is on the bubble.
 */
export function Guide({ lines }: { lines: { text: string; href: string; more: string }[] }) {
  const [i, setI] = useState(0);
  const [cheer, setCheer] = useState(false);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => { setI((v) => (v + 1) % lines.length); setCheer(true); }, 4600);
    return () => clearTimeout(t);
  }, [i, hold, lines.length]);
  useEffect(() => { if (!cheer) return; const t = setTimeout(() => setCheer(false), 900); return () => clearTimeout(t); }, [cheer]);
  const l = lines[i];
  return (
    <div className="mk-guide">
      <a href={l.href} className="mk-bubble" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
        <span key={i} className="mk-line">{l.text}</span>
        <span className="mk-go">{l.more} →</span>
        <span className="mk-dots" aria-hidden>{lines.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</span>
      </a>
      <div className={`mk-pet${cheer ? " cheer" : ""}`}><Mascot mood={cheer ? "happy" : "calm"} /></div>
      <div className="mk-floor" aria-hidden />
    </div>
  );
}
