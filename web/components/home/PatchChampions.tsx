"use client";
import Link from "next/link";
import { useRef, useState } from "react";

export type PatchTag = { label: string; dir: "up" | "down" | "same"; good: boolean | null };
export type PatchChamp = { id: string; name: string; kind: "buff" | "nerf" | "adjust"; text: string; changes: { k: string; name: string; tags: PatchTag[] }[] };
type Labels = { buffs: string; nerfs: string; adjusted: string; basic: string; hint: string };

const TONE = { up: { bg: "#3f9d4f", sign: "▲" }, down: { bg: "#d9475f", sign: "▼" }, mid: { bg: "#6b736d", sign: "◆" } };
/** A change helps (green, up), hurts (red, down) or is mixed (grey): judged on the effect, so a higher mana cost counts as down. */
const verdict = (tags: PatchTag[]) => (tags.every((g) => g.good === true) ? "up" : tags.every((g) => g.good === false) ? "down" : "mid");

/**
 * Champion changes of the patch, split in two so nerfs show without scrolling: buffs on the left, nerfs (then adjusted) on the right.
 * Each champion is its face and the touched abilities, with a small green up or red down arrow on each. The detail shows on hover or focus.
 */
export function PatchChampions({ list, labels }: { list: PatchChamp[]; labels: Labels }) {
  const [on, setOn] = useState<{ c: PatchChamp; low: boolean; instant: boolean } | null>(null);
  // When the pointer goes from one champion straight to the next, the card swaps without replaying its entrance.
  const hiddenAt = useRef(0);
  const hide = () => { hiddenAt.current = Date.now(); setOn(null); };
  const of = (kind: PatchChamp["kind"]) => list.filter((c) => c.kind === kind);
  const buffs = of("buff"), nerfs = of("nerf"), adjusted = of("adjust");
  // Two equal halves, one champion per line; the longer side scrolls on its own.
  const wide = false;

  const head = (cls: string, sign: string, title: string, n: number) => (
    <h4 className={`flex items-center gap-1.5 px-3.5 pb-1 pt-3 font-cond text-xs font-bold uppercase tracking-[0.1em] ${cls}`}>
      <span aria-hidden>{sign}</span> {title} <span className="text-mute">· {n}</span>
    </h4>
  );
  const row = (c: PatchChamp) => {
    const show = (e: React.SyntheticEvent<HTMLElement>) => {
      const box = e.currentTarget.closest("[data-patch]")?.getBoundingClientRect(), r = e.currentTarget.getBoundingClientRect();
      setOn({ c, low: !!box && r.top + r.height / 2 > box.top + box.height / 2, instant: Date.now() - hiddenAt.current < 250 });
    };
    const v = TONE[verdict(c.changes.flatMap((ch) => ch.tags))];
    return (
      <li key={c.id}>
        <Link href={`/patch#c-${c.id}`} aria-label={`${c.name}: ${c.text}`} onMouseEnter={show} onFocus={show} onMouseLeave={hide} onBlur={hide}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-[background-color,transform] duration-150 ease-(--ease-out) hover:bg-white/[0.07] active:scale-[0.98]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/dd/champion/${c.id}.webp`} alt="" width={36} height={36} className="rounded-lg ring-1 ring-white/10" style={{ width: 36, height: 36, flexShrink: 0 }} />
          {/* One square for every touched ability: a single icon, or the icons cut into equal slices side by side. One arrow for the lot. */}
          <span style={{ position: "relative", flexShrink: 0 }}>
            {/* Sizes inline: they hold even when the browser keeps an older stylesheet. */}
            <span className="bg-black/40 ring-1 ring-white/15" style={{ display: "flex", gap: 1, width: 36, height: 36, overflow: "hidden", borderRadius: 8 }}>
              {c.changes.map((ch) => ch.k
                ? <span key={ch.k} style={{ flex: "1 1 0%", height: "100%", backgroundImage: `url(/dd/ability/${c.id}${ch.k}.webp)`, backgroundSize: "36px 36px", backgroundPosition: "center" }} />
                : <span key="aa" className="bg-white/[0.1] font-cond font-bold text-ink/85" style={{ flex: "1 1 0%", height: "100%", display: "grid", placeItems: "center", fontSize: 9 }}>AA</span>)}
            </span>
            <span aria-hidden className="text-white" style={{ position: "absolute", right: -6, top: -6, display: "grid", placeItems: "center", width: 14, height: 14, borderRadius: 999, fontSize: 7, lineHeight: 1, boxShadow: "0 0 0 2px #161c19", background: v.bg }}>{v.sign}</span>
          </span>
          <span className="whitespace-nowrap font-cond text-xs font-bold tracking-[0.04em] text-mute">{c.changes.map((ch) => ch.k || "AA").join(" · ")}</span>
        </Link>
      </li>
    );
  };

  return (
    <div data-patch style={{ position: "relative", height: "100%" }}>
      <div style={{ display: "grid", gridTemplateColumns: wide ? "2fr 1fr" : "1fr 1fr", height: "100%" }}>
        <div className="patch-col" style={{ minWidth: 0, overflowY: "auto" }}>
          {head("text-accent", "▲", labels.buffs, buffs.length)}
          <ul className="space-y-0.5 px-1.5 pb-3" style={{ display: "grid", gridTemplateColumns: wide ? "1fr 1fr" : "1fr" }}>{buffs.map(row)}</ul>
        </div>
        <div className="patch-col" style={{ minWidth: 0, overflowY: "auto", borderLeft: "1px solid rgb(255 255 255 / 0.06)" }}>
          {head("text-enemy", "▼", labels.nerfs, nerfs.length)}
          <ul className="space-y-0.5 px-1.5 pb-3">{nerfs.map(row)}</ul>
          {adjusted.length > 0 && <>{head("text-mute", "◆", labels.adjusted, adjusted.length)}<ul className="space-y-0.5 px-1.5 pb-3">{adjusted.map(row)}</ul></>}
        </div>
      </div>
      {/* The detail of the hovered champion, on the half of the card the pointer is not in. */}
      {on && (
        <div role="status" data-instant={on.instant || undefined} className="pop pointer-events-none absolute inset-x-2 z-10 rounded-xl bg-night/95 p-3 shadow-[0_10px_28px_rgb(0_0_0/0.55)] ring-1 ring-white/15 backdrop-blur-xl" style={on.low ? { top: 8, transformOrigin: "top center" } : { bottom: 8, transformOrigin: "bottom center" }}>
          <p className="text-sm font-bold leading-tight">{on.c.name}</p>
          <ul className="mt-2 space-y-1.5">
            {on.c.changes.map((ch) => (
              <li key={ch.k || "aa"} className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[11px] font-semibold text-ink/90"><span className="font-cond font-bold text-accent-hi">{ch.k || "AA"}</span> {ch.k ? ch.name : labels.basic}</span>
                {ch.tags.map((g) => (
                  <span key={g.label} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-[3px] text-[11px] font-semibold leading-none ring-1 ${g.good === true ? "bg-accent/10 text-accent-hi ring-accent/25" : g.good === false ? "bg-enemy/10 text-enemy ring-enemy/30" : "bg-white/[0.06] text-mute ring-white/10"}`}>
                    {g.label}<span aria-hidden className="text-[9px]">{g.dir === "up" ? "▲" : g.dir === "down" ? "▼" : "◆"}</span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-[1.45] text-mute">{on.c.text}</p>
        </div>
      )}
    </div>
  );
}
