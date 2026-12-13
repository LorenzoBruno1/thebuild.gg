import { getActiveGame, getMatchRaw } from "@/lib/riot";
import { regionInfo } from "@/lib/regions";

/**
 * Is this live game still running, and once over, is its match in Riot's history yet? The live page asks every
 * minute, so it can open the game analysis by itself when the game ends.
 * ?region=euw&puuid=…&gameId=…  →  { live: true } | { live: false, matchId: string | null }
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const reg = regionInfo(q.get("region") ?? "");
  const puuid = q.get("puuid") ?? "", gameId = q.get("gameId") ?? "";
  const no = { headers: { "Cache-Control": "no-store" } };
  if (!reg || !puuid || !/^\d+$/.test(gameId)) return Response.json({ error: "bad request" }, { status: 400, ...no });
  const game = await getActiveGame(reg.platform, puuid).catch(() => undefined);
  if (game && String(game.gameId) === gameId) return Response.json({ live: true }, no);
  // Over: the match shows up in match-v5 a few minutes after the end screen.
  const matchId = `${reg.platform.toUpperCase()}_${gameId}`;
  const r = await getMatchRaw(reg.cluster, matchId, puuid).catch(() => null);
  return Response.json({ live: false, matchId: r?.status === 200 ? matchId : null }, no);
}
