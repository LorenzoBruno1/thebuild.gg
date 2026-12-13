import notes from "@/data/patch-notes.json";
import { SITE } from "@/lib/seo";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** RSS of what changes on the site: the patch summary. Google reads feeds for Discover and Follow. */
export async function GET() {
  const date = new Date(`${notes.date}T12:00:00Z`).toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>thebuild.gg</title>
<link>${SITE}/</link>
<description>League of Legends patch notes, tier list and builds from high-elo games.</description>
<language>en</language>
<atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
<item>
<title>${esc(`LoL patch ${notes.patch}: every change`)}</title>
<link>${SITE}/patch</link>
<guid isPermaLink="false">${SITE}/patch#${notes.patch}</guid>
<pubDate>${date}</pubDate>
<description>${esc(notes.summary.en)}</description>
</item>
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
