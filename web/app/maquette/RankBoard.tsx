"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { TierBadge } from "@/components/TierBadge";
import type { Row } from "./data";

export type Board = { id: string; label: string; rows: Row[] };

/**
 * Mock-up H: the tier list as the page's picture. Five wide rows with oversized ranks, names and win rates; the role
 * tabs swap the five, each row sliding back in a beat after the one above.
 */
export function RankBoard({ boards, more }: { boards: Board[]; more: string }) {
  const [tab, setTab] = useState(0);
  const b = boards[tab];
  const lo = Math.min(...b.rows.map((r) => r.wr)), hi = Math.max(...b.rows.map((r) => r.wr));
  return (
    <div className="rk-board">
      <div className="rk-tabs" role="tablist">
        {boards.map((x, k) => (
          <button key={x.id} type="button" role="tab" aria-selected={k === tab} className={k === tab ? "on" : ""} onClick={() => setTab(k)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.id !== "ALL" && <img src={`/dd/position/${x.id}.svg`} alt="" width={15} height={15} />}
            {x.label}
          </button>
        ))}
        <Link href="/tier-list" className="rk-more">{more} →</Link>
      </div>
      <ol className="rk-rows" key={b.id}>
        {b.rows.map((r, n) => (
          <li key={`${r.id}-${r.role}`} style={{ "--n": n } as React.CSSProperties}>
            <Link href={`/build/${r.id}?role=${r.role}`}>
              <span className="rk-n" aria-hidden>{n + 1}</span>
              <Icon kind="champion" id={r.id} alt="" size={64} className="rk-face" />
              <span className="rk-who"><b>{r.name}</b><i>{r.roleLabel}</i></span>
              <TierBadge tier={r.tier} size={34} />
              <span className="rk-bar" aria-hidden><span style={{ "--w": `${30 + 70 * ((r.wr - lo) / (hi - lo || 1))}%` } as React.CSSProperties} /></span>
              <span className="rk-wr">{r.wrText}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
