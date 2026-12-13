import type { MetadataRoute } from "next";
import { allChampions, loadBuild } from "@/lib/dd";

// Only champions that have build data, to keep thin pages out of the index. No fs: it must run in a Worker.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const withData = (await Promise.all(allChampions().map(async (c) => ((await loadBuild(c.id)) ? c.id : null)))).filter(Boolean);
  return [
    { url: "https://thebuild.gg/", priority: 1 },
    { url: "https://thebuild.gg/build", priority: 0.8 },
    { url: "https://thebuild.gg/esport", priority: 0.6 },
    { url: "https://thebuild.gg/faq", priority: 0.4 },
    { url: "https://thebuild.gg/privacy", priority: 0.2 },
    { url: "https://thebuild.gg/terms", priority: 0.2 },
    ...withData.map((id) => ({ url: `https://thebuild.gg/build/${id}`, priority: 0.7 })),
  ];
}
