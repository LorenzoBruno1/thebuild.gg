import type { Draft } from "./heroDrafts";

// Shared by the page (which bubbles to float) and the dock (what to show): no browser or server code here.
export type Shot = { key: string; champion: string; championId: string; roleLabel: string; comp: string; enemyIds: string[]; items: { id: number; name: string }[] };

/** Every champion against every enemy team, each item kept on the seat it already had so only what changes moves. */
export function shots(d: Draft): Shot[] {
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

/** The items that arrive alone (the only one to change from one build to the next, the loop back to the first included), most frequent first. */
export function singles(d: Draft): number[] {
  const list = shots(d), count = new Map<number, number>();
  list.forEach((s, i) => {
    const prev = list[(i + list.length - 1) % list.length];
    const diff = s.items.filter((it, k) => it.id !== prev.items[k]?.id);
    if (list.length > 1 && diff.length === 1) count.set(diff[0].id, (count.get(diff[0].id) ?? 0) + 1);
  });
  return [...count].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
