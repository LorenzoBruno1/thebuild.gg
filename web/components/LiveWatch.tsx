"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** While the "not in a game" screen is open, asks the server again now and then: the live page shows by itself once a game starts. */
export function LiveWatch({ every = 45_000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, every);
    return () => clearInterval(t);
  }, [router, every]);
  return null;
}
