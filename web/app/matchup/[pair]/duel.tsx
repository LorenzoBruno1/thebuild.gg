import { championById, item, loadBuild, rune, sheet } from "@/lib/dd";
import { loadRunes } from "@/lib/runes";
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

/** Below this many games the text says the sample is small: a trend, not a verdict. */
const SMALL = 50;
/** The role as people say it in a sentence: "in the jungle", "in mid lane". */
const IN_ROLE: Record<string, string> = { TOP: "top lane", JUNGLE: "the jungle", MIDDLE: "mid lane", BOTTOM: "bot lane", UTILITY: "the support role" };

/** First sentence: who wins, by how much, over how many games. It must answer "who wins A vs B" on its own. */
export function verdictLine(x: Duel) {
  const patch = riotPatch(x.m.patch), role = IN_ROLE[x.role];
  if (!x.d) return `No ${rankGames(x.elo).replace(" games", "")} game of ${x.a.name} against ${x.b.name} in ${role} on patch ${patch} yet: pick a wider rank.`;
  const wr = x.d.w / x.d.g, v = verdict(wr), of = `${pct(wr)} of ${n(x.d.g)} ${rankGames(x.elo)} against ${x.b.name} on patch ${patch}`;
  const head = v === "favoured" ? `${x.a.name} beats ${x.b.name} in ${role}: ${x.a.name} wins ${of}.`
    : v === "hard" ? `${x.b.name} beats ${x.a.name} in ${role}: ${x.a.name} wins only ${of}.`
    : `${x.a.name} vs ${x.b.name} is an even matchup in ${role}: ${x.a.name} wins ${of}.`;
  return head + (x.d.g < SMALL ? " That is a small sample, so read it as a trend." : "");
}

/** The quotable answer on the slim line: the verdict with its sample, then both KDAs. */
export function duelAnswer(x: Duel) {
  return verdictLine(x) + (x.d ? ` ${x.a.name} averages ${x.d.k} / ${x.d.d} / ${x.d.a}` + (x.back ? ` against ${x.b.name}'s ${x.back.k} / ${x.back.d} / ${x.back.a}.` : ".") : "");
}

/** Who is stronger when, from both champions' sheets, and what that means for the champion played. */
function tempoLine(x: Duel) {
  const sa = sheet(x.a.id), sb = sheet(x.b.id);
  if (!sa || !sb) return "";
  const early = sb.early - sa.early, late = sa.scaling - sb.scaling;
  if (early > 0 && late > 0) return `${x.b.name} is stronger early and ${x.a.name} scales better, so ${x.a.name} should avoid early fights and play for the game after two items.`;
  if (early < 0 && late < 0) return `${x.a.name} is stronger early and ${x.b.name} scales better, so ${x.a.name} should press the advantage before ${x.b.name} completes items.`;
  if (early > 0) return `${x.b.name} is stronger early (${sb.danger.toLowerCase()}, ${sb.when}), so ${x.a.name} should play safe until the first items.`;
  if (early < 0) return `${x.a.name} is stronger early, so the first levels are the time to take the lead.`;
  return late > 0 ? `${x.a.name} scales better, so a slow game favours ${x.a.name}.` : late < 0 ? `${x.b.name} scales better, so ${x.a.name} should end the game early.` : "";
}

