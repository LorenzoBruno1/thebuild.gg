import { allItemIds, itemText } from "@/lib/items";

/**
 * GET /api/items → every item that has a page, as { id, fr, en }, for the search box suggestions: both names, so
 * "lame d'infini" and "infinity edge" find the same item whatever the site's language. Static data: cached a day.
 */
export function GET() {
  const list = allItemIds().flatMap((id) => {
    const fr = itemText(id, "fr")?.name, en = itemText(id, "en")?.name;
    return fr && en ? [{ id, fr, en }] : [];
  });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=86400" } });
}
