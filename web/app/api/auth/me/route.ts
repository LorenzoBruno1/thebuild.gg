import { getSession } from "@/lib/session";
import { riotIdSlug } from "@/lib/regions";

/** Who is signed in, for the header's account entry (the session cookie is httpOnly, so the browser asks here). */
export async function GET() {
  const s = await getSession();
  const body = s
    ? { signedIn: true, riotId: `${s.gameName}#${s.tagLine}`, profile: `/player/${s.region}/${riotIdSlug(s.gameName, s.tagLine)}` }
    : { signedIn: false };
  return Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
