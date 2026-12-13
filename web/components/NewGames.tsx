"use client";
import { useEffect } from "react";

/**
 * Marks the games this browser has not shown before (after "Update", a game that just ended), so they get an
 * entrance animation. The ids already seen are kept per player in localStorage; the first visit marks nothing.
 */
export function NewGames({ puuid, ids }: { puuid: string; ids: string[] }) {
  useEffect(() => {
    const key = `tb-seen-${puuid}`;
    let seen: string[] | null = null;
    try { seen = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* storage off */ }
    if (seen) {
      const old = new Set(seen);
      for (const id of ids) if (!old.has(id)) document.querySelector(`[data-match="${CSS.escape(id)}"]`)?.classList.add("is-new");
    }
    try { localStorage.setItem(key, JSON.stringify([...new Set([...ids, ...(seen ?? [])])].slice(0, 300))); } catch { /* storage off */ }
  }, [puuid, ids]);
  return null;
}
