import SCALING from "@/data/scaling.json";
import { sheet } from "@/lib/dd";
import { ROLE_LABEL } from "@/lib/matchups";
import type { ChampInfo as Champion, Role } from "@/lib/recommend";
import type { Lang } from "@/lib/i18n";
import { RoleIcon } from "./Draft";

/**
 * The front line of the live-game page, between the enemy team (above) and yours (below): for each lane, who should
 * win it. Your colour rises from below, theirs comes down from above: the higher the blue, the more your side should
 * push. One line only, so the players' rows keep their height; the guessed-roles note sits here, since the lanes rest on it.
 *
 * Measured on the two champions, not on this duel: their start-of-game rating (data/sheets.json, out of 5) and how
 * often each wins short games, under 25 minutes (data/scaling.json).
 */

const T = {
  en: {
    title: "Who wins their lane",
    wins: (name: string) => `${name} wins the lane`, even: "even lane",
    how: "From both champions: their strength at the start of the game and how often they win short games. Not measured on this duel.",
  },
  fr: {
    title: "Qui gagne sa lane",
    wins: (name: string) => `${name} gagne la lane`, even: "lane égale",
    how: "D'après les deux champions : leur force en début de partie et leurs victoires dans les parties courtes. Pas mesuré sur ce duel précis.",
  },
};

const SHORT = SCALING.champions as Record<string, { short: number | null; shortGames: number }>;
/** Below this many short games, a champion's win rate there says too little. */
const MIN_GAMES = 100;
/** A gap this small reads as even. */
const EVEN = 0.15;

const clamp = (x: number) => Math.max(-1, Math.min(1, x));

/**
 * From the ally's side, -1 to 1: who is stronger at the start of the game. The sheets' rating gap (3 points is a big
 * one) weighs 60 %, the win-rate gap in short games (6 points is a big one) 40 %; either alone when the other is missing.
 */
export function laneEdge(ally: Champion, foe: Champion): number {
  const sa = sheet(ally.id), sb = sheet(foe.id);
  const rated = sa && sb ? clamp((sa.early - sb.early) / 3) : null;
  const la = SHORT[ally.key], lb = SHORT[foe.key];
  const ok = (c: typeof la) => c && c.short != null && c.shortGames >= MIN_GAMES;
  const played = ok(la) && ok(lb) ? clamp((la.short! - lb.short!) / 0.06) : null;
  if (rated !== null && played !== null) return 0.6 * rated + 0.4 * played;
  return rated ?? played ?? 0;
}

export type Lane = { role: Role; ally: Champion; foe: Champion };

/** Both teams in the same role order: lane i is ally i against enemy i. `note`: the guessed-roles mention and its tooltip. */
export function LaneFront({ lanes, lang, note }: { lanes: Lane[]; lang: Lang; note?: { text: string; tip: string } }) {
  const t = T[lang];
  return (
    <section className="lf" aria-label={t.title}>
      <p className="lf-head">
        <span className="lf-title" title={t.how}>{t.title}</span>
        {note && <span className="lf-note" title={note.tip}>{note.text}</span>}
      </p>
      <ul className="lf-cols">
        {lanes.map((l) => {
          const e = laneEdge(l.ally, l.foe);
          const text = `${ROLE_LABEL[l.role]} : ${Math.abs(e) < EVEN ? t.even : t.wins((e > 0 ? l.ally : l.foe).name)}.`;
          // Blue fills from the bottom: 50 % is even, the most a lane can show is 92 % or 8 %.
          return (
            <li key={l.role} title={text}>
              <i className="lf-bar" aria-hidden style={{ "--p": `${50 + 42 * e}%` } as React.CSSProperties} />
              <RoleIcon role={l.role} className="lf-role" />
              <span className="sr-only">{text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
