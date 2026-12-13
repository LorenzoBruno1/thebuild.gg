"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { dict } from "@/lib/i18n";
import { useLang } from "./LangProvider";

const T = dict(
  { search: "Search a champion", none: (q: string) => `No champion matches “${q}”.` },
  { fr: { search: "Cherche un champion", none: (q) => `Aucun champion ne correspond à « ${q} ».` } },
);

type Champ = { id: string; name: string };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Searchable champion grid. Every tile is a plain link built by the server-provided
 * template ("{id}" is replaced), so picking works without extra client logic.
 */
export function ChampionPicker({
  champions, hrefTemplate = "", label, disabled = [], highlight = [], onPick,
}: { champions: Champ[]; hrefTemplate?: string; label: string; disabled?: string[]; highlight?: string[]; /** Pick in place (buttons) instead of following links. */ onPick?: (id: string) => void }) {
  const t = T[useLang()];
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const k = norm(q);
    return k ? champions.filter((c) => norm(c.name).includes(k) || norm(c.id).includes(k)) : champions;
  }, [q, champions]);

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="cap mb-1.5 block text-xs font-bold text-label">{label}</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.search}
          autoComplete="off"
          className="h-11 w-full rounded-full bg-white/5 px-4 text-ink ring-1 ring-white/10 placeholder:text-mute/80 focus:outline-none focus:ring-label"
        />
      </label>
      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-mute">{t.none(q)}</p>
      ) : (
        <ul className="grid max-h-[22rem] grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-1.5 overflow-y-auto pr-1">
          {shown.map((c) => {
            const off = disabled.includes(c.id);
            const on = highlight.includes(c.id);
            return (
              <li key={c.id}>
                {off ? (
                  <span aria-disabled className="block opacity-30">
                    <Tile c={c} />
                  </span>
                ) : onPick ? (
                  <button type="button" onClick={() => onPick(c.id)} aria-pressed={on} className={`block w-full rounded-2xl transition hover:-translate-y-0.5 hover:bg-white/10 ${on ? "ring-2 ring-accent" : ""}`}>
                    <Tile c={c} />
                  </button>
                ) : (
                  <Link href={hrefTemplate.replace("{id}", c.id)} scroll={false} className={`block rounded-2xl transition hover:-translate-y-0.5 hover:bg-white/10 ${on ? "ring-2 ring-accent" : ""}`}>
                    <Tile c={c} />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Tile({ c }: { c: Champ }) {
  return (
    <span className="flex flex-col items-center gap-1 p-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/dd/champion/${c.id}.webp`} alt="" width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 rounded-2xl bg-panel ring-1 ring-white/10" />
      <span className="w-full truncate text-center text-[11px] leading-tight text-ink/90">{c.name}</span>
    </span>
  );
}
