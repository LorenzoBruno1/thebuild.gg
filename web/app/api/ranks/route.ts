import { getSoloRank } from "@/lib/riot";
import { regionInfo } from "@/lib/regions";

/**
 * The solo ranks of the players of one game, for the 10-player table of the history. Asked only when a game is opened,
 * and each rank is kept 10 minutes (getRanks), so Riot sees at most ten calls per game opened.
 * ?region=euw&p=puuid1,puuid2,…  →  { [puuid]: { tier, division, lp } | null }
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const reg = regionInfo(q.get("region") ?? "");
  const ids = (q.get("p") ?? "").split(",").filter((x) => /^[\w-]{20,100}$/.test(x)).slice(0, 10);
  if (!reg || !ids.length) return Response.json({ error: "bad request" }, { status: 400 });
  const got = await Promise.allSettled(ids.map((id) => getSoloRank(reg.platform, id)));
  const out: Record<string, { tier: string; division: string; lp: number } | null> = {};
  ids.forEach((id, i) => {
    const r = got[i];
    // A failed call (Riot busy) is left out rather than shown as unranked; the table then shows nothing for that player.
    if (r.status === "fulfilled") out[id] = r.value ? { tier: r.value.tier, division: r.value.rank, lp: r.value.leaguePoints } : null;
  });
  return Response.json(out, { headers: { "Cache-Control": "private, max-age=600" } });
}
