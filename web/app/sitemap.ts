import type { MetadataRoute } from "next";
import { allChampions, loadBuild } from "@/lib/dd";
import { allItemIds, itemInfo } from "@/lib/items";
import { SITE } from "@/lib/seo";

// Only pages with data behind them, to keep thin pages out of the index. No fs: it must run in a Worker.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const withData = (await Promise.all(allChampions().map(async (c) => ((await loadBuild(c.id)) ? c.id : null)))).filter(Boolean);
  // Items bought in the high-elo games we read; the others have no stats on their page.
  const items = allItemIds().filter((id) => itemInfo(id)?.games);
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
    ...withData.map((id) => ({ url: `${SITE}/build/${id}`, priority: 0.7 })),
    ...items.map((id) => ({ url: `${SITE}/item/${id}`, priority: 0.5 })),
  ];
}
