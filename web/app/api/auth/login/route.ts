import { NextResponse, type NextRequest } from "next/server";
import { getAccount, RiotError } from "@/lib/riot";
import { parseRiotId, regionInfo } from "@/lib/regions";
import { authorizeUrl } from "@/lib/rso";
import { STATE_COOKIE, cookieOptions, devLoginAllowed, rsoEnabled, safeNext, sameOrigin, seal, sessionCookie } from "@/lib/session";

const back = (req: NextRequest, error: string) => NextResponse.redirect(new URL(`/account?error=${error}`, req.url), 303);

/**
 * Sign in. With RSO credentials: off to Riot's sign-in page, with a random `state` kept in a signed httpOnly cookie
 * (checked by /api/auth/callback). Without them, on a dev server only: back to /account, which shows the dev form.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const region = regionInfo(sp.get("region") ?? "") ? sp.get("region")! : "euw";
  if (rsoEnabled()) {
    const state = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    const sealed = await seal({ state, region, next: safeNext(sp.get("next")), exp: Date.now() + 10 * 60_000 });
    if (!sealed) return back(req, "config");
    const res = NextResponse.redirect(authorizeUrl(state));
    res.cookies.set(STATE_COOKIE, sealed, cookieOptions(600, req.nextUrl.protocol === "https:"));
    return res;
  }
  return NextResponse.redirect(new URL(devLoginAllowed() ? "/account?dev=1" : "/account?error=unavailable", req.url));
}

/** Dev-only fake login: sign in as any Riot ID typed in the /account form. Does not exist in production or once RSO is set up. */
export async function POST(req: NextRequest) {
  if (!devLoginAllowed()) return new NextResponse(null, { status: 404 });
  if (!sameOrigin(req)) return new NextResponse(null, { status: 403 });
  const form = await req.formData();
  const id = parseRiotId(String(form.get("riotId") ?? ""));
  const reg = regionInfo(String(form.get("region") ?? ""));
  if (!id || !reg) return back(req, "riotid");
  let account;
  try {
    account = await getAccount(reg.cluster, id.name, id.tag);
  } catch (e) {
    return back(req, e instanceof RiotError && e.kind === "rate" ? "busy" : "riot");
  }
  if (!account) return back(req, "notfound");
  const c = await sessionCookie({ puuid: account.puuid, gameName: account.gameName, tagLine: account.tagLine, region: reg.slug, dev: true }, req.nextUrl.protocol === "https:");
  if (!c) return back(req, "config");
  const res = NextResponse.redirect(new URL("/account", req.url), 303);
  res.cookies.set(c.name, c.value, c.options);
  return res;
}
