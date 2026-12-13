import { NextResponse, type NextRequest } from "next/server";
import { getAccount, RiotError } from "@/lib/riot";
import { parseRiotId, regionInfo } from "@/lib/regions";
import { authorizeUrl } from "@/lib/rso";
import { appleAuthorizeUrl, googleAuthorizeUrl } from "@/lib/oauth";
import { pkce, randomToken } from "@/lib/jwt";
import { authError, finishSignIn, type OAuthState } from "@/lib/signin";
import { STATE_COOKIE, appleEnabled, cookieOptions, devLoginAllowed, googleEnabled, rsoEnabled, safeNext, sameOrigin, seal } from "@/lib/session";

/**
 * Sign in, or link one more method to the account signed in: /api/auth/login?provider=riot|google|apple&next=/path.
 * Off to the provider with a random `state` and `nonce` (and a PKCE verifier for Google) kept in a signed httpOnly cookie,
 * checked by /api/auth/callback[/provider]. Riot without RSO credentials, on a dev server only: the dev form on /account.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const provider = sp.get("provider") ?? "riot";
  const region = regionInfo(sp.get("region") ?? "") ? sp.get("region")! : "euw";
  const base = { state: randomToken(), nonce: randomToken(), region, next: safeNext(sp.get("next")), exp: Date.now() + 10 * 60_000 };
  const origin = req.nextUrl.origin;
  let url: string, st: OAuthState;
  if (provider === "google" && googleEnabled()) {
    const { verifier, challenge } = await pkce();
    st = { provider, ...base, verifier };
    url = googleAuthorizeUrl(origin, st.state, st.nonce, challenge);
  } else if (provider === "apple" && appleEnabled()) {
    st = { provider, ...base };
    url = appleAuthorizeUrl(origin, st.state, st.nonce);
  } else if (provider === "riot" && rsoEnabled()) {
    st = { provider, ...base };
    url = authorizeUrl(st.state);
  } else {
    return NextResponse.redirect(new URL(provider === "riot" && devLoginAllowed() ? "/account?dev=1" : "/account?error=unavailable", req.url));
  }
  const sealed = await seal(st);
  if (!sealed) return authError(req, "config");
  const res = NextResponse.redirect(url);
  res.cookies.set(STATE_COOKIE, sealed, cookieOptions(600, req.nextUrl.protocol === "https:"));
  return res;
}

/** Dev-only fake Riot login: sign in as any Riot ID typed in the /account form. Does not exist in production or once RSO is set up. */
export async function POST(req: NextRequest) {
  if (!devLoginAllowed()) return new NextResponse(null, { status: 404 });
  if (!sameOrigin(req)) return new NextResponse(null, { status: 403 });
  const form = await req.formData();
  const id = parseRiotId(String(form.get("riotId") ?? ""));
  const reg = regionInfo(String(form.get("region") ?? ""));
  if (!id || !reg) return authError(req, "riotid");
  let account;
  try {
    account = await getAccount(reg.cluster, id.name, id.tag);
  } catch (e) {
    return authError(req, e instanceof RiotError && e.kind === "rate" ? "busy" : "riot");
  }
  if (!account) return authError(req, "notfound");
  return finishSignIn(req, "riot", account.puuid, "/account", { puuid: account.puuid, gameName: account.gameName, tagLine: account.tagLine, region: reg.slug }, true);
}
