import { allChampions } from "@/lib/dd";

/** GET /api/champions → every champion as { id, name }, for the search box suggestions. Static data: cache it for a day. */
export function GET() {
  return Response.json(
    allChampions().map((c) => ({ id: c.id, name: c.name })),
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
