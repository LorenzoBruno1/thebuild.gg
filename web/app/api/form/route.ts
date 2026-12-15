import { getMatch, getMatchIds } from "@/lib/riot";
import { regionInfo } from "@/lib/regions";

/**
 * A player's last five results, for the little card shown when the pointer rests on a name in a game's 10-player table.
 * Asked only on hover; the ids are kept a minute and each finished game a day (getMatchIds, getMatch), so hovering the
 * same names again costs Riot nothing. Remakes are skipped. Most recent first.
 * ?region=euw&p=puuid  →  { form: [true, false, …] }  (true = win)
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const reg = regionInfo(q.get("region") ?? "");
  const puuid = q.get("p") ?? "";
  if (!reg || !/^[\w-]{20,100}$/.test(puuid)) return Response.json({ error: "bad request" }, { status: 400 });
  try {
    const ids = await getMatchIds(reg.cluster, puuid, undefined, 7);
    const form: boolean[] = [];
    const push = (m: Awaited<ReturnType<typeof getMatch>>) => {
      const me = m?.info.participants.find((p) => p.puuid === puuid);
      if (me && !me.gameEndedInEarlySurrender && form.length < 5) form.push(me.win);
    };
    // Five at once (the usual case: no remake among them), then one by one only if remakes left a gap.
    const first = await Promise.all(ids.slice(0, 5).map((id) => getMatch(reg.cluster, id)));
    const rest = ids.slice(5);
    for (const m of first) push(m);
    while (form.length < 5 && rest.length) push(await getMatch(reg.cluster, rest.shift()!));
    return Response.json({ form }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch {
    // Riot busy or down: the card simply does not show.
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
