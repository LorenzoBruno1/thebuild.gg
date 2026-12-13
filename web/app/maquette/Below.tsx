import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { TierRole } from "@/lib/tierlist";
import type { HomeData } from "./data";
import { RankBoard, type Board } from "./RankBoard";

const ROLES: TierRole[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
export const boardsOf = (d: HomeData): Board[] => [
  { id: "ALL", label: d.lang === "fr" ? "Tous" : "All", rows: d.rows.slice(0, 5) },
  ...ROLES.map((role) => { const rows = d.rows.filter((r) => r.role === role).slice(0, 5); return { id: role, label: rows[0]?.roleLabel ?? role, rows }; }).filter((b) => b.rows.length > 0),
];

/** Under the first screen: the tier list's top five by role. */
export function TierSection({ d }: { d: HomeData }) {
  const fr = d.lang === "fr";
  return (
    <section className="bl-sec">
      <header className="bl-head"><p>Patch {d.tierPatch} · {d.games} {fr ? "parties classées" : "ranked games"}</p><h2>{fr ? "Qui gagne en ce moment" : "Who is winning right now"}</h2></header>
      <RankBoard boards={boardsOf(d)} more={fr ? "Toute la tier list" : "Full tier list"} />
    </section>
  );
}

/** Under the first screen: what the current patch changed, champion by champion. */
export function PatchSection({ d, max = 6 }: { d: HomeData; max?: number }) {
  const fr = d.lang === "fr";
  const label = { buff: "Buff", nerf: "Nerf", adjust: fr ? "Ajusté" : "Adjusted" } as const;
  const order = { buff: 0, nerf: 1, adjust: 2 } as const;
  const list = [...d.patch].sort((a, b) => order[a.kind] - order[b.kind]);
  // Alternate buffs and nerfs so the first cards show both.
  const buffs = list.filter((p) => p.kind === "buff"), nerfs = list.filter((p) => p.kind === "nerf");
  const mixed = Array.from({ length: Math.max(buffs.length, nerfs.length) }, (_, i) => [buffs[i], nerfs[i]]).flat().filter((p) => !!p).slice(0, max);
  return (
    <section className="bl-sec">
      <header className="bl-head">
        <p>{d.patchDate}</p>
        <h2>{fr ? `Ce que le patch ${d.patchNo} change` : `What patch ${d.patchNo} changes`}</h2>
        <Link href="/patch">{fr ? "Toutes les notes du patch" : "Full patch notes"} →</Link>
      </header>
      <ul className="bl-patch">
        {mixed.map((p) => (
          <li key={p.id}>
            <Link href={`/patch#c-${p.id}`} className={`is-${p.kind}`}>
              <Icon kind="champion" id={p.id} alt="" size={48} className="bl-face" />
              <span className="bl-what"><b>{p.name}</b><i>{label[p.kind]}{p.keys ? ` · ${p.keys}` : ""}</i></span>
              <span className="bl-text">{p.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
