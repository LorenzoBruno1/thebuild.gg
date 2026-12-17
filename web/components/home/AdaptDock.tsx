"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Draft } from "./heroDrafts";
import { shots, type Shot } from "./shots";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;
// Where a new item flies in from, per seat: out of the field above, left and right.
const FROM: [number, number][] = [[-220, -260], [-90, -330], [40, -300], [-40, -300], [90, -330], [220, -260]];

/**
 * The home hero's proof, at the foot of the first screen. One champion, the enemy team it faces, and its build. Every
 * three seconds the enemy team changes and only the items that must change fly out and in: the build adapts in front of you.
 */
/** How long the bubble takes to fly from the field into the build, in ms. Keep in step with `.r-land` in home-hero.css. */
const FLIGHT = 560;

/**
 * One changed item, and it floats in the field around the name: that very bubble flies down into its seat, bending
 * around the wordmark instead of crossing the letters, and comes back to its place a moment later.
 */
function fly(itemId: number, seat: HTMLElement) {
  const spot = document.querySelector<HTMLElement>(`.r-spot[data-item="${itemId}"]`), orb = spot?.querySelector<HTMLElement>(".r-orb");
  if (!spot || !orb) return;
  const a = orb.getBoundingClientRect(), b = seat.getBoundingClientRect(), w = document.querySelector(".q-word")?.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const S = { x: a.left + a.width / 2, y: a.top + a.height / 2 }, E = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  // The point the path must pass through: beside the wordmark, on the bubble's own side, at the height of its foot.
  const left = w ? S.x < w.left + w.width / 2 : S.x < E.x;
  const W = w ? { x: left ? Math.min(w.left - 70, S.x) : Math.max(w.right + 70, S.x), y: w.bottom + 10 } : { x: (S.x + E.x) / 2, y: (S.y + E.y) / 2 };
  // A quadratic curve whose middle is that point.
  const C = { x: 2 * W.x - (S.x + E.x) / 2, y: 2 * W.y - (S.y + E.y) / 2 };
  const ghost = orb.cloneNode(true) as HTMLElement;
  ghost.className = "orb r-fly";
  ghost.removeAttribute("style");
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.appendChild(ghost);
  spot.classList.add("is-away");
  const N = 14, k = b.width / a.width;
  const frames = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N, u = 1 - t;
    const x = u * u * S.x + 2 * u * t * C.x + t * t * E.x, y = u * u * S.y + 2 * u * t * C.y + t * t * E.y;
    return { transform: `translate3d(${x - S.x}px, ${y - S.y}px, 0) scale(${1 + (k - 1) * t})` };
  });
  ghost.animate(frames, { duration: FLIGHT, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "forwards" });
  // Removed on a timer, not on the animation's end: a tab in the background never finishes it.
  setTimeout(() => ghost.remove(), FLIGHT + 40);
  setTimeout(() => spot.classList.remove("is-away"), FLIGHT + 900);
}

export function AdaptDock({ draft, fr, floating = [] }: { draft: Draft; fr: boolean; /** Items adrift in the field above (the ones a single change brings in). */ floating?: number[] }) {
  const list = useRef(shots(draft)).current;
  const [n, setN] = useState(0);
  const [prev, setPrev] = useState<Shot | null>(null);
  const held = useRef(false);
  // The mascot in its bubble jumps at the very moment the build changes. `single`: exactly one item changed, the only case that gets a small effect.
  const [cast, setCast] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    if (list.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const id = setInterval(() => {
      if (held.current || document.hidden) return;
      const from = cur.current, to = (from + 1) % list.length;
      cur.current = to;
      setPrev(list[from]); setN(to); setCast((c) => c + 1);
      timers.push(setTimeout(() => setCast(0), 900));
    }, 3600);
    return () => { clearInterval(id); timers.forEach(clearTimeout); };
  }, [list]);
  const s = list[n];
  if (!s) return null;
  const single = !!prev && prev.items.filter((it, i) => it.id !== s.items[i]?.id).length === 1;
  // The seat that changed alone, when its new item is one of the field's bubbles: that bubble flies in.
  const build = useRef<HTMLOListElement>(null);
  const seat = single ? s.items.findIndex((it, i) => it.id !== prev!.items[i]?.id) : -1;
  const flies = seat >= 0 && floating.includes(s.items[seat].id);
  useEffect(() => {
    const li = flies ? build.current?.children[seat] : null;
    if (li) fly(s.items[seat].id, li as HTMLElement);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return (
    <div className="r-dock" onPointerEnter={() => (held.current = true)} onPointerLeave={() => (held.current = false)}>
      {/* The mascot in its soap bubble, three-quarter view, above the end of the build. The bubble stays put; the chick
          inside dips toward the build at the very moment the items change, as if dropping one off. Three layers: the
          bubble's film behind, the chick (kept inside the bubble), and the bubble's rim again in front of it. */}
      <div className="r-perch" aria-hidden>
        <div className={`r-chick${cast > 0 ? " is-cast" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="r-bubble" src="/mascot/poussin-bulle-vide-256.webp" alt="" width={95} height={95} draggable={false} />
          <span className="r-bird-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="r-bird" src="/mascot/poussin-bulle-seul-256.webp" alt="" width={95} height={95} draggable={false} />
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="r-bubble is-rim" src="/mascot/poussin-bulle-vide-256.webp" alt="" width={95} height={95} draggable={false} />
        </div>
      </div>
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
      <ol ref={build} className="r-build" aria-label={fr ? `Build de ${s.champion}` : `${s.champion}'s build`}>
        {s.items.map((it, i) => {
          const old = prev?.items[i], changed = !!old && old.id !== it.id;
          return (
            <li key={i} style={css({ "--i": i, "--fx": `${FROM[i % 6][0]}px`, "--fy": `${FROM[i % 6][1]}px` })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {changed && <span key={`o${old.id}${n}`} className="r-item r-out orb" aria-hidden><img src={`/items-hd/${old.id}.webp`} alt="" width={56} height={56} /></span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span key={it.id} className={`r-item orb${changed ? (flies ? " r-land" : " r-in") : ""}${changed && single ? " r-one" : ""}`} title={it.name}><img src={`/items-hd/${it.id}.webp`} alt={it.name} width={56} height={56} /></span>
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
