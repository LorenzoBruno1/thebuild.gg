import "server-only";
import https from "node:https";
import { mockRiot } from "./mock";
import { remember, rememberIcon, rememberRank } from "./players";

// Dev key: 100 req / 2 min per region. Every call goes through here.
const UA = "thebuild.gg/0.1 (+https://thebuild.gg)";

export class RiotError extends Error {
  constructor(public kind: "rate" | "key" | "down", public retryAfter = 0) {
    super(kind);
  }
}

// shortcut: per-isolate memory cache; a Worker isolate lives minutes, so refreshes and rank lookups hit it.
// Move to the Cloudflare Cache API or KV if quota gets tight with real traffic.
const cache = new Map<string, { until: number; value: Promise<unknown> }>();
function cached<T>(key: string, ttlMs: number, run: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.until > now) return hit.value as Promise<T>;
  const value = run();
  cache.set(key, { until: now + ttlMs, value });
  value.catch(() => cache.delete(key)); // never cache failures
  if (cache.size > 5000) for (const [k, v] of cache) if (v.until <= now) cache.delete(k);
  return value;
}

async function riot<T>(url: string): Promise<T | null> {
  if (process.env.RIOT_MOCK === "1") return mockRiot(url) as T | null; // local design mock
  const key = process.env.RIOT_API_KEY;
  if (!key) throw new RiotError("key");
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, { headers: { "X-Riot-Token": key, "User-Agent": UA }, cache: "no-store" });
    if (r.ok) return (await r.json()) as T;
    if (r.status === 404) return null;
    if (r.status === 429) {
      const wait = Number(r.headers.get("Retry-After") ?? "5");
      if (attempt === 0 && wait <= 2) {
        await new Promise((s) => setTimeout(s, wait * 1000));
        continue;
      }
      throw new RiotError("rate", wait);
    }
    if (r.status === 401 || r.status === 403) throw new RiotError("key");
    if (r.status >= 500 && attempt === 0) continue;
    throw new RiotError("down");
  }
}

export type Account = { puuid: string; gameName: string; tagLine: string };
export const getAccount = (cluster: string, name: string, tag: string) =>
  cached(`acc:${name.toLowerCase()}#${tag.toLowerCase()}`, 10 * 60_000, async () => {
    const a = await riot<Account>(`https://${cluster}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`);
    if (a) remember({ name: a.gameName, tag: a.tagLine, puuid: a.puuid });
    return a;
  });

export type Participant = {
  championId: number; teamId: 100 | 200; riotId: string; puuid?: string | null;
  spell1Id: number; spell2Id: number; bot: boolean;
  perks: { perkIds: number[]; perkStyle: number; perkSubStyle: number };
};
export type ActiveGame = {
  gameId: number; gameMode: string; gameQueueConfigId: number; gameStartTime: number; gameLength: number;
  bannedChampions: { championId: number; teamId: number; pickTurn: number }[];
  participants: Participant[];
};
export const getActiveGame = (platform: string, puuid: string) =>
  cached(`spec:${platform}:${puuid}`, 30_000, async () => {
    const g = await riot<ActiveGame>(`https://${platform}.api.riotgames.com/lol/spectator/v5/active-games/by-summoner/${puuid}`);
    for (const p of g?.participants ?? []) {
      if (p.bot || !p.puuid || !p.riotId?.includes("#")) continue; // streamer mode: never stored
      const i = p.riotId.lastIndexOf("#");
      remember({ name: p.riotId.slice(0, i), tag: p.riotId.slice(i + 1), platform, puuid: p.puuid });
    }
    return g;
  });

export type Summoner = { profileIconId: number; summonerLevel: number };
export const getSummoner = (platform: string, puuid: string) =>
  cached(`sum:${platform}:${puuid}`, 10 * 60_000, async () => {
    const x = await riot<Summoner>(`https://${platform}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${puuid}`);
    rememberIcon(puuid, x?.profileIconId);
    return x;
  });
/** Distinguishes "not in game" from "never played on this server". */
export const hasSummoner = async (platform: string, puuid: string) => !!(await getSummoner(platform, puuid));

export type Rank = { queueType: string; tier: string; rank: string; leaguePoints: number; wins: number; losses: number };
export const getRanks = (platform: string, puuid: string) =>
  cached(`rank:${platform}:${puuid}`, 10 * 60_000, async () => {
    const r = (await riot<Rank[]>(`https://${platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/${puuid}`)) ?? [];
    const solo = r.find((e) => e.queueType === "RANKED_SOLO_5x5");
    rememberRank(puuid, solo?.tier, solo?.rank, solo?.leaguePoints);
    return r;
  });
export const getSoloRank = async (platform: string, puuid: string) =>
  (await getRanks(platform, puuid)).find((e) => e.queueType === "RANKED_SOLO_5x5") ?? null;

