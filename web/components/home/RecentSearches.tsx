"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { riotIdSlug } from "@/lib/regions";
import { useLang } from "@/components/LangProvider";

type Recent = { name: string; tag: string; region?: string };

/** The last Riot IDs searched on this device, one tap away. The row keeps its height when empty: no layout shift. */
export function RecentSearches() {
  const fr = useLang() === "fr";
  const [list, setList] = useState<Recent[]>([]);
  useEffect(() => {
    try {
      setList((JSON.parse(localStorage.getItem("tb-recent") ?? "[]") as Recent[]).slice(0, 4));
    } catch {}
  }, []);

  return (
    <div className="mt-3 flex h-7 items-center justify-center gap-1.5 overflow-hidden text-xs">
      {list.length > 0 && (
        <>
          <span className="font-cond text-[11px] font-bold uppercase tracking-[0.1em] text-mute">{fr ? "Récents" : "Recent"}</span>
          {list.map((p) => (
            <Link
              key={`${p.name}#${p.tag}`}
              href={`/game/${p.region ?? "euw"}/${riotIdSlug(p.name, p.tag)}`}
              className="max-w-[11rem] truncate bg-white/[0.06] px-2.5 py-1 text-ink ring-1 ring-white/10 transition-[box-shadow,transform] duration-150 ease-(--ease-out) hover:ring-accent active:scale-[0.97]"
            >
              {p.name}<span className="text-mute">#{p.tag}</span>
            </Link>
          ))}
        </>
      )}
    </div>
  );
}