/** The questions people search around a duel, answered from the page's own numbers. */
export async function duelFaq(x: Duel) {
  const { a, b, d, back, elo, role, m } = x, roleName = ROLE_LABEL[role];
  const [build, runes, all, mst] = await Promise.all([loadBuild(a.id), loadRunes(a.id), loadMatchups(a.id, "all"), loadMatchups(a.id, "master")]);
  const r = build?.roles[role], rr = runes?.roles[role];
  const vs = rr?.vs[b.id], ks = vs?.[0] ?? rr?.keystones[0];
  const ksGames = vs ? vs.reduce((t, k) => t + k[1], 0) : rr?.games ?? 0;
  const core = r?.core[0]?.items.map((i) => item(i)?.name).filter(Boolean) ?? [];
  const boots = r?.boots[0] && item(r.boots[0].item)?.name;
  const sb = sheet(b.id), wr = d ? d.w / d.g : 0.5, v = verdict(wr);
  const counts = { master: mst?.roles[role]?.[b.id]?.g ?? 0, all: all?.roles[role]?.[b.id]?.g ?? 0 };
  return [
    { q: `Who wins, ${a.name} or ${b.name}?`, a: verdictLine(x) },
    { q: `Is ${a.name} good against ${b.name}?`, a: d ? `${v === "favoured" ? "Yes" : v === "hard" ? "No" : "It is even"}: ${a.name} wins ${pct(wr)} of ${n(d.g)} ${rankGames(elo)} against ${b.name} in ${IN_ROLE[role]}. ${tempoLine(x)}`.trim() : verdictLine(x) },
    ...(sb ? [{ q: `How to beat ${b.name} as ${a.name}?`, a: `${b.name} is ${/^[aeiou]/i.test(sb.kind) ? "an" : "a"} ${sb.kind.toLowerCase()}: watch for ${sb.danger.toLowerCase()} ${sb.when}. ${sb.notes[1] ?? ""}`.replace(/\s+/g, " ").trim() }] : []),
    ...(ks ? [{ q: `Best runes for ${a.name} vs ${b.name}?`, a: `${rune(ks[0])?.name ?? ""}: ${pct(ks[1] / Math.max(1, ksGames), 0)} of ${n(ksGames)} Master+ ${a.name} ${roleName} games${vs ? ` against ${b.name}` : ""} take it, with a ${pct(ks[2] / ks[1])} win rate.` }] : []),
    ...(core.length ? [{ q: `Best build for ${a.name} vs ${b.name}?`, a: `${a.name}'s most played core in Master+ ${roleName}: ${core.join(", ")}${boots ? `, with ${boots}` : ""}. The full build against ${b.name} is on this page.` }] : []),
    ...(back ? [{ q: `Does ${b.name} counter ${a.name}?`, a: `${b.name} wins ${pct(back.w / back.g)} of ${n(back.g)} ${rankGames(elo)} against ${a.name} in ${IN_ROLE[role]}: ${back.w / back.g >= 0.52 ? `yes, ${b.name} counters ${a.name}` : back.w / back.g <= 0.48 ? `no, ${a.name} has the edge` : "neither counters the other"}.` }] : []),
    { q: `How many games is ${a.name} vs ${b.name} based on?`, a: `${n(counts.master)} Master+ games and ${n(counts.all)} games across every rank on patch${Object.keys(m.patches).length > 1 ? "es" : ""} ${Object.keys(m.patches).map(riotPatch).join(" and ")}, ranked Solo/Duo, read through the Riot Games API. The rank filter switches every number on the page.` },
  ];
}

/** Browser-tab title, search description and address of record for the pair. */
export function duelMeta(x: Duel) {
  return {
    title: { absolute: `${x.a.name} vs ${x.b.name} ${ROLE_LABEL[x.role]}: Win Rate, Build, Runes & Tips (${riotPatch(x.m.patch)})` },
    description: snippet([verdictLine(x), `Best runes, build and how to beat ${x.b.name} as ${x.a.name}.`]),
    alternates: { canonical: `/matchup/${pairSlug(x.a.id, x.b.id)}` },
    // Indexed on the default view only: a small Master+ sample is served for players but kept out of the index.
    ...((!x.indexed || x.elo !== DEFAULT_ELO) && { robots: { index: false, follow: true } }),
  };
}

/** The pair as the page title, centred above the face-off card: mine in the card's blue, theirs in its red. */
export function DuelTitle({ a, b }: { a: string; b: string }) {
  return <h1 className="mu-title"><span className="is-a">{a}</span> <span className="mu-title-vs">vs</span> <span className="is-b">{b}</span></h1>;
}

/** The one-sentence answer (what a search engine quotes), set under the face-off card, just above "before the game". */
export function DuelAnswer({ text }: { text: string }) {
  return <p className="mu-answer" title={text}>{text}</p>;
}
