"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Draft } from "./data";

type Shot = { key: string; champion: string; championId: string; roleLabel: string; comp: string; enemyIds: string[]; items: { id: number; name: string }[] };
const css = (v: Record<string, string | number>) => v as React.CSSProperties;
// Where a new item flies in from, per seat: out of the field above, left and right.
const FROM: [number, number][] = [[-220, -260], [-90, -330], [40, -300], [-40, -300], [90, -330], [220, -260]];

/** Every champion against every enemy team, each item kept on the seat it already had so only what changes moves. */
function shots(d: Draft): Shot[] {
  const out: Shot[] = [];
  let seats: number[] = [];
  d.champions.forEach((c) => c.scenes.forEach((s, k) => {
    const ids = s.items.map((it) => it.id), next: (number | null)[] = seats.map((id) => (ids.includes(id) ? id : null));
    while (next.length < ids.length) next.push(null);
    const rest = ids.filter((id) => !next.includes(id));
    seats = next.slice(0, ids.length).map((id) => id ?? rest.shift()!);
    // A team that calls for the very same build as the one just shown would look like nothing happened: skip it.
    const last = out[out.length - 1];
    if (last && last.championId === c.id && last.items.every((it, i) => it.id === seats[i])) return;
    out.push({ key: `${c.id}-${k}`, champion: c.name, championId: c.id, roleLabel: c.roleLabel, comp: d.comps[k]?.label ?? "", enemyIds: s.enemyIds, items: seats.map((id) => s.items.find((it) => it.id === id)!) });
  }));
  return out;
}

/**
 * Mock-up R: the proof, at the foot of the first screen. One champion, the enemy team it faces, and its build. Every
 * three seconds the enemy team changes and only the items that must change fly out and in: the build adapts in front of you.
 */
export function AdaptDock({ draft, fr }: { draft: Draft; fr: boolean }) {
  const list = useRef(shots(draft)).current;
  const [n, setN] = useState(0);
  const [prev, setPrev] = useState<Shot | null>(null);
  const held = useRef(false);
  useEffect(() => {
    if (list.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => { if (!held.current && !document.hidden) setN((v) => { setPrev(list[v]); return (v + 1) % list.length; }); }, 3200);
    return () => clearInterval(id);
  }, [list]);
  const s = list[n];
  if (!s) return null;
  return (
    <div className="r-dock glass" onPointerEnter={() => (held.current = true)} onPointerLeave={() => (held.current = false)}>
      <div className="r-who">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={s.championId} className="r-face" src={`/dd/champion/${s.championId}.webp`} alt="" width={56} height={56} />
        <p key={s.championId + "t"}><b>{s.champion}</b><span>{s.roleLabel}</span></p>
      </div>
      <div className="r-vs">
        <span className="r-tag">{fr ? "contre" : "against"}</span>
        <div key={s.key} className="r-foes">
          {s.enemyIds.map((id, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={id} src={`/dd/champion/${id}.webp`} alt="" width={34} height={34} style={css({ "--i": i })} />
          ))}
        </div>
      </div>
      <ol className="r-build" aria-label={fr ? `Build de ${s.champion}` : `${s.champion}'s build`}>
        {s.items.map((it, i) => {
          const old = prev?.items[i], changed = !!old && old.id !== it.id;
          return (
            <li key={i} style={css({ "--i": i, "--fx": `${FROM[i % 6][0]}px`, "--fy": `${FROM[i % 6][1]}px` })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {changed && <span key={`o${old.id}${n}`} className="r-item r-out orb" aria-hidden><img src={`/items-hd/${old.id}.webp`} alt="" width={56} height={56} /></span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span key={it.id} className={`r-item orb${changed ? " r-in" : ""}`} title={it.name}><img src={`/items-hd/${it.id}.webp`} alt={it.name} width={56} height={56} /></span>
            </li>
          );
        })}
      </ol>
      <Link href={`/build/${s.championId}`} className="e-go r-go">{fr ? "Voir le build" : "See the build"}
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 8h10M9 4l4 4-4 4" /></svg>
      </Link>
    </div>
  );
}
