import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { signIn, type Provider, type Riot } from "./accounts";
import { accountStore } from "./users";
import { STATE_COOKIE, getSession, safeNext, sessionCookie } from "./session";

/** The OAuth round trip's state, sealed in a short-lived httpOnly cookie between /api/auth/login and the callback. */
export type OAuthState = { provider: Provider; state: string; nonce: string; verifier?: string; region: string; next: string; exp: number };

/** Back to /account with an error code (shown by the page), dropping the round-trip cookie. */
export function authError(req: NextRequest, error: string) {
  const res = NextResponse.redirect(new URL(`/account?error=${error}`, req.url), 303);
  res.cookies.delete(STATE_COOKIE);
  return res;
}

/** Ends a sign-in: finds or creates the account (linking to the one signed in, if any), sets the session, goes on. */
export async function finishSignIn(req: NextRequest, provider: Provider, subject: string, next: string, riot?: Riot, dev?: true) {
  const current = (await getSession())?.uid ?? null;
  let result;
  try {
    result = await signIn(await accountStore(), provider, subject, current, riot);
  } catch {
    return authError(req, "storage");
  }
  if ("error" in result) return authError(req, result.error);
  const c = await sessionCookie(result.user, req.nextUrl.protocol === "https:", dev);
  if (!c) return authError(req, "config");
  const res = NextResponse.redirect(new URL(safeNext(next), req.url), 303);
  res.cookies.set(c.name, c.value, c.options);
  res.cookies.delete(STATE_COOKIE);
  return res;
}
