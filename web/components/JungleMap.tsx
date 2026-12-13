"use client";

import { useRef, useState } from "react";

/** Jungle camps of the blue team, in % of the Summoner's Rift minimap (blue base bottom left). The red team's camps are the mirror. */
const CAMPS = {
  gromp: [14, 43.5], blue: [25.6, 47], wolves: [25.6, 56.3], raptors: [47.1, 63.7], red: [52.5, 73.1], krugs: [56.5, 81.8],
  // Crabs are placed up the river from the pits, where nothing hides them.
  scuttleTop: [21, 22.5], scuttleBot: [79, 77.5],
} as const;
export type Camp = keyof typeof CAMPS;
type Lane = "TOP" | "MIDDLE" | "BOTTOM";
// Each monster is drawn as its silhouette (public/map, used as a mask) filled with one colour: file, height in px at full size, width / height.
const ART: Record<Camp, [string, number, number]> = {
  gromp: ["gromp", 40, 1.07], blue: ["blue", 46, 1.39], wolves: ["wolves", 42, 0.76], raptors: ["raptors", 40, 0.85],
  red: ["red", 46, 1.3], krugs: ["krugs", 42, 0.86], scuttleTop: ["crab", 32, 1.09], scuttleBot: ["crab", 32, 1.09],
};
const EPICS = [["baron", 33.2, 29.6, 74, 0.64, "#b79cf2"], ["dragon", 67.4, 70.4, 52, 1.72, "#8fe07a"]] as const;
// Camps take their side's colour: blue side (bottom left) in blue, red side in red. River crabs belong to no one: white. Baron violet, dragon green.
const BLUE = "#7fb6ee", RED = "#ee8275", NEUTRAL = "#f2f5f1";
const fig = (file: string, h: number, ratio: number, color: string) => ({
  "--c": color, height: `calc(${h}px * var(--s))`, width: `calc(${h * ratio}px * var(--s))`,
  WebkitMaskImage: `url(/map/${file}.webp)`, maskImage: `url(/map/${file}.webp)`,
}) as React.CSSProperties;
// Where each lane's share stands, and the lane itself (for its glow).
const LANE_AT: Record<Lane, [number, number]> = { TOP: [10.5, 10.5], MIDDLE: [50, 50], BOTTOM: [89.5, 89.5] };
const LANE_D: Record<Lane, string> = { TOP: "M10.5 70 L10.5 22 Q10.5 10.5 22 10.5 L70 10.5", MIDDLE: "M27 73 L73 27", BOTTOM: "M30 89.5 L78 89.5 Q89.5 89.5 89.5 78 L89.5 30" };
// The river stops on each side of mid lane: it never runs over it.
const RIVER = ["M14 18 Q24 22 32 29.5 Q38 35 42.5 43", "M57.5 57 Q62 65 67.5 70.5 Q76 78 86 82"];

// Blue side's buildings, in % of the map (the red side's are the mirror): nexus, its two towers, three inhibitors, then the towers of each lane.
const BUILDINGS: [kind: "nexus" | "tower" | "inhib", x: number, y: number][] = [
  ["nexus", 10.4, 88.9], ["tower", 11.8, 84.9], ["tower", 14.7, 87.8],
  ["inhib", 7.9, 76], ["inhib", 21.5, 78.5], ["inhib", 23.2, 91.7],
  ["tower", 7.9, 71.2], ["tower", 10.2, 54.9], ["tower", 6.6, 29.8],
  ["tower", 24.5, 75.1], ["tower", 34, 67.7], ["tower", 39.3, 57],
  ["tower", 28.8, 91.6], ["tower", 46.5, 90], ["tower", 70.6, 93.1],
];

export type Route = { label: string; note?: string; camps: Camp[] };

const at = (c: Camp, enemy = false) => (enemy ? [100 - CAMPS[c][0], 100 - CAMPS[c][1]] : CAMPS[c]) as readonly [number, number];

