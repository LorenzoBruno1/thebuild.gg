import type { NextRequest } from "next/server";
import { appleSubject } from "@/lib/oauth";
import { authError, finishSignIn, type OAuthState } from "@/lib/signin";
import { STATE_COOKIE, appleEnabled, unseal } from "@/lib/session";

/** Apple sends the user back here with `code` and `state`. Never log the code or the tokens. */
export async function GET(req: NextRequest) {
  if (!appleEnabled()) return authError(req, "unavailable");
  const sp = req.nextUrl.searchParams;
  if (sp.get("error")) return authError(req, "denied");
  const code = sp.get("code"), state = sp.get("state");
  const saved = await unseal<OAuthState>(req.cookies.get(STATE_COOKIE)?.value);
  if (!code || !state || !saved || saved.provider !== "apple" || saved.state !== state) return authError(req, "state");
  const subject = await appleSubject(req.nextUrl.origin, code, saved.nonce).catch(() => null);
  if (!subject) return authError(req, "apple");
  return finishSignIn(req, "apple", subject, saved.next);
}
