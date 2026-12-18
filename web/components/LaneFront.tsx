import SCALING from "@/data/scaling.json";
import { sheet } from "@/lib/dd";
import { ROLE_LABEL } from "@/lib/matchups";
import type { ChampInfo as Champion, Role } from "@/lib/recommend";
import type { Lang } from "@/lib/i18n";
import { RoleIcon } from "./Draft";

/**
 * The front line of the live-game page, between the enemy team (above) and yours (below): for each lane, who should
 * win the start of the game and who the end. Your colour rises from below, theirs comes down from above: the higher
 * the blue, the more your side should push. A wide bar for the start, a thin one for late game.
 *
 * Measured on the two champions, not on this duel: their sheets (data/sheets.json, start and late ratings out of 5)
 * and how often each wins short games (under 25 minutes) and long ones (over 32), from data/scaling.json.
 */

const T = {
  en: {
    title: "Who wins their lane", early: "start", late: "late game",
    wins: (name: string, phase: "early" | "late") => `${name} wins the ${phase === "early" ? "start" : "late game"}`,
    even: (phase: "early" | "late") => (phase === "early" ? "even start" : "even late game"),
    how: "From both champions: their strength at the start and late, and how often they win short and long games. Not measured on this duel.",
  },
  fr: {
    title: "Qui gagne sa lane", early: "début", late: "fin",
    wins: (name: string, phase: "early" | "late") => `${name} gagne ${phase === "early" ? "le début" : "la fin"}`,
    even: (phase: "early" | "late") => (phase === "early" ? "début égal" : "fin égale"),
    how: "D'après les deux champions : leur force en début et en fin de partie, et leurs victoires dans les parties courtes et longues. Pas mesuré sur ce duel précis.",
  },
};

const LENGTH = SCALING.champions as Record<string, { short: number | null; long: number | null; shortGames: number; longGames: number }>;
/** Below this many short (or long) games, a champion's win rate there says too little. */
const MIN_GAMES = 100;
/** A gap this small reads as even. */
const EVEN = 0.15;

const clamp = (x: number) => Math.max(-1, Math.min(1, x));

/**
 * From the ally's side, -1 to 1: who is stronger at that time of the game. The sheets' rating gap (3 points is a big
 * one) weighs 60 %, the win-rate gap in games of that length (6 points is a big one) 40 %; either alone when the other is missing.
 */
export function edge(ally: Champion, foe: Champion, phase: "early" | "late"): number {
  const field = phase === "early" ? "early" : "scaling", time = phase === "early" ? "short" : "long";
  const sa = sheet(ally.id), sb = sheet(foe.id);
  const rated = sa && sb ? clamp((sa[field] - sb[field]) / 3) : null;
  const la = LENGTH[ally.key], lb = LENGTH[foe.key];
  const ok = (c: typeof la) => c && c[time] != null && c[`${time}Games`] >= MIN_GAMES;
  const played = ok(la) && ok(lb) ? clamp((la[time]! - lb[time]!) / 0.06) : null;
  if (rated !== null && played !== null) return 0.6 * rated + 0.4 * played;
  return rated ?? played ?? 0;
}

export type Lane = { role: Role; ally: Champion; foe: Champion };

/** Both teams in the same role order: lane i is ally i against enemy i. */
export function LaneFront({ lanes, lang }: { lanes: Lane[]; lang: Lang }) {
  const t = T[lang];
  const say = (l: Lane, phase: "early" | "late", e: number) => (Math.abs(e) < EVEN ? t.even(phase) : t.wins((e > 0 ? l.ally : l.foe).name, phase));
  return (
    <section className="lf" aria-label={t.title}>
      <p className="lf-head" title={t.how}>
        <span>{t.title}</span>
        <span className="lf-key"><i className="is-early" />{t.early}<i className="is-late" />{t.late}</span>
      </p>
      <ul className="lf-cols">
        {lanes.map((l) => {
          const early = edge(l.ally, l.foe, "early"), late = edge(l.ally, l.foe, "late");
          const text = `${ROLE_LABEL[l.role]} : ${say(l, "early", early)}, ${say(l, "late", late)}.`;
          // Blue fills from the bottom: 50 % is even, the most a lane can show is 92 % or 8 %.
          const fill = (e: number) => ({ "--p": `${50 + 42 * e}%` }) as React.CSSProperties;
          return (
            <li key={l.role} title={text}>
              <span className="lf-bars" aria-hidden><i className="is-early" style={fill(early)} /><i className="is-late" style={fill(late)} /></span>
              <span className="lf-role" aria-hidden><RoleIcon role={l.role} className="size-[11px]" />{ROLE_LABEL[l.role]}</span>
              <span className="sr-only">{text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
