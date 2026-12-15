import { getMatch, getMatchIds, getSoloRank } from "@/lib/riot";
import { regionInfo } from "@/lib/regions";
import { deserved, deservedOver, lineOf, scoreGap, type Line } from "@/lib/profile";
import { ladder, readLobby } from "@/lib/lp";

/**
 * A player's last five games, for the little card shown when the pointer rests on a name in a game's 10-player table:
 * each result, the average game score (out of 100) and the rank they played like (thebuild's estimate, worked out as on
 * the profile: each game's level, raised or lowered by the score). Asked only on hover; the ids are kept a minute, each
 * finished game a day and the solo rank ten minutes (lib/riot), so hovering the same names again costs Riot nothing.
 * Remakes are skipped. Most recent first.
 * ?region=euw&p=puuid  →  { form: [true, false, …], score: 62 | null, rank: { tier, division } | null }
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const reg = regionInfo(q.get("region") ?? "");
  const puuid = q.get("p") ?? "";
  if (!reg || !/^[\w-]{20,100}$/.test(puuid)) return Response.json({ error: "bad request" }, { status: 400 });
  try {
    const [ids, solo] = await Promise.all([getMatchIds(reg.cluster, puuid, undefined, 7), getSoloRank(reg.platform, puuid).catch(() => null)]);
    const lines: Line[] = [];
    const push = (m: Awaited<ReturnType<typeof getMatch>>) => {
      const l = m && lineOf(m, puuid);
      if (l && !l.remake && lines.length < 5) lines.push(l);
    };
    // Five at once (the usual case: no remake among them), then one by one only if remakes left a gap.
    const first = await Promise.all(ids.slice(0, 5).map((id) => getMatch(reg.cluster, id)));
    const rest = ids.slice(5);
    for (const m of first) push(m);
    while (lines.length < 5 && rest.length) push(await getMatch(reg.cluster, rest.shift()!));

    const score = lines.length ? Math.round(lines.reduce((s, l) => s + l.me.score, 0) / lines.length) : null;
    // Each game's level: the other nine players' average rank when the profile once looked it up, else the player's own solo rank.
    const lobby = readLobby(puuid), own = solo ? ladder(solo.tier, solo.rank, solo.leaguePoints) : null;
    const played = lines.flatMap((l) => {
      const base = lobby[l.id] ?? own;
      return base == null ? [] : [deserved(l, base, lines.filter((x) => x.id !== l.id).map((x) => scoreGap(x.me))).v];
    });
    const lvl = deservedOver(played);
    return Response.json({ form: lines.map((l) => l.win), score, rank: lvl && { tier: lvl.tier, division: lvl.division } },
      { headers: { "Cache-Control": "private, max-age=300" } });
  } catch {
    // Riot busy or down: the card simply does not show.
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
