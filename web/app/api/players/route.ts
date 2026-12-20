import { getAccount, getActiveGame, getMatch, getMatchIds, getRanks, getSoloRank, getSummoner } from "@/lib/riot";
import { ddVersion } from "@/lib/dd";
import { norm, suggest } from "@/lib/players";
import { parseRiotId, regionInfo } from "@/lib/regions";
import { hiddenAmong } from "@/lib/userPrefs";

/**
 * GET /api/players?q=fak&region=euw → up to 6 Riot IDs this server has seen, best match first.
 * A complete "Name#TAG" that we have not seen yet is checked against Riot (exact lookup, cached).
 */
const iconUrl = (icon?: number) => (icon == null ? undefined : `https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/profileicon/${icon}.png`);

/**
 * GET /api/players?ids=Name%23TAG@euw,Other%23TAG@kr → the same players with their profile icon and solo rank,
 * for the reader's recent searches (at most 5). Riot answers are cached ten minutes; a failure just leaves a field out.
 */
async function lookup(ids: string) {
  const list = ids.split(",").slice(0, 5).map((x) => {
    const at = x.lastIndexOf("@");
    const id = parseRiotId(at >= 0 ? x.slice(0, at) : x);
    const reg = regionInfo(at >= 0 ? x.slice(at + 1) : "") ?? regionInfo("euw")!;
    return id && { ...id, reg };
  });
  return Promise.all(list.map(async (p) => {
    if (!p) return null;
    try {
      const a = await getAccount(p.reg.cluster, p.name, p.tag);
      if (!a) return null;
      const [sum, rank] = await Promise.all([getSummoner(p.reg.platform, a.puuid).catch(() => null), getSoloRank(p.reg.platform, a.puuid).catch(() => null)]);
      return { name: a.gameName, tag: a.tagLine, region: p.reg.slug, icon: iconUrl(sum?.profileIconId), tier: rank?.tier, division: rank?.rank, lp: rank?.leaguePoints };
    } catch {
      return null;
    }
  }));
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const ids = url.searchParams.get("ids");
  if (ids) return Response.json((await lookup(ids.slice(0, 400))).filter(Boolean), { headers: { "Cache-Control": "private, max-age=60" } });
  const q = (url.searchParams.get("q") ?? "").slice(0, 40);
  const reg = regionInfo(url.searchParams.get("region") ?? "") ?? regionInfo("euw")!;
  if (process.env.RIOT_MOCK === "1") await seedMock(reg.platform, reg.cluster);

  const hits = suggest(q, reg.slug);
  const id = q.includes("#") ? parseRiotId(q) : null;
  const exact = id && hits.some((h) => norm(h.name) === norm(id.name) && norm(h.tag) === norm(id.tag));
  if (id && !exact) {
    try {
      const a = await getAccount(reg.cluster, id.name, id.tag);
      if (a) hits.unshift({ name: a.gameName, tag: a.tagLine, region: undefined, puuid: a.puuid, seen: Date.now() });
    } catch {
      // quota or Riot down: the seen players are still useful
    }
  }

  // Players who hid their profile (/account) are not suggested. Only those whose puuid we know can be checked.
  const top = hits.slice(0, 12);
  const hidden = await hiddenAmong(top.flatMap((h) => (h.puuid ? [h.puuid] : [])));
  return Response.json(
    top.filter((h) => !h.puuid || !hidden.has(h.puuid)).slice(0, 6).map(({ name, tag, region, tier, division, lp, icon }) => ({ name, tag, region, tier, division, lp, icon: iconUrl(icon) })),
    { headers: { "Cache-Control": "private, max-age=10" } },
  );
}

// Mock mode: fill the index with the fictional players once, as if their pages had been visited.
let seeded = false;
async function seedMock(platform: string, cluster: string) {
  if (seeded) return;
  seeded = true;
  const me = await getAccount(cluster, "Pixel Demo", "MOCK");
  if (!me) return;
  const game = await getActiveGame(platform, me.puuid);
  await Promise.all((game?.participants ?? []).map((p) => p.puuid && getRanks(platform, p.puuid)));
  await Promise.all((await getMatchIds(cluster, me.puuid, undefined, 10)).map((m) => getMatch(cluster, m)));
}
