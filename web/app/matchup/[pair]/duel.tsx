import { championById } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { DEFAULT_ELO, ELOS, MIN_DUEL, MIN_DUEL_INDEX, ROLE_LABEL, duelOf, loadMatchups, pairSlug, rankGames } from "@/lib/matchups";
import { riotPatch, snippet } from "@/lib/seo";

const { n, pct } = fmt("en");

/** One champion against one enemy: shared by the duel page /matchup/X-vs-Y and the champion page opened on an enemy (/build/X?vs=Y), so both carry the same title and answer. */
export async function loadDuel(aId: string, bId: string, elo: keyof typeof ELOS = DEFAULT_ELO) {
  const a = championById(aId), b = championById(bId);
  if (!a || !b || a.id === b.id) return null;
  // The page exists and its lane is fixed from every game; the numbers shown come from the chosen rank.
  const [all, ma, mb, master] = await Promise.all([loadMatchups(a.id, "all"), loadMatchups(a.id, elo), loadMatchups(b.id, elo), loadMatchups(a.id, DEFAULT_ELO)]);
  const duel = all && duelOf(all, b.id);
  if (!all || !ma || !duel || duel.d.g < MIN_DUEL) return null;
  const d = ma.roles[duel.role]?.[b.id] ?? null;
  return { a, b, m: ma, elo, role: duel.role, d, back: mb?.roles[duel.role]?.[a.id] ?? null, backAll: all && (await loadMatchups(b.id, "all"))?.roles[duel.role]?.[a.id],
    indexed: (master?.roles[duel.role]?.[b.id]?.g ?? 0) >= MIN_DUEL_INDEX };
}
export type Duel = NonNullable<Awaited<ReturnType<typeof loadDuel>>>;

const verdict = (wr: number) => (wr >= 0.52 ? "favoured" : wr <= 0.48 ? "hard" : "even");

/** The quotable answer: who wins the lane, by how much, over how many games. */
export function duelAnswer(x: Duel) {
  const patch = riotPatch(x.m.patch), rank = ELOS[x.elo].label;
  if (!x.d) return `No ${rank} ${ROLE_LABEL[x.role]} game of ${x.a.name} against ${x.b.name} on patch ${patch} yet: pick a wider rank.`;
  const wr = x.d.w / x.d.g, v = verdict(wr);
  const call = v === "favoured" ? `${x.a.name} is favoured` : v === "hard" ? `${x.b.name} is favoured` : "the matchup is even";
  return `In ${rankGames(x.elo)} on patch ${patch}, ${x.a.name} wins ${pct(wr)} of ${n(x.d.g)} ${ROLE_LABEL[x.role]} games against ${x.b.name}: ${call}. `
    + `${x.a.name} averages ${x.d.k} / ${x.d.d} / ${x.d.a}` + (x.back ? ` against ${x.b.name}'s ${x.back.k} / ${x.back.d} / ${x.back.a}.` : ".");
}

/** Browser-tab title, search description and address of record for the pair. */
export function duelMeta(x: Duel) {
  return {
    title: { absolute: `${x.a.name} vs ${x.b.name}: Build, Runes & Win Rate (${ROLE_LABEL[x.role]}, ${riotPatch(x.m.patch)})` },
    description: snippet([x.d ? `${x.a.name} vs ${x.b.name} (${ROLE_LABEL[x.role]}, ${riotPatch(x.m.patch)}): ${x.a.name} wins ${pct(x.d.w / x.d.g)} of ${n(x.d.g)} ${ELOS[x.elo].label} games.` : `${x.a.name} vs ${x.b.name} (${ROLE_LABEL[x.role]}).`,
      x.d ? `${x.a.name} KDA ${x.d.k} / ${x.d.d} / ${x.d.a}.` : "", `The build, runes and items for this lane.`]),
    alternates: { canonical: `/matchup/${pairSlug(x.a.id, x.b.id)}` },
    // Indexed on the default view only: a small Master+ sample is served for players but kept out of the index.
    ...((!x.indexed || x.elo !== DEFAULT_ELO) && { robots: { index: false, follow: true } }),
  };
}

/** The pair as the title and the one-sentence answer, on one slim line: what a search engine quotes. */
export function DuelLead({ x }: { x: Duel }) {
  return <header className="lp mu-lead"><h1 className="lp-head">{x.a.name} vs {x.b.name}</h1><p>{duelAnswer(x)}</p></header>;
}
