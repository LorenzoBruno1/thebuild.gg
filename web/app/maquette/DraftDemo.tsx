"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import type { Draft } from "./data";

/**
 * Mock-up L: the site's promise, playable. Pick who you play and what kind of team is in front: the enemy portraits
 * turn over and only the items that change are swapped, each with the reason it was picked. It runs by itself through
 * the enemy teams until someone touches it. Every build is what the site really recommends for that draft.
 */
export function DraftDemo({ draft, fr }: { draft: Draft; fr: boolean }) {
  const [c, setC] = useState(0);
  const [k, setK] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setK((v) => (v + 1) % draft.comps.length), 4200);
    return () => clearTimeout(t);
  }, [auto, k, draft.comps.length]);
  const champ = draft.champions[c], s = champ.scenes[k];
  const pct = `${(s.wr * 100).toFixed(1).replace(".", fr ? "," : ".")}${fr ? " %" : "%"}`;
  const reasons = [...new Set(s.items.flatMap((it) => (it.why ? [it.why] : [])))].map((why) => ({ why, names: s.items.filter((it) => it.why === why).map((it) => it.name).join(" + ") }));
  return (
    <div className="dd-card" onPointerDown={() => setAuto(false)} onKeyDown={() => setAuto(false)}>
      <div className="dd-top">
        <span className="dd-tag"><i aria-hidden />{fr ? "Exemple, à essayer" : "Example, try it"}</span>
        <span className="dd-wr"><b>{pct}</b>{fr ? `de victoires · ${s.games} parties` : `win rate · ${s.games} games`}</span>
      </div>

      <div className="dd-row">
        <p className="dd-label">{fr ? "Tu joues" : "You play"}</p>
        <div className="dd-chips" role="tablist">
          {draft.champions.map((x, n) => (
            <button key={x.id} type="button" role="tab" aria-selected={n === c} className={n === c ? "on" : ""} onClick={() => setC(n)}>
              <Icon kind="champion" id={x.id} alt="" size={26} className="dd-mini" />{x.name}<span>{x.roleLabel}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="dd-row">
        <p className="dd-label">{fr ? "En face" : "Against"}</p>
        <div className="dd-chips" role="tablist">
          {draft.comps.map((x, n) => (
            <button key={x.id} type="button" role="tab" aria-selected={n === k} className={n === k ? "on" : ""} onClick={() => setK(n)}>
              {x.label}{n === k && auto && <em className="dd-timer" aria-hidden />}
            </button>
          ))}
        </div>
      </div>
      <ul className="dd-foes">
        {s.enemyIds.map((id, n) => (
          <li key={`${k}-${id}`} style={{ "--n": n } as React.CSSProperties} title={s.enemies[n]}>
            <Icon kind="champion" id={id} alt={s.enemies[n]} size={56} className="dd-foe" tip />
            <span>{s.enemies[n]}</span>
          </li>
        ))}
      </ul>

      <div className="dd-arrow" aria-hidden><span>{fr ? "Le build conseillé" : "The recommended build"}</span></div>

      <ol className="dd-items">
        {s.items.map((it, n) => (
          <li key={`${n}-${it.id}`} className={it.why ? "adapt" : ""} style={{ "--n": n } as React.CSSProperties}>
            <Link href={`/item/${it.id}`} className="dd-orb orb" title={it.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/items-hd/${it.id}.webp`} alt={it.name} width={72} height={72} />
            </Link>
            <span>{it.name}</span>
          </li>
        ))}
      </ol>
      <ul className="dd-why">
        {reasons.map((r) => <li key={`${c}-${k}-${r.why}`}><b>{r.names}</b>{r.why}</li>)}
        {reasons.length === 0 && <li key={`${c}-${k}`}>{fr ? "Rien de spécial en face : le build le plus gagnant." : "Nothing special in front: the winningest build."}</li>}
      </ul>
    </div>
  );
}