/** Mastery points on one champion: 0 when the player never played it. */
export const getMastery = (platform: string, puuid: string, championId: number) =>
  cached(`mastery:${platform}:${puuid}:${championId}`, 30 * 60_000, async () => {
    const m = await riot<{ championPoints: number }>(`https://${platform}.api.riotgames.com/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/by-champion/${championId}`);
    return m?.championPoints ?? 0;
  });

export type MatchPlayer = {
  puuid: string; teamId: number; win: boolean; championId: number; teamPosition: string;
  riotIdGameName?: string; riotIdTagline?: string;
  kills: number; deaths: number; assists: number; totalMinionsKilled: number; neutralMinionsKilled: number;
  visionScore: number; totalDamageDealtToChampions: number; goldEarned: number; champLevel: number; gameEndedInEarlySurrender: boolean;
  item0: number; item1: number; item2: number; item3: number; item4: number; item5: number; item6: number;
  summoner1Id: number; summoner2Id: number;
  // For the game analysis and the per-game badges (absent on games cached before these were kept).
  participantId?: number; wardsPlaced?: number; wardsKilled?: number; visionWardsBoughtInGame?: number; firstBloodKill?: boolean; firstBloodAssist?: boolean;
  totalDamageTaken?: number; damageDealtToTurrets?: number; damageDealtToObjectives?: number; turretTakedowns?: number; largestMultiKill?: number;
  largestKillingSpree?: number; totalTimeSpentDead?: number; timeCCingOthers?: number; objectivesStolen?: number; totalHealsOnTeammates?: number; totalDamageShieldedOnTeammates?: number;
  /** Every rune taken, with its end-of-game values (var1 to var3: damage dealt, mana restored…; absent on games cached before they were kept). */
  perks?: { styles: { style: number; selections: { perk: number; var1?: number; var2?: number; var3?: number }[] }[] };
  firstTowerKill?: boolean; firstTowerAssist?: boolean;
  /** Pings sent during the game, by kind (absent on games cached before they were kept). */
  assistMePings?: number; enemyMissingPings?: number; onMyWayPings?: number; enemyVisionPings?: number; needVisionPings?: number;
  pushPings?: number; allInPings?: number; getBackPings?: number; holdPings?: number; dangerPings?: number; visionClearedPings?: number; commandPings?: number;
  /** A few of Riot's end-of-game "challenges" counters (per player unless the name says team), for the badges. */
  challenges?: Partial<Record<ChallengeKey, number>>;
};
export const CHALLENGES = ["kda", "killParticipation", "soloKills", "kTurretsDestroyedBeforePlatesFall", "baronTakedowns", "dragonTakedowns",
  "teamBaronKills", "laningPhaseGoldExpAdvantage", "teamDamagePercentage", "visionScorePerMinute", "wardTakedowns", "controlWardsPlaced",
  "saveAllyFromDeath", "effectiveHealAndShielding", "enemyChampionImmobilizations", "outnumberedKills", "perfectGame", "epicMonsterSteals",
  "survivedSingleDigitHpCount", "skillshotsDodged"] as const;
export type ChallengeKey = (typeof CHALLENGES)[number];
export type Match = {
  metadata: { matchId: string };
  info: {
    gameCreation: number; gameDuration: number; gameEndTimestamp?: number; queueId: number; participants: MatchPlayer[];
    /** Objectives taken by each team: towers, dragons, barons, void grubs (horde), heralds. */
    teams?: { teamId: number; objectives: Record<string, { kills: number }>; bans?: { championId: number; pickTurn: number }[] }[];
  };
};
/** Most recent first. `queue`: a Riot queue id (420 solo, 440 flex, 450 ARAM), or none for every queue. */
/** `start` pages through older games (0 = most recent); `since` (epoch seconds) drops games before that date. */
export const getMatchIds = (cluster: string, puuid: string, queue?: number, count = 20, start = 0, since?: number) =>
  cached(`ids:${puuid}:${queue ?? ""}:${count}:${start}:${since ?? ""}`, start ? 10 * 60_000 : 60_000, async () =>
    (await riot<string[]>(`https://${cluster}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?count=${count}&start=${start}${queue ? `&queue=${queue}` : ""}${since ? `&startTime=${since}` : ""}`)) ?? [],
  );
