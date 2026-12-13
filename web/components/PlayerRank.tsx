"use client";

import { useEffect, useRef, useState } from "react";
import { TierMark } from "./TierMark";

type R = { tier: string; division: string; lp: number } | null;
const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);
const NAMES: Record<string, Record<string, string>> = {
  fr: { IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant", MASTER: "Maître", GRANDMASTER: "Grand Maître", CHALLENGER: "Challenger" },
  en: { IRON: "Iron", BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", PLATINUM: "Platinum", EMERALD: "Emerald", DIAMOND: "Diamond", MASTER: "Master", GRANDMASTER: "Grandmaster", CHALLENGER: "Challenger" },
};
const ROMAN: Record<string, string> = { I: "1", II: "2", III: "3", IV: "4" };

// One request per game, shared by its ten slots.
const asked = new Map<string, Promise<Record<string, R>>>();
const load = (game: string, region: string, puuids: string[]) => {
  if (!asked.has(game)) {
    asked.set(game, fetch(`/api/ranks?region=${encodeURIComponent(region)}&p=${puuids.join(",")}`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => { asked.delete(game); return {}; }));
  }
  return asked.get(game)!;
};

/**
 * A player's solo rank in the 10-player table: the tier's crest and the division, in the tier's colour. Asked from Riot
 * only once the game is opened in the history; nothing shows while it loads or if Riot does not answer.
 */
export function PlayerRank({ game, region, puuid, puuids, lang }: { game: string; region: string; puuid: string; puuids: string[]; lang: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [r, setR] = useState<R | undefined>(undefined);
  useEffect(() => {
    const box = ref.current?.closest("details");
    if (!box) return;
    const go = () => { if (box.open) load(game, region, puuids).then((all) => setR(puuid in all ? all[puuid] : undefined)); };
    go();
    box.addEventListener("toggle", go);
    return () => box.removeEventListener("toggle", go);
  }, [game, region, puuid, puuids]);
  const names = NAMES[lang === "fr" ? "fr" : "en"];
  return (
    <span ref={ref} className="pr-slot">
      {r === undefined ? null : r === null ? (
        <span className="pr-none" title={lang === "fr" ? "Non classé" : "Unranked"}>—</span>
      ) : (
        <span className="pr-rank" title={`${names[r.tier] ?? r.tier}${APEX.has(r.tier) ? "" : ` ${r.division}`} · ${r.lp} LP`}>
          <TierMark tier={r.tier} size={11.5} style={{ height: 21 }} />
          <span>{APEX.has(r.tier) ? `${r.lp}` : (NAMES.en[r.tier] ?? r.tier)[0] + (ROMAN[r.division] ?? r.division)}</span>
        </span>
      )}
    </span>
  );
}
