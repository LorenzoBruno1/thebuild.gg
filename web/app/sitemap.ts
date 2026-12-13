import type { MetadataRoute } from "next";
import { allChampions, loadBuild } from "@/lib/dd";
import { allItemIds, itemInfo } from "@/lib/items";
import { SITE } from "@/lib/seo";
import { MIN_DUEL_INDEX, loadMatchups, pairSlug } from "@/lib/matchups";
import { loadAram, loadAramTierList } from "@/lib/aram";
import { loadProIndex } from "@/lib/pro";

// Only pages with data behind them, to keep thin pages out of the index. No fs: it must run in a Worker.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const builds = (await Promise.all(allChampions().map((c) => loadBuild(c.id)))).filter((b) => b !== null);
  // Items bought in the high-elo games we read; the others have no stats on their page.
  const items = allItemIds().filter((id) => itemInfo(id)?.games);
  const champs = allChampions().map((c) => c.id);
  const matchups = (await Promise.all(champs.map(loadMatchups))).filter((m) => m !== null);
  // Duels with enough games to be an answer; each direction is its own page (Jinx vs Caitlyn, Caitlyn vs Jinx).
  const duels = matchups.flatMap((m) => {
    const best = new Map<string, number>();
    for (const r of Object.values(m.roles)) for (const [foe, d] of Object.entries(r ?? {})) best.set(foe, Math.max(best.get(foe) ?? 0, d.g));
    return [...best].filter(([, g]) => g >= MIN_DUEL_INDEX).map(([foe]) => ({ url: `${SITE}/matchup/${pairSlug(m.champion, foe)}`, lastModified: m.updated, priority: 0.4 }));
  });
  const pros = await loadProIndex();
  const aram = await loadAramTierList();
  const aramChamps = aram ? (await Promise.all(champs.map(loadAram))).filter((a) => a !== null) : [];
  return [
    { url: `${SITE}/`, priority: 1 },
    { url: `${SITE}/tier-list`, priority: 0.9 },
    { url: `${SITE}/build`, priority: 0.8 },
    { url: `${SITE}/item`, priority: 0.7 },
    { url: `${SITE}/patch`, priority: 0.7 },
    { url: `${SITE}/esport`, priority: 0.6 },
    { url: `${SITE}/faq`, priority: 0.4 },
    { url: `${SITE}/privacy`, priority: 0.2 },
    { url: `${SITE}/terms`, priority: 0.2 },
    ...builds.map((b) => ({ url: `${SITE}/build/${b.champion}`, lastModified: b.updated, priority: 0.7 })),
    ...items.map((id) => ({ url: `${SITE}/item/${id}`, priority: 0.5 })),
    { url: `${SITE}/counters`, priority: 0.8 },
    ...matchups.map((m) => ({ url: `${SITE}/counters/${m.champion}`, lastModified: m.updated, priority: 0.6 })),
    ...builds.map((b) => ({ url: `${SITE}/runes/${b.champion}`, lastModified: b.updated, priority: 0.6 })),
    ...duels,
    { url: `${SITE}/pro`, lastModified: pros.updated, priority: 0.7 },
    ...pros.pros.map((p) => ({ url: `${SITE}/pro/${p.slug}`, lastModified: pros.updated, priority: 0.5 })),
    ...(aram ? [{ url: `${SITE}/aram`, lastModified: aram.updated, priority: 0.8 }] : []),
    ...aramChamps.map((a) => ({ url: `${SITE}/aram/${a.champion}`, lastModified: a.updated, priority: 0.5 })),
  ];
}
