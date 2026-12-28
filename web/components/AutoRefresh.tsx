"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// One timer for the whole page, however many parts ask for it: it runs while at least one is on screen.
let users = 0;
let timer: ReturnType<typeof setInterval> | undefined;
let refresh = () => {};

/**
 * Reloads the page's data every `every` ms while it is mounted and the tab is visible: for a profile whose history is
 * still being read, so the stats fill in by themselves. Renders nothing.
 */
export function AutoRefresh({ every = 30_000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    refresh = () => router.refresh();
    if (users++ === 0) timer = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, every);
    return () => {
      if (--users === 0) { clearInterval(timer); timer = undefined; }
    };
  }, [router, every]);
  return null;
}
