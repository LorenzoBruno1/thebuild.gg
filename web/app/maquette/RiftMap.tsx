import Link from "next/link";
import { Icon } from "@/components/Icon";
import { TierBadge } from "@/components/TierBadge";
import type { Row } from "./data";

// The map is a square of 100 units (blue base bottom left), laid flat and turned a quarter: top lane ends up at the
// top of the diamond, bot lane at the bottom, the bases left and right. Stage: 1100 x 470 units, map centred at 550, 245.
const SIDE = 4.6, COS = Math.cos((58 * Math.PI) / 180), CX = 550, CY = 245;
const proj = (x: number, y: number): [number, number] => [CX + (x - 50 - (y - 50)) * 0.7071 * SIDE, CY + (x - 50 + (y - 50)) * 0.7071 * SIDE * COS];
// Where each role stands on the map, and where its card sits on the stage (top-left corner, and which side the line leaves from).
const SPOT: Record<string, { at: [number, number]; card: [number, number]; side: "l" | "r" }> = {
  TOP: { at: [12, 12], card: [96, 18], side: "r" },
  JUNGLE: { at: [31, 44], card: [10, 176], side: "r" },
  MIDDLE: { at: [50, 50], card: [820, 96], side: "l" },
  BOTTOM: { at: [91, 79], card: [838, 268], side: "l" },
  UTILITY: { at: [78, 91], card: [120, 352], side: "r" },
};
const CARD_W = 244, CARD_H = 78;
const u = (n: number) => `calc(var(--u) * ${n})`;
const TOWERS: [number, number][] = [[7.9, 71.2], [10.2, 54.9], [6.6, 29.8], [24.5, 75.1], [34, 67.7], [39.3, 57], [28.8, 91.6], [46.5, 90], [70.6, 93.1]];
const CAMPS: [number, number][] = [[14, 43.5], [25.6, 47], [25.6, 56.3], [47.1, 63.7], [52.5, 73.1], [56.5, 81.8]];

/**
 * Mock-up M: Summoner's Rift drawn in the site's glass, lying flat, with the best champion of each role standing
 * where the role is played. Pointing at a card lights its lane.
 */
export function RiftMap({ picks }: { picks: Row[] }) {
  return (
    <div className="rf-map">
      <div className="rf-tilt" aria-hidden>
        <svg viewBox="0 0 100 100" className="rf-ground">
          <defs>
            <radialGradient id="rf-g" cx="50%" cy="50%" r="72%"><stop offset="0" stopColor="#1f4a31" /><stop offset=".6" stopColor="#12281c" /><stop offset="1" stopColor="#0c1712" /></radialGradient>
            <radialGradient id="rf-b" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#7fb6ee" stopOpacity=".9" /><stop offset="1" stopColor="#7fb6ee" stopOpacity="0" /></radialGradient>
            <radialGradient id="rf-r" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ee8275" stopOpacity=".9" /><stop offset="1" stopColor="#ee8275" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width="100" height="100" rx="9" fill="url(#rf-g)" />
          <rect x=".4" y=".4" width="99.2" height="99.2" rx="8.6" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth=".5" />
          <circle cx="10.4" cy="89.6" r="17" fill="url(#rf-b)" opacity=".55" /><circle cx="89.6" cy="10.4" r="17" fill="url(#rf-r)" opacity=".55" />
          {["M14 18 Q24 22 32 29.5 Q38 35 42.5 43", "M57.5 57 Q62 65 67.5 70.5 Q76 78 86 82"].map((d) => <path key={d} d={d} className="rf-river" />)}
          <path d="M10.5 80 L10.5 22 Q10.5 10.5 22 10.5 L80 10.5" className="rf-lane rf-lane-TOP" />
          <path d="M18 82 L82 18" className="rf-lane rf-lane-MIDDLE" />
          <path d="M20 89.5 L78 89.5 Q89.5 89.5 89.5 78 L89.5 20" className="rf-lane rf-lane-BOTTOM rf-lane-UTILITY" />
          <g className="rf-camps rf-lane-JUNGLE">{[...CAMPS, ...CAMPS.map(([x, y]) => [100 - x, 100 - y] as [number, number])].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />)}</g>
          <circle cx="33.2" cy="29.6" r="3.4" className="rf-pit" stroke="#b79cf2" /><circle cx="67.4" cy="70.4" r="3.4" className="rf-pit" stroke="#8fe07a" />
          {TOWERS.map(([x, y]) => <rect key={`b${x}`} x={x - 1} y={y - 1} width="2" height="2" rx=".5" fill="#7fb6ee" />)}
          {TOWERS.map(([x, y]) => <rect key={`r${x}`} x={99 - x} y={99 - y} width="2" height="2" rx=".5" fill="#ee8275" />)}
          <circle cx="10.4" cy="89.6" r="3.2" fill="#7fb6ee" /><circle cx="89.6" cy="10.4" r="3.2" fill="#ee8275" />
        </svg>
      </div>
      <svg viewBox="0 0 1100 470" className="rf-lines" aria-hidden>
        {picks.map((r) => {
          const s = SPOT[r.role]; if (!s) return null;
          const [ax, ay] = proj(...s.at), x0 = s.card[0] + (s.side === "r" ? CARD_W : 0), y0 = s.card[1] + CARD_H / 2, mid = x0 + (s.side === "r" ? 40 : -40);
          return <g key={r.role} className={`rf-line rf-line-${r.role}`}><path d={`M${x0} ${y0} L${mid} ${y0} L${ax} ${ay}`} /><circle cx={ax} cy={ay} r="5" /><circle cx={ax} cy={ay} r="5" className="rf-ping" /></g>;
        })}
      </svg>
      <ul className="rf-pins">
        {picks.map((r, n) => {
          const s = SPOT[r.role]; if (!s) return null;
          return (
            <li key={r.role} data-role={r.role} style={{ left: u(s.card[0]), top: u(s.card[1]), width: u(CARD_W), height: u(CARD_H), "--n": n } as React.CSSProperties}>
              <Link href={`/build/${r.id}?role=${r.role}`} className="rf-pin">
                <Icon kind="champion" id={r.id} alt="" size={52} className="rf-face" />
                <span className="rf-who">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <i><img src={`/dd/position/${r.role}.svg`} alt="" width={13} height={13} />{r.roleLabel}</i>
                  <b>{r.name}</b>
                </span>
                <span className="rf-num"><TierBadge tier={r.tier} size={22} /><em>{r.wrText}</em></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
