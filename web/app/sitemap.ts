import type { MetadataRoute } from "next";
import { RUNE_TREES } from "@/lib/runeTrees";
import { allChampions, loadBuild } from "@/lib/dd";
import { allItemIds, itemInfo } from "@/lib/items";
import { SITE } from "@/lib/seo";
import { SPELL_IDS, spellSlug } from "@/lib/spellAtlas";
import { SOUL_KEYS } from "@/components/DragonSouls";
import { MIN_DUEL, MIN_DUEL_INDEX, duelOf, loadMatchups, pairSlug } from "@/lib/matchups";
import { loadAram, loadAramTierList } from "@/lib/aram";
import { loadArenaTierList } from "@/lib/arena";
import { loadProIndex } from "@/lib/pro";

// Only pages with data behind them, to keep thin pages out of the index. No fs: it must run in a Worker.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const builds = (await Promise.all(allChampions().map((c) => loadBuild(c.id)))).filter((b) => b !== null);
  // Items bought in the high-elo games we read; the others have no stats on their page.
  const items = allItemIds().filter((id) => itemInfo(id)?.games);
  const champs = allChampions().map((c) => c.id);
  const matchups = (await Promise.all(champs.map((c) => loadMatchups(c, "all")))).filter((m) => m !== null);
  // Duels whose default view (Master+) has enough games to be an answer, the same rule as the page's robots tag.
  // Each direction is its own page (Jinx vs Caitlyn, Caitlyn vs Jinx).
  const duels = (await Promise.all(matchups.map(async (all) => {
    const master = await loadMatchups(all.champion, "master");
    const foes = new Set(Object.values(all.roles).flatMap((r) => Object.keys(r ?? {})));
    return [...foes].filter((foe) => {
      const d = duelOf(all, foe);
      return d && d.d.g >= MIN_DUEL && (master?.roles[d.role]?.[foe]?.g ?? 0) >= MIN_DUEL_INDEX;
    }).map((foe) => ({ url: `${SITE}/matchup/${pairSlug(all.champion, foe)}`, lastModified: all.updated, priority: 0.4 }));
  }))).flat();
  const pros = await loadProIndex();
  const aram = await loadAramTierList();
  const arena = await loadArenaTierList();
  const aramChamps = aram ? (await Promise.all(champs.map(loadAram))).filter((a) => a !== null) : [];
  // Pages without their own date carry the newest data date, so every URL has a lastmod.
  const fresh = builds.reduce((d, b) => (b.updated && b.updated > d ? b.updated : d), "");
  return ([
    { url: `${SITE}/`, priority: 1 },
    { url: `${SITE}/tier-list`, priority: 0.9 },
    { url: `${SITE}/build`, priority: 0.8 },
    { url: `${SITE}/item`, priority: 0.7 },
    { url: `${SITE}/patch`, priority: 0.7 },
    { url: `${SITE}/esport`, priority: 0.6 },
    { url: `${SITE}/faq`, priority: 0.4 },
    { url: `${SITE}/about`, priority: 0.3 },
    { url: `${SITE}/privacy`, priority: 0.2 },
    { url: `${SITE}/terms`, priority: 0.2 },
    ...builds.map((b) => ({ url: `${SITE}/build/${b.champion}`, lastModified: b.updated, priority: 0.7 })),
    ...items.map((id) => ({ url: `${SITE}/item/${id}`, priority: 0.5 })),
    { url: `${SITE}/counters`, priority: 0.8 },
    ...matchups.map((m) => ({ url: `${SITE}/counters/${m.champion}`, lastModified: m.updated, priority: 0.6 })),
    { url: `${SITE}/runes`, priority: 0.7 },
    { url: `${SITE}/spells`, priority: 0.6 },
    ...SPELL_IDS.map((id) => ({ url: `${SITE}/spell/${spellSlug(id)}`, priority: 0.5 })),
    ...SOUL_KEYS.map((k) => ({ url: `${SITE}/dragon-soul/${k}`, priority: 0.5 })),
    ...Object.values(RUNE_TREES).flat(2).map((id) => ({ url: `${SITE}/rune/${id}`, priority: 0.5 })),
    ...builds.map((b) => ({ url: `${SITE}/runes/${b.champion}`, lastModified: b.updated, priority: 0.6 })),
    ...duels,
    { url: `${SITE}/pro`, lastModified: pros.updated, priority: 0.7 },
    ...pros.pros.map((p) => ({ url: `${SITE}/pro/${p.slug}`, lastModified: pros.updated, priority: 0.5 })),
    ...(aram ? [{ url: `${SITE}/tier-list/aram`, lastModified: aram.updated, priority: 0.8 }] : []),
    ...(arena ? [{ url: `${SITE}/tier-list/arena`, lastModified: arena.updated, priority: 0.8 }] : []),
    ...aramChamps.map((a) => ({ url: `${SITE}/aram/${a.champion}`, lastModified: a.updated, priority: 0.5 })),
  ] as MetadataRoute.Sitemap).map((e) => ({ lastModified: fresh || undefined, ...e }));
}
