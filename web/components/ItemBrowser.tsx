"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Coins } from "@/components/GoldIcon";

export type BrowserItem = { id: number; name: string; gold: string; games: string; guide: boolean; cats: string[] };
export type CatGroup = { key: string; label: string; cats: Tile[] };
type Tile = { key: string; label: string };

/** Folds accents and case, so "echo" finds "Écho de Luden". */
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * The items list with a search field and a menu of what the items do (damage, survival, utility). Everything shows
 * at first; one effect at a time narrows the list, and the search works within it.
 */
export function ItemBrowser({ items, groups, start, t }: {
  items: BrowserItem[]; groups: CatGroup[]; start: string;
  t: { all: string; search: string; guide: string; none: string; one: string; many: string; filter: string };
}) {
  const [cat, setCat] = useState(groups.some((g) => g.cats.some((c) => c.key === start)) ? start : "all");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const k = fold(q.trim());
    return items.filter((i) => (cat === "all" || i.cats.includes(cat)) && (!k || fold(i.name).includes(k)));
  }, [items, cat, q]);
  const pick = (k: string) => {
    setCat(k);
    history.replaceState(null, "", k === "all" ? "/item" : `/item?kind=${k}`);
  };

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex h-11 w-full max-w-md items-center gap-2.5 rounded-full bg-white/5 px-4 ring-1 ring-white/10 focus-within:ring-2 focus-within:ring-label sm:w-80">
          <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-mute"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span className="sr-only">{t.search}</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-mute focus:outline-none" />
        </label>
        <span className="text-xs text-mute" aria-live="polite">{shown.length} {shown.length > 1 ? t.many : t.one}</span>
      </div>

      <nav aria-label={t.filter} className="it-menu mt-4">
        {/* First: everything; then one column per family, the rest (boots, wards, potions, pets) last. */}
        <div className="it-col">
          <span className="it-label">{t.filter}</span>
          <TileButton tile={{ key: "all", label: t.all }} on={cat === "all"} pick={pick} />
        </div>
        {groups.map((g) => (
          <div key={g.key} className={`it-col is-${g.key}`}>
            <span className="it-label">{g.label}</span>
            {g.cats.map((c) => <TileButton key={c.key} tile={c} on={cat === c.key} pick={pick} />)}
          </div>
        ))}
      </nav>

      {shown.length ? (
        <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2.5">
          {shown.map((i) => (
            <li key={i.id}>
              <Link href={`/item/${i.id}`} className="it-card group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/items-hd/${i.id}.webp`} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-sm font-semibold">{i.name}</span>
                  <span className="mt-0.5 block text-xs text-mute"><Coins value={i.gold} size={11} /> · {i.games}</span>
                </span>
                {i.guide && <span className="rounded bg-accent/15 px-1.5 py-0.5 font-cond text-[11px] font-bold uppercase tracking-[0.06em] text-accent">{t.guide}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-sm text-mute">{t.none}</p>
      )}
    </>
  );
}

/** One effect of the menu: just its name. */
function TileButton({ tile, on, pick }: { tile: Tile; on: boolean; pick: (k: string) => void }) {
  return (
    <button type="button" onClick={() => pick(tile.key)} aria-pressed={on} className="it-tile">
      <span className="it-name">{tile.label}</span>
    </button>
  );
}
