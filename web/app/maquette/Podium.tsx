"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { TierBadge } from "@/components/TierBadge";
import type { Board } from "./RankBoard";

/**
 * Mock-up N: the tier list as a podium. The three best champions stand as tall cards of their own art, first in the
 * middle and tallest, with the next four listed beside them. The role tabs change the seven; the cards come back one
 * after the other. A card under the pointer lifts and a band of light crosses it.
 */
export function Podium({ boards, more, fr }: { boards: Board[]; more: string; fr: boolean }) {
  const [tab, setTab] = useState(0);
  const b = boards[tab], top = b.rows.slice(0, 3), rest = b.rows.slice(3, 7);
  // Second, first, third: the order a podium is read in.
  const order = [top[1], top[0], top[2]].filter((r) => !!r);
  return (
    <div className="pd-board">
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
      <div className="pd-grid" key={b.id}>
        <ol className="pd-cards">
          {order.map((r) => {
            const n = top.indexOf(r) + 1;
            return (
              <li key={`${r.id}-${r.role}`} className={`pd-${n}`} style={{ "--n": n } as React.CSSProperties}>
                <Link href={`/build/${r.id}?role=${r.role}`} className="pd-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/dd/loading/${r.id}.webp`} alt="" className="pd-art" width={308} height={560} />
                  <span className="pd-sheen" aria-hidden />
                  <span className="pd-n" aria-hidden>{n}</span>
                  <span className="pd-plate">
                    <span className="pd-who"><b>{r.name}</b><i>{r.roleLabel}</i></span>
                    <TierBadge tier={r.tier} size={30} />
                    <span className="pd-wr"><em>{r.wrText}</em><i>{fr ? "de victoires" : "win rate"}</i></span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <ol className="pd-rest" start={4}>
          {rest.map((r, k) => (
            <li key={`${r.id}-${r.role}`} style={{ "--n": k + 4 } as React.CSSProperties}>
              <Link href={`/build/${r.id}?role=${r.role}`}>
                <span className="pd-k" aria-hidden>{k + 4}</span>
                <Icon kind="champion" id={r.id} alt="" size={44} className="pd-face" />
                <span className="pd-who"><b>{r.name}</b><i>{r.roleLabel}</i></span>
                <TierBadge tier={r.tier} size={24} />
                <em>{r.wrText}</em>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
