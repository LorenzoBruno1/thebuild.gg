import type { NextRequest } from "next/server";
import { accountMe, exchangeCode, lolRegion } from "@/lib/rso";
import { regionInfo } from "@/lib/regions";
import { authError, finishSignIn, type OAuthState } from "@/lib/signin";
import { STATE_COOKIE, rsoEnabled, unseal } from "@/lib/session";

/** Riot sends the player back here with `code` and `state` (this path is the redirect URI registered with Riot). Never log the code or the tokens. */
export async function GET(req: NextRequest) {
  if (!rsoEnabled()) return authError(req, "unavailable");
  const sp = req.nextUrl.searchParams;
  if (sp.get("error")) return authError(req, "denied");
  const code = sp.get("code"), state = sp.get("state");
  const saved = await unseal<OAuthState>(req.cookies.get(STATE_COOKIE)?.value);
  if (!code || !state || !saved || saved.provider !== "riot" || saved.state !== state) return authError(req, "state");
  let me;
  try {
    const token = await exchangeCode(code);
    me = token && (await accountMe(token, regionInfo(saved.region)?.cluster));
  } catch {
    me = null;
  }
  if (!me) return authError(req, "riot");
  const region = await lolRegion(me.puuid, saved.region);
  return finishSignIn(req, "riot", me.puuid, saved.next, { ...me, region });
}