const KEEP = ["puuid", "teamId", "win", "championId", "teamPosition", "riotIdGameName", "riotIdTagline", "kills", "deaths", "assists",
  "totalMinionsKilled", "neutralMinionsKilled", "visionScore", "totalDamageDealtToChampions", "goldEarned", "champLevel", "gameEndedInEarlySurrender",
  "item0", "item1", "item2", "item3", "item4", "item5", "item6", "summoner1Id", "summoner2Id",
  "participantId", "wardsPlaced", "wardsKilled", "visionWardsBoughtInGame", "firstBloodKill", "firstBloodAssist", "totalDamageTaken", "damageDealtToTurrets",
  "damageDealtToObjectives", "turretTakedowns", "largestMultiKill", "largestKillingSpree", "totalTimeSpentDead", "timeCCingOthers", "objectivesStolen", "totalHealsOnTeammates", "totalDamageShieldedOnTeammates", "firstTowerKill", "firstTowerAssist",
  "assistMePings", "enemyMissingPings", "onMyWayPings", "enemyVisionPings", "needVisionPings", "pushPings", "allInPings", "getBackPings", "holdPings",
  "dangerPings", "visionClearedPings", "commandPings"] as const;
export const OBJECTIVES = ["tower", "dragon", "baron", "horde", "riftHerald"] as const;
/** A finished game never changes: kept for a day, trimmed to the fields we show (a raw match is ~40 KB, the isolate has 128 MB). */
export const getMatch = (cluster: string, id: string) =>
  cached(`match:${id}`, 24 * 60 * 60_000, async () => {
    const m = await riot<Match>(`https://${cluster}.api.riotgames.com/lol/match/v5/matches/${id}`);
    if (!m) return null;
    const platform = id.split("_")[0];
    for (const p of m.info.participants) remember({ name: p.riotIdGameName, tag: p.riotIdTagline, platform, puuid: p.puuid });
    const { gameCreation, gameDuration, gameEndTimestamp, queueId, participants, teams } = m.info;
    return {
      metadata: { matchId: id },
      info: {
        gameCreation, gameDuration, gameEndTimestamp, queueId,
        teams: teams?.map((t) => ({ teamId: t.teamId, objectives: Object.fromEntries(OBJECTIVES.map((o) => [o, { kills: t.objectives?.[o]?.kills ?? 0 }])),
          // Champions this team banned, in pick order (-1 = no ban).
          bans: (t.bans ?? []).map((b) => ({ championId: b.championId, pickTurn: b.pickTurn })) })),
        participants: participants.map((p) => ({
          ...(Object.fromEntries(KEEP.map((k) => [k, p[k]])) as unknown as MatchPlayer),
          challenges: p.challenges && Object.fromEntries(CHALLENGES.flatMap((k) => (typeof p.challenges?.[k] === "number" ? [[k, Math.round(p.challenges[k]! * 1000) / 1000]] : []))),
          perks: p.perks && { styles: p.perks.styles.map((s) => ({ style: s.style, selections: s.selections.map((x) => ({ perk: x.perk, var1: x.var1, var2: x.var2, var3: x.var3 })) })) },
        })),
      },
    } satisfies Match;
  });

/**
 * One match straight over node:https, for background jobs: it stays outside React's request-scoped fetch (which
 * replays the first answer for a URL, a refusal included, for as long as the request's context lives).
 * Returns only what the LP chart needs. `status` 404: Riot no longer has the game; 429: wait `retryAfter` seconds.
 */
export function getMatchRaw(cluster: string, id: string, puuid: string) {
  type Out = { status: number; retryAfter: number; game: { id: string; end: number; win: boolean; remake: boolean; championId: number; role: string; k: number; d: number; a: number; dur: number; side: number } | null };
  return new Promise<Out>((resolve) => {
    const key = process.env.RIOT_API_KEY;
    if (!key || process.env.RIOT_MOCK === "1") return resolve({ status: 401, retryAfter: 0, game: null });
    const req = https.get(`https://${cluster}.api.riotgames.com/lol/match/v5/matches/${id}`, { headers: { "X-Riot-Token": key, "User-Agent": UA } }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c) => (body += c));
      res.on("end", () => {
        const out: Out = { status: res.statusCode ?? 0, retryAfter: Number(res.headers["retry-after"] ?? 5), game: null };
        if (out.status === 200) {
          try {
            const m = JSON.parse(body) as Match;
            const me = m.info.participants.find((p) => p.puuid === puuid);
            if (me) out.game = { id, end: m.info.gameEndTimestamp ?? m.info.gameCreation + m.info.gameDuration * 1000, win: me.win, remake: !!me.gameEndedInEarlySurrender || m.info.gameDuration < 300, championId: me.championId, role: me.teamPosition ?? "", k: me.kills, d: me.deaths, a: me.assists, dur: m.info.gameDuration, side: me.teamId };
          } catch {
            out.status = 0;
          }
        }
        resolve(out);
      });
    });
    req.on("error", () => resolve({ status: 0, retryAfter: 5, game: null }));
    req.setTimeout(15_000, () => req.destroy());
  });
}

