import "server-only";
import { REGIONS, regionInfo } from "./regions";

// Riot Sign-On (OAuth 2 authorization code). Switched on by RSO_CLIENT_ID, RSO_CLIENT_SECRET, RSO_REDIRECT_URI and
// SESSION_SECRET (see lib/session.ts rsoEnabled). Tokens are used once, to read who signed in, and never stored or logged.

const AUTH = "https://auth.riotgames.com";

export function authorizeUrl(state: string): string {
  const q = new URLSearchParams({
    client_id: process.env.RSO_CLIENT_ID!,
    redirect_uri: process.env.RSO_REDIRECT_URI!,
    response_type: "code",
    scope: "openid",
    state,
  });
  return `${AUTH}/authorize?${q}`;
}

/** Trades the one-time code for an access token. Null on any failure (the reason is not logged: it may echo secrets). */
export async function exchangeCode(code: string): Promise<string | null> {
  const basic = btoa(`${process.env.RSO_CLIENT_ID}:${process.env.RSO_CLIENT_SECRET}`);
  const r = await fetch(`${AUTH}/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: process.env.RSO_REDIRECT_URI! }),
    cache: "no-store",
  });
  if (!r.ok) return null;
  const j = (await r.json().catch(() => null)) as { access_token?: unknown } | null;
  return typeof j?.access_token === "string" ? j.access_token : null;
}

export type Me = { puuid: string; gameName: string; tagLine: string };

/** The account behind the access token. Any regional cluster answers for every account. */
export async function accountMe(accessToken: string, cluster = "europe"): Promise<Me | null> {
  const r = await fetch(`https://${cluster}.api.riotgames.com/riot/account/v1/accounts/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!r.ok) return null;
  const a = (await r.json().catch(() => null)) as Partial<Me> | null;
  return a && typeof a.puuid === "string" && typeof a.gameName === "string" && typeof a.tagLine === "string"
    ? { puuid: a.puuid, gameName: a.gameName, tagLine: a.tagLine }
    : null;
}

/** The League server the account plays on (Riot's region-by-puuid endpoint, our API key), as our slug ("euw"). */
export async function lolRegion(puuid: string, fallback: string): Promise<string> {
  const key = process.env.RIOT_API_KEY;
  const cluster = regionInfo(fallback)?.cluster ?? "europe";
  if (key) {
    try {
      const r = await fetch(`https://${cluster}.api.riotgames.com/riot/account/v1/region/by-game/lol/by-puuid/${encodeURIComponent(puuid)}`, {
        headers: { "X-Riot-Token": key }, cache: "no-store",
      });
      if (r.ok) {
        const platform = String(((await r.json()) as { region?: string }).region ?? "").toLowerCase();
        const hit = REGIONS.find((x) => x[1] === platform);
        if (hit) return hit[0];
      }
    } catch { /* fall back to the server picked on the sign-in page */ }
  }
  return regionInfo(fallback) ? fallback : "euw";
}
