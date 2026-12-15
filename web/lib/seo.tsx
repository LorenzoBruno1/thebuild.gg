import type { ChampionBuild, RoleBuild } from "@/lib/recommend";
import { championByKey, rune } from "@/lib/dd";
import { itemText } from "@/lib/items";

export const SITE = "https://thebuild.gg";

/** Data Dragon numbers patches 16.x; Riot's notes and players say 26.x. Titles carry Riot's number. */
export const riotPatch = (v: string) => v.replace(/^16\./, "26.").split(".").slice(0, 2).join(".");

const ROLE_NAME: Record<string, string> = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "ADC", UTILITY: "Support" };

/** The facts a search answer quotes, from the champion's most played role. Null when there is no data. */
export function buildFacts(build: ChampionBuild | null) {
  const roles = Object.entries(build?.roles ?? {}) as [string, RoleBuild][];
  if (!build || !roles.length) return null;
  const [role, r] = roles.sort((a, b) => b[1].games - a[1].games)[0];
  const name = (id: number) => itemText(id, "en")?.name;
  const core = r.core[0]?.items.map(name).filter(Boolean) as string[] | undefined;
  // Hardest matchup: lowest win rate among opponents with enough games to mean something.
  const hard = Object.entries(r.vs).filter(([, v]) => v.games >= 100).sort((a, b) => a[1].winRate - b[1].winRate)[0];
  return {
    patch: riotPatch(build.patch), role: ROLE_NAME[role] ?? role, games: r.games, winRate: r.winRate,
    core: core?.length ? core : null, keystone: r.runes[0] ? rune(r.runes[0].keystone)?.name ?? null : null,
    skills: r.skillOrder[0]?.priority ?? null,
    hardest: hard ? { name: championByKey(hard[0])?.name ?? hard[0], winRate: hard[1].winRate, games: hard[1].games } : null,
  };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

/** A meta description that fits a search snippet (Google cuts near 160 characters): the first part always stays,
 *  the following ones are dropped from the end until the whole is short enough. */
export function snippet(parts: (string | null | undefined | false)[], max = 165): string {
  const p = parts.filter((x): x is string => !!x);
  while (p.length > 1 && p.join(" ").length > max) p.pop();
  return p.join(" ");
}

/** The build's meta description: the answer sentence, short. */
export function buildSnippet(champion: string, f: NonNullable<ReturnType<typeof buildFacts>>): string {
  const core = f.core?.join(" → ");
  return snippet([`${champion} ${f.role} build ${f.patch}: ${[core, f.keystone].filter(Boolean).join(", ")}.`,
    `${pct(f.winRate)} win rate over ${f.games.toLocaleString("en-US")} high-elo games.`,
    f.hardest && `Hardest matchup: ${f.hardest.name}.`]);
}

/** One self-contained sentence with scope and sample, the kind search snippets and AI answers lift verbatim. */
export function buildAnswer(champion: string, f: NonNullable<ReturnType<typeof buildFacts>>): string {
  const parts = [f.core?.join(" → "), f.keystone, f.skills].filter(Boolean).join(", ");
  return `Based on ${f.games.toLocaleString("en-US")} high-elo games on patch ${f.patch}, the best ${champion} ${f.role} build is ${parts} (${pct(f.winRate)} win rate).`
    + (f.hardest ? ` Hardest matchup: ${f.hardest.name} (${pct(f.hardest.winRate)}).` : "");
}

/** BreadcrumbList from [name, path] pairs, home first. */
export const breadcrumb = (trail: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` })),
});

/** Server-rendered JSON-LD. `<` is escaped so data can never close the script tag. */
export function JsonLd({ data }: { data: object | object[] }) {
  const graph = { "@context": "https://schema.org", "@graph": Array.isArray(data) ? data : [data] };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />;
}

/** The person who runs the site and signs its pages: the byline and every schema author point at /about#author. */
export const AUTHOR_NAME = "Lorenzo Bruno";
export const AUTHOR_PATH = "/about#author";
export const author = { "@type": "Person", "@id": `${SITE}${AUTHOR_PATH}`, name: AUTHOR_NAME, url: `${SITE}${AUTHOR_PATH}` };

export type QA = { q: string; a: string };
/** FAQPage JSON-LD from the same array the page shows, so the markup never says more than the page. */
export const faqLd = (faq: QA[]) => ({
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});
