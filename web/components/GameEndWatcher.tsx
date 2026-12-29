"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * On the live page: checks every minute whether the game is over. When it is, a banner says the analysis is being
 * prepared, and as soon as Riot has the match, the game analysis opens by itself.
 */
export function GameEndWatcher({ region, puuid, gameId, profile, labels }: { region: string; puuid: string; gameId: number; profile: string; labels: { over: string; ready: string; open: string } }) {
  const router = useRouter();
  const [state, setState] = useState<"live" | "over" | "ready">("live");
  const [href, setHref] = useState<string | null>(null);
  useEffect(() => {
    let stop = false, timer = 0;
    const check = async () => {
      try {
        const r = await fetch(`/api/game-status?region=${region}&puuid=${encodeURIComponent(puuid)}&gameId=${gameId}`, { cache: "no-store" });
        const s = (await r.json()) as { live?: boolean; matchId?: string | null };
        if (stop) return;
        if (s.live === false) {
          setState(s.matchId ? "ready" : "over");
          if (s.matchId) {
            const to = `${profile}/match/${s.matchId}`;
            setHref(to);
            router.push(to);
            return;
          }
        }
      } catch { /* network hiccup: next round */ }
      if (!stop) timer = window.setTimeout(check, state === "live" ? 60_000 : 20_000);
    };
    timer = window.setTimeout(check, 60_000);
    return () => { stop = true; clearTimeout(timer); };
  }, [region, puuid, gameId, profile, router, state]);
  if (state === "live") return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-[calc(var(--tabbar-h)+20px)] z-50 mx-auto flex w-fit items-center gap-3 rounded-full bg-[#16201a]/95 px-5 py-2.5 text-sm font-semibold shadow-[0_10px_40px_-10px_rgb(0_0_0/0.9)] ring-1 ring-accent/40 backdrop-blur">
      <span aria-hidden className="size-2 rounded-full bg-accent motion-safe:animate-pulse" />
      {state === "over" ? labels.over : labels.ready}
      {href && <Link href={href} className="text-accent underline underline-offset-2">{labels.open}</Link>}
    </div>
  );
}
