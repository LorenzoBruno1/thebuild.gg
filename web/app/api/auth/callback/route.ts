import { NextResponse, type NextRequest } from "next/server";
import { accountMe, exchangeCode, lolRegion } from "@/lib/rso";
import { regionInfo } from "@/lib/regions";
import { STATE_COOKIE, rsoEnabled, safeNext, sessionCookie, unseal } from "@/lib/session";

type State = { state: string; region: string; next: string; exp: number };

/** Riot sends the player back here with `code` and `state`. Never log the code or the tokens. */
export async function GET(req: NextRequest) {
  const fail = (error: string) => {
    const res = NextResponse.redirect(new URL(`/account?error=${error}`, req.url));
    res.cookies.delete(STATE_COOKIE);
    return res;
  };
  if (!rsoEnabled()) return fail("unavailable");
  const sp = req.nextUrl.searchParams;
  if (sp.get("error")) return fail("denied");
  const code = sp.get("code"), state = sp.get("state");
  const saved = await unseal<State>(req.cookies.get(STATE_COOKIE)?.value);
  if (!code || !state || !saved || saved.state !== state) return fail("state");

  let me;
  try {
    const token = await exchangeCode(code);
    me = token && (await accountMe(token, regionInfo(saved.region)?.cluster));
  } catch {
    me = null;
  }
  if (!me) return fail("riot");
  const region = await lolRegion(me.puuid, saved.region);
  const c = await sessionCookie({ ...me, region }, req.nextUrl.protocol === "https:");
  if (!c) return fail("config");
  const res = NextResponse.redirect(new URL(safeNext(saved.next), req.url));
  res.cookies.set(c.name, c.value, c.options);
  res.cookies.delete(STATE_COOKIE);
  return res;
}
