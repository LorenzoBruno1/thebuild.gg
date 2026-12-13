"use client";

import { useState } from "react";

type Factor = "gold" | "momentum" | "towers" | "dragons" | "baron" | "comp";
type Minute = { minute: number; chance: number; parts: Record<Factor, number> };

const ORDER: Factor[] = ["gold", "momentum", "towers", "dragons", "baron", "comp"];
const NAMES: Record<string, Record<Factor, string>> = {
  fr: { gold: "Or", momentum: "Momentum (kills et Nashor récents)", towers: "Tours et inhibiteurs", dragons: "Dragons et âme", baron: "Buff du Nashor", comp: "Compos (early ou late game)" },
  en: { gold: "Gold", momentum: "Momentum (recent kills and Barons)", towers: "Towers and inhibitors", dragons: "Dragons and soul", baron: "Baron buff", comp: "Comps (early or late game)" },
};
const logit = (p: number) => Math.log(p / (1 - p));

/**
 * Your team's chances of winning, one bar per minute: green above 50 %, red below. Hovering or tapping a minute shows
 * what weighed at that moment, each factor as the points of chance it adds or takes away.
 */
export function WinChart({ data, lang }: { data: Minute[]; lang: string }) {
  const fr = lang === "fr";
  const [at, setAt] = useState(data.length - 1);
  const cur = data[at];
  if (!cur) return null;
  const pct = (p: number) => `${Math.round(p * 100)} %`;
  const z = logit(cur.chance);
  // A factor's weight in points of chance: the gap to 50 % shared out in proportion to what each factor adds, so the
  // points add up to the chance shown.
  const share = (f: Factor) => (Math.abs(z) < 1e-9 ? 0 : ((cur.chance - 0.5) * cur.parts[f]) / z);
  const best = data.reduce((b, d, i) => (d.chance > data[b].chance ? i : b), 0);
  const worst = data.reduce((b, d, i) => (d.chance < data[b].chance ? i : b), 0);
  return (
    <div className="wc">
      <div className="wc-plot" onMouseLeave={() => setAt(data.length - 1)}>
        <span className="wc-mid" aria-hidden><i>50 %</i></span>
        {data.map((d, i) => (
          <button key={d.minute} type="button" className={`wc-bar ${d.chance >= 0.5 ? "is-up" : "is-down"}${i === at ? " is-on" : ""}`}
            onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)}
            aria-label={`${d.minute} min : ${pct(d.chance)}`}>
            <span style={{ height: `${Math.max(2, d.chance * 100)}%` }}>
              {(i === best || i === worst) && <em>{pct(d.chance)}</em>}
            </span>
          </button>
        ))}
      </div>
      <div className="wc-axis" aria-hidden>
        {data.map((d) => <span key={d.minute}>{d.minute % 5 === 0 ? `${d.minute}:00` : ""}</span>)}
      </div>
      <div className="wc-why" style={{ "--glow": cur.chance >= 0.5 ? "var(--color-accent-hi)" : "#ef6b6b" } as React.CSSProperties}>
        <p className="wc-now"><b className={cur.chance >= 0.5 ? "is-up" : "is-down"}>{pct(cur.chance)}</b> {fr ? `de chances de gagner à ${cur.minute} min` : `chance to win at ${cur.minute} min`}</p>
        <ul>
          {ORDER.map((f) => {
            const v = share(f), n = Math.round(v * 100);
            return (
              <li key={f} className={`is-${f}`}>
                <span>{NAMES[fr ? "fr" : "en"][f]}</span>
                <b className={n > 0 ? "is-up" : n < 0 ? "is-down" : ""}>{n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0"}</b>
              </li>
            );
          })}
        </ul>
        {/* What the comp line means at this minute, in words. */}
        {Math.abs(share("comp")) >= 0.005 && (
          <p className="wc-comp">
            {share("comp") > 0
              ? fr ? `Ta compo est plus forte ${cur.minute < 25 ? "en début de partie" : "en fin de partie"} que la leur.` : `Your comp is stronger ${cur.minute < 25 ? "early" : "late"} than theirs.`
              : fr ? `Leur compo est plus forte ${cur.minute < 25 ? "en début de partie" : "en fin de partie"} que la tienne.` : `Their comp is stronger ${cur.minute < 25 ? "early" : "late"} than yours.`}
            {fr ? " Elle pèse au plus 8 points, et ne compte pas avant les premières minutes." : " It weighs 8 points at most, and nothing in the first minutes."}
          </p>
        )}
      </div>
    </div>
  );
}
