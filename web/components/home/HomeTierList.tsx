"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { TierBadge } from "@/components/TierBadge";
import type { Tier, TierRole } from "@/lib/tiers";

export type HomeTierRow = { id: string; name: string; role: TierRole; tier: Tier; wr: number; pr: number; g: number };
type Labels = { all: string; champion: string; tier: string; winRate: string; pickRate: string; games: string; full: string; roles: Record<string, string> };

const ROLES: { id: TierRole; slug: string }[] = [
  { id: "TOP", slug: "top" }, { id: "JUNGLE", slug: "jungle" }, { id: "MIDDLE", slug: "mid" }, { id: "BOTTOM", slug: "bot" }, { id: "UTILITY", slug: "support" },
];

/**
 * The home tier list as one table, the best champion of each role, like the big stats sites:
 * rank, champion, tier, win rate with a bar, pick rate, games. Up to ten rows, no scrolling; the full page has the rest.
 * Rows come ranked from the server (score order); numbers are pre-formatted there for the reader's locale.
 */
type Fmt = { wr: string[]; pr: string[]; g: string[] };
export type HomeTierRank = { id: string; label: string; games: string; rows: HomeTierRow[]; fmt: Fmt };
export function HomeTierList({ rows: allRows, labels, fmt: allFmt, ranks, defaultRank, rankLabel }: { rows: HomeTierRow[]; labels: Labels; fmt: Fmt; ranks?: HomeTierRank[]; defaultRank?: string; rankLabel?: string }) {
  // The rank the table is read from (each rank has its own games); Master+ is the high-elo table.
  const [rank] = useState(ranks?.some((r) => r.id === defaultRank) ? defaultRank! : ranks?.[0]?.id);
  const set = ranks?.find((r) => r.id === rank);
  const rows = set?.rows ?? allRows, fmt = set?.fmt ?? allFmt;
  // The home shows every role at once; picking a role or a rank happens on the full tier list.
  const role = "ALL" as TierRole | "ALL";
  const [max, setMax] = useState(10);
  // Height of one row. On a short window the five "all roles" rows shrink a little rather than the last one being cut by the footer.
  const [rh, setRh] = useState(44);
  const box = useRef<HTMLDivElement>(null);
  const all = rows.map((r, i) => ({ r, i }));
  // "All": the best champion of each role (rows come best first). A role tab: that role's ranking.
  const shown = role === "ALL"
    ? ROLES.flatMap((x) => all.find(({ r }) => r.role === x.id) ?? [])
    : all.filter(({ r }) => r.role === role).slice(0, max);

  // Wide screens: count the rows that fit in the card (it ends at the bottom of the window). Otherwise ten.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const row = 44; // natural row height; the rows then stretch to fill the card
      const head = el.querySelector("thead")?.getBoundingClientRect().height ?? 30;
      const wide = window.matchMedia("(min-width: 1120px)").matches, room = el.clientHeight - 10 - head;
      setMax(wide ? Math.max(5, Math.min(10, Math.floor(room / row))) : 10);
      setRh(wide ? Math.max(28, Math.min(row, Math.floor(room / 5))) : row);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [role, rank]);
  const slug = ROLES.find((x) => x.id === role)?.slug;

  return (
    <div className="glass" style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", borderRadius: 16 }}>
      {/* No scrolling: on wide screens the card has a fixed height (first screen), so show exactly the rows that fit. */}
      <div className="tl-scroll" ref={box}>
        {/* Fixed layout: every column keeps its place whatever the champion names are; a long name is cut with an ellipsis. */}
        {/* Column widths live in CSS (.htl-*), so a phone can narrow them and drop the pick rate and games: the name always shows. */}
        <table className="htl w-full text-sm" style={{ tableLayout: "fixed" }}>
          <thead>
            <tr className="text-left font-cond text-xs font-bold uppercase tracking-[0.08em] text-mute">
              <th className="htl-n py-2 pl-4 font-bold">#</th>
              <th className="py-2 font-bold">{labels.champion}</th>
              <th className="htl-tier py-2 text-center font-bold">{labels.tier}</th>
              <th className="htl-wr py-2 text-center font-bold">{labels.winRate}</th>
              <th className="tl-pr py-2 pr-4 text-right font-bold" style={{ fontSize: 10 }}>{labels.pickRate}</th>
              <th className="tl-g py-2 pr-4 text-right font-bold">{labels.games}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ r, i }, n) => (
              <tr key={`${r.id}-${r.role}`} className="transition-colors hover:bg-white/[0.05]">
                <td className="htl-n py-0.5 pl-4 font-cond font-bold text-mute">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {role === "ALL" ? <img src={`/dd/position/${r.role}.svg`} alt="" width={16} height={16} className="size-4 opacity-80" /> : n + 1}
                </td>
                <td className="py-0.5" style={{ overflow: "hidden" }}>
                  <Link href={`/build/${r.id}?role=${r.role}`} className="group flex min-w-0 items-center gap-3 pr-2">
                    <Icon kind="champion" id={r.id} alt="" size={Math.min(38, rh - 6)} className="shrink-0 rounded-lg ring-1 ring-white/10" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold leading-tight transition-colors group-hover:text-accent">{r.name}</span>
                      {role === "ALL" && rh >= 38 && <span className="block text-[11px] leading-tight text-mute">{labels.roles[r.role]}</span>}
                    </span>
                  </Link>
                </td>
                <td className="py-0.5"><span className="flex justify-center"><TierBadge tier={r.tier} size={Math.min(29, rh - 8)} /></span></td>
                <td className="py-0.5 text-center">
                  <span className="block font-semibold tabular-nums">{fmt.wr[i]}</span>
                  <span className="mx-auto mt-0.5 block h-1 w-14 overflow-hidden rounded-full bg-white/[0.07]">
                    <span className="block h-full rounded-full bg-white/40" style={{ width: `${Math.max(6, Math.min(100, ((r.wr - 0.46) / 0.14) * 100))}%` }} />
                  </span>
                </td>
                <td className="tl-pr py-0.5 pr-4 text-right text-xs tabular-nums text-mute">{fmt.pr[i]}</td>
                <td className="tl-g py-0.5 pr-4 text-right tabular-nums text-mute">{fmt.g[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Link href={slug ? `/tier-list?role=${slug}` : "/tier-list"} title={set ? `${set.label} · ${set.games}` : undefined} className="block border-t border-white/[0.05] py-2.5 text-center font-cond text-xs font-bold uppercase tracking-[0.08em] text-mute transition-colors hover:bg-white/[0.05] hover:text-ink">
        {labels.full} <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
