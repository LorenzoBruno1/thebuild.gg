import Link from "next/link";
import { DEFAULT_ELO, ELOS, type Elo } from "@/lib/matchups";

/** The rank filter of the counters and duel pages: plain links, so each bucket is a URL (canonical stays the default). */
export function EloFilter({ elo, href }: { elo: Elo; href: (q: string) => string }) {
  return (
    <nav aria-label="Rank" className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-mute">Rank</span>
      {(Object.keys(ELOS) as Elo[]).map((e) => (
        <Link key={e} href={href(e === DEFAULT_ELO ? "" : `elo=${e}`)} aria-current={e === elo ? "page" : undefined} rel="nofollow"
          className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${e === elo ? "bg-white/10 text-ink ring-label" : "text-mute ring-line hover:text-ink"}`}>
          {ELOS[e].label}
        </Link>
      ))}
    </nav>
  );
}
