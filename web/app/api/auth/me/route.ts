import { getSession } from "@/lib/session";
import { riotIdSlug } from "@/lib/regions";

/** Who is signed in, for the header's account entry (the session cookie is httpOnly, so the browser asks here). */
export async function GET() {
  const s = await getSession();
  // Signed in with Google or Apple only: no Riot ID yet, the header shows a plain account entry.
  const body = !s ? { signedIn: false }
    : s.gameName && s.tagLine && s.region ? { signedIn: true, riotId: `${s.gameName}#${s.tagLine}`, profile: `/player/${s.region}/${riotIdSlug(s.gameName, s.tagLine)}` }
    : { signedIn: true };
  return Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