/** A game minute by minute, trimmed to what the analysis reads. `gold`, `xp`, `cs`: one value per participant id (index 0 = id 1). */
export type Timeline = {
  /** One reading a minute, per participant in id order. `pos` is where each one stood at that reading (absent on old data). */
  frames: { t: number; gold: number[]; xp: number[]; cs: number[]; level: number[]; pos?: [number, number][] }[];
  kills: { t: number; killer: number; victim: number; assists: number[]; x: number; y: number; bounty: number }[];
  wards: { t: number; by: number; kind: string; placed: boolean }[];
  monsters: { t: number; by: number; team: number; kind: string; sub?: string; assists: number[]; x?: number; y?: number }[];
  buildings: { t: number; by: number; lostBy: number; kind: string; lane: string }[];
  items: { t: number; by: number; item: number }[];
};
type RawFrame = {
  timestamp: number;
  participantFrames: Record<string, { totalGold: number; xp: number; level: number; minionsKilled: number; jungleMinionsKilled: number; position?: { x?: number; y?: number } }>;
  events: Record<string, unknown>[];
};
export const getTimeline = (cluster: string, id: string) =>
  cached(`timeline:${id}`, 24 * 60 * 60_000, async (): Promise<Timeline | null> => {
    const raw = await riot<{ info: { frames: RawFrame[] } }>(`https://${cluster}.api.riotgames.com/lol/match/v5/matches/${id}/timeline`);
    if (!raw) return null;
    const out: Timeline = { frames: [], kills: [], wards: [], monsters: [], buildings: [], items: [] };
    const num = (v: unknown) => (typeof v === "number" ? v : 0);
    for (const f of raw.info.frames) {
      const ids = Object.keys(f.participantFrames).map(Number).sort((a, b) => a - b);
      const pick = (g: (p: RawFrame["participantFrames"][string]) => number) => ids.map((i) => g(f.participantFrames[i]));
      out.frames.push({ t: f.timestamp, gold: pick((p) => p.totalGold), xp: pick((p) => p.xp), cs: pick((p) => p.minionsKilled + p.jungleMinionsKilled), level: pick((p) => p.level), pos: ids.map((i): [number, number] => [num(f.participantFrames[i].position?.x), num(f.participantFrames[i].position?.y)]) });
      for (const e of f.events) {
        const t = num(e.timestamp);
        if (e.type === "CHAMPION_KILL") {
          const pos = (e.position ?? {}) as { x?: number; y?: number };
          out.kills.push({ t, killer: num(e.killerId), victim: num(e.victimId), assists: (e.assistingParticipantIds as number[] | undefined) ?? [], x: num(pos.x), y: num(pos.y), bounty: num(e.bounty) + num(e.shutdownBounty) });
        } else if (e.type === "WARD_PLACED") out.wards.push({ t, by: num(e.creatorId), kind: String(e.wardType ?? ""), placed: true });
        else if (e.type === "WARD_KILL") out.wards.push({ t, by: num(e.killerId), kind: String(e.wardType ?? ""), placed: false });
        else if (e.type === "ELITE_MONSTER_KILL") out.monsters.push({ x: (e.position as { x?: number } | undefined)?.x, y: (e.position as { y?: number } | undefined)?.y, t, by: num(e.killerId), team: num(e.killerTeamId), kind: String(e.monsterType ?? ""), sub: e.monsterSubType ? String(e.monsterSubType) : undefined, assists: (e.assistingParticipantIds as number[] | undefined) ?? [] });
        else if (e.type === "BUILDING_KILL") out.buildings.push({ t, by: num(e.killerId), lostBy: num(e.teamId), kind: String(e.buildingType ?? ""), lane: String(e.laneType ?? "") });
        else if (e.type === "ITEM_PURCHASED") out.items.push({ t, by: num(e.participantId), item: num(e.itemId) });
      }
    }
    return out;
  });

/** A player's League challenges (the tokens): level and value per challenge, the three tokens and the title they show. */
export type PlayerChallenges = {
  totalPoints: { level: string; current: number; max: number; percentile?: number };
  categoryPoints: Record<string, { level: string; current: number; max: number; percentile?: number }>;
  challenges: { challengeId: number; percentile: number; level: string; value: number; achievedTime?: number; position?: number; playersInLevel?: number }[];
  /** `challengeIds`: the tokens on show; `title`: a title id (see data/challenges.json "titles"). */
  preferences: { challengeIds?: number[]; title?: string; bannerAccent?: string; crestBorder?: string; prestigeCrestBorderLevel?: number };
};
export const getChallenges = (platform: string, puuid: string) =>
  cached(`challenges:${puuid}`, 10 * 60_000, () => riot<PlayerChallenges>(`https://${platform}.api.riotgames.com/lol/challenges/v1/player-data/${puuid}`));
