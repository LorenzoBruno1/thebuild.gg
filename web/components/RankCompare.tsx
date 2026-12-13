"use client";

/**
 * What the game is measured against: the other players of the game, or the players of a rank at the same position
 * (data/benchmarks). Switches which set of cards the summary shows; a rank without data stays listed, greyed.
 */
const RANKS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER"];
const NAMES: Record<string, Record<string, string>> = {
  fr: { IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant", MASTER: "Master+" },
  en: { IRON: "Iron", BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", PLATINUM: "Platinum", EMERALD: "Emerald", DIAMOND: "Diamond", MASTER: "Master+" },
};

export function RankCompare({ lang, ranks }: { lang: string; ranks: string[] }) {
  const fr = lang === "fr";
  const has = new Set(ranks);
  return (
    <label className="gs-select">
      <select defaultValue="game" aria-label={fr ? "Comparé à" : "Compared with"} onChange={(e) => { const box = e.currentTarget.closest<HTMLElement>(".gs"); if (box) box.dataset.cmp = e.currentTarget.value; }}>
        <option value="game">{fr ? "Les joueurs de la partie" : "Players of this game"}</option>
        {RANKS.map((r) => <option key={r} value={r} disabled={!has.has(r)}>{has.has(r) ? NAMES[fr ? "fr" : "en"][r] : `${NAMES[fr ? "fr" : "en"][r]} · ${fr ? "bientôt" : "soon"}`}</option>)}
      </select>
      <svg aria-hidden viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6 4 4 4-4" /></svg>
    </label>
  );
}
