"use client";
import Link from "next/link";
import type { Pick } from "./HeroEdit";

/**
 * Mock-up C: the patch's strongest champions as a hand of collector cards fanned under the search. The card under
 * the pointer rises out of the hand, straightens, tilts with the pointer and catches a holographic sheen.
 */
export function HeroCards({ picks }: { picks: Pick[] }) {
  const mid = (picks.length - 1) / 2;
  const tilt = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, s = e.currentTarget.style;
    s.setProperty("--rx", `${((0.5 - y) * 16).toFixed(1)}deg`);
    s.setProperty("--ry", `${((x - 0.5) * 20).toFixed(1)}deg`);
    s.setProperty("--px", `${(x * 100).toFixed(1)}%`);
    s.setProperty("--py", `${(y * 100).toFixed(1)}%`);
  };
  return (
    <ol className="k-hand">
      {picks.map((c, i) => (
        <li key={c.id} style={{ "--o": i - mid, "--i": i } as React.CSSProperties}>
          <Link href={`/build/${c.id}`} className="k-card" onPointerMove={tilt}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/dd/loading/${c.id}.webp`} alt="" />
            <span className="k-holo" aria-hidden />
            <span className="k-tier">{c.tier}</span>
            <span className="k-label"><b>{c.name}</b><small>{c.roleLabel} · {c.wrText}</small></span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