/**
 * The Summoner's Rift as a relief board in the site's greens: the map lies flat in 3D, monsters and lane tags stand on it.
 * The board is seen like the in-game minimap (blue base bottom left), leaned back a little. It does not move; a soft light follows the pointer on its surface. Lanes glow by their share of first kills; a route, when given, is drawn camp by camp.
 */
export function JungleMap({ lanes, best, laneNames, campNames, epicNames, routes = [], caption, laneWin, starts = [], startLabel = "Start", winLabel = "win", simple = false }: {
  lanes: Record<Lane, number>; best: Lane; laneNames: Record<Lane, string>; campNames: Record<Camp, string>; epicNames: { baron: string; dragon: string };
  routes?: Route[]; caption?: string;
  /** Win rate of the games whose first gank went to each lane: shown under the lane's share. */
  laneWin?: Partial<Record<Lane, number>>;
  /** Where the jungler starts, most played first (blue side camps): the first one is marked on the map, a second one more softly. */
  starts?: { camp: Camp; share: number }[]; startLabel?: string; winLabel?: string;
  /** Calm board: no towers or inhibitors, only the nexuses and the monsters, so the lanes and camps read first. */
  simple?: boolean;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [r, setR] = useState(0);
  const [lane, setLane] = useState<Lane | null>(null);
  const route = routes[r];
  const d = route ? `M${route.camps.map((c) => at(c).join(" ")).join(" L")}` : "";
  const light = (e: React.PointerEvent) => {
    // The board is only leaned back, so its on-screen box maps straight onto its own surface.
    const b = board.current!.getBoundingClientRect();
    board.current!.style.setProperty("--mx", `${(((e.clientX - b.left) / b.width) * 100).toFixed(1)}%`);
    board.current!.style.setProperty("--my", `${(((e.clientY - b.top) / b.height) * 100).toFixed(1)}%`);
  };
  const pct = (v: number) => `${Math.round(v * 100)} %`;
  return (
    <div className="jm">
      {routes.length > 1 && (
        <div className="jm-tabs" role="tablist">
          {routes.map((x, i) => (
            <button key={x.label} role="tab" aria-selected={i === r} className={i === r ? "is-on" : ""} onClick={() => setR(i)}>
              {x.label}{x.note && <span>{x.note}</span>}
            </button>
          ))}
        </div>
      )}
      <div className="jm-stage" onPointerMove={light}>
        <div className="jm-halo" aria-hidden />
        <div ref={board} className="jm-board">
          <div className="jm-slab" aria-hidden />
          {[5, 4, 3, 2, 1].map((z) => <div key={z} className="jm-ext" style={{ "--z": z } as React.CSSProperties} aria-hidden />)}
          <div className="jm-top" aria-hidden />
          <div className="jm-glow" aria-hidden />
          <svg className="jm-svg" viewBox="0 0 100 100" aria-hidden>
            {RIVER.map((x) => <path key={x} d={x} className="jm-river" />)}
            <circle cx="33.2" cy="29.6" r="4.6" className="jm-pit" /><circle cx="67.4" cy="70.4" r="4.6" className="jm-pit" />
            {(Object.keys(LANE_D) as Lane[]).map((l) => (
              <path key={l} d={LANE_D[l]} className={`jm-lane ${l === best ? "is-best" : ""} ${l === lane ? "is-hot" : ""}`} style={{ strokeWidth: 0.8 + lanes[l] * 4.5 }} />
            ))}
            {route && (
              <g key={r}>
                <path d={d} pathLength={1} className="jm-route" />
                <circle r="1.5" className="jm-runner"><animateMotion dur="3.6s" repeatCount="indefinite" path={d} /></circle>
              </g>
            )}
          </svg>
          {/* Each base: small light buildings standing on the board. A crystal for the nexus, thin towers on the lanes, flat rings for the inhibitors. */}
          {[false, true].flatMap((enemy) => BUILDINGS.filter(([kind]) => !simple || kind === "nexus").map(([kind, bx, by], n) => {
            const x = enemy ? 100 - bx : bx, y = enemy ? 100 - by : by;
            return (
              <span key={`${enemy}${n}`} className={`jm-camp jm-bld ${enemy ? "is-enemy" : "is-ally"}`} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden>
                {kind === "inhib" ? <i className="jm-inhib" /> : kind === "tower" ? <span className="jm-up"><i className="jm-tower" /></span> : (
                  <>
                    {/* The nexus as in game, seen low: a stone ring flat on the board with four gold ornaments and a glowing pool, a short crystal rising from it.
                        Plain HTML, no SVG: Safari drops an SVG that is transformed in 3D. */}
                    <span className="jm-nx">{[45, 135, 225, 315].map((a) => <b key={a} style={{ "--a": `${a}deg` } as React.CSSProperties} />)}</span>
                    <span className="jm-up"><i className="jm-crystal" /></span>
                  </>
                )}
              </span>
            );
          }))}
          {(Object.keys(CAMPS) as Camp[]).flatMap((c, i) => (c.startsWith("scuttle") ? [false] : [false, true]).map((enemy) => {
            const [x, y] = at(c, enemy), n = !enemy && route ? route.camps.indexOf(c) : -1;
            const st = enemy ? -1 : starts.findIndex((s) => s.camp === c);
            return (
              <span key={`${c}${enemy}`} className={`jm-camp ${enemy ? "is-enemy" : ""} ${n >= 0 ? "is-path" : ""} ${route && n < 0 ? "is-off" : ""} ${st === 0 ? "is-start" : st > 0 ? "is-start2" : ""}`} style={{ left: `${x}%`, top: `${y}%`, "--k": i } as React.CSSProperties}>
                <i className="jm-shadow" />
                <span className="jm-up">
                  {st >= 0 ? <span className="jm-start">{st === 0 && <>{startLabel} </>}<b>{pct(starts[st].share)}</b></span> : <span className="jm-name">{campNames[c]}</span>}
                  {n >= 0 && <b className="jm-step" style={{ "--k": n } as React.CSSProperties}>{n + 1}</b>}
                  <span className="jm-figw"><span className="jm-fig" role="img" aria-label={campNames[c]} style={fig(ART[c][0], ART[c][1], ART[c][2], c.startsWith("scuttle") ? NEUTRAL : enemy ? RED : BLUE)} /></span>
                </span>
              </span>
            );
          }))}
          {EPICS.map(([k, x, y, h, ratio, color], i) => (
            <span key={k} className="jm-camp is-epic" style={{ left: `${x}%`, top: `${y}%`, "--k": 8 + i } as React.CSSProperties}>
              <i className="jm-shadow" />
              <span className="jm-up">
                <span className="jm-name">{epicNames[k]}</span>
                <span className="jm-figw"><span className="jm-fig" role="img" aria-label={epicNames[k]} style={fig(k, h, ratio, color)} /></span>
              </span>
            </span>
          ))}
          {(Object.keys(LANE_AT) as Lane[]).map((l) => (
            <span key={l} className={`jm-camp jm-lane-tag ${l === best ? "is-best" : ""}`} style={{ left: `${LANE_AT[l][0]}%`, top: `${LANE_AT[l][1]}%` }}
              onPointerEnter={() => setLane(l)} onPointerLeave={() => setLane(null)}>
              <span className="jm-up"><span className="jm-tag"><b>{pct(lanes[l])}</b>{laneNames[l]}</span></span>
            </span>
          ))}
        </div>
      </div>
      {route && (
        <ol className="jm-order">
          {route.camps.map((c, i) => <li key={i}><b>{i + 1}</b>{campNames[c]}</li>)}
        </ol>
      )}
      {caption && <p className="jm-cap">{caption}</p>}
    </div>
  );
}
