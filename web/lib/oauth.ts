import "server-only";
import { idTokenSubject, signEs256 } from "./jwt";

// Google and Apple sign-in (OpenID Connect, authorization code). Only the provider's stable user id ("sub") is kept:
// no email, no name. Tokens are read once and never stored or logged.

export const redirectUri = (origin: string, provider: "google" | "apple") => `${origin}/api/auth/callback/${provider}`;

export function googleAuthorizeUrl(origin: string, state: string, nonce: string, challenge: string) {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(origin, "google"), response_type: "code", scope: "openid",
    state, nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/** No scope asked (no name, no email), which lets Apple answer with a plain GET redirect instead of a cross-site POST. */
export function appleAuthorizeUrl(origin: string, state: string, nonce: string) {
  const q = new URLSearchParams({ client_id: process.env.APPLE_CLIENT_ID!, redirect_uri: redirectUri(origin, "apple"), response_type: "code", response_mode: "query", state, nonce });
  return `https://appleid.apple.com/auth/authorize?${q}`;
}

async function idToken(url: string, body: Record<string, string>): Promise<unknown> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body), cache: "no-store" });
  if (!r.ok) return null;
  return ((await r.json().catch(() => null)) as { id_token?: unknown } | null)?.id_token ?? null;
}

/** The Google account id behind a code, or null. */
export async function googleSubject(origin: string, code: string, verifier: string, nonce: string): Promise<string | null> {
  const token = await idToken("https://oauth2.googleapis.com/token", {
    code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    redirect_uri: redirectUri(origin, "google"), grant_type: "authorization_code", code_verifier: verifier,
  });
  return idTokenSubject(token, { iss: ["https://accounts.google.com", "accounts.google.com"], aud: process.env.GOOGLE_CLIENT_ID!, nonce });
}

/** Apple's client secret is a short JWT signed with our .p8 key (team id, key id, Services ID). */
const appleSecret = () => {
  const now = Math.floor(Date.now() / 1000);
  return signEs256(process.env.APPLE_PRIVATE_KEY!.replace(/\\n/g, "\n"), { kid: process.env.APPLE_KEY_ID },
    { iss: process.env.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: process.env.APPLE_CLIENT_ID });
};

/** The Apple account id behind a code, or null. */
export async function appleSubject(origin: string, code: string, nonce: string): Promise<string | null> {
  const token = await idToken("https://appleid.apple.com/auth/token", {
    code, client_id: process.env.APPLE_CLIENT_ID!, client_secret: await appleSecret(), redirect_uri: redirectUri(origin, "apple"), grant_type: "authorization_code",
  });
  return idTokenSubject(token, { iss: ["https://appleid.apple.com"], aud: process.env.APPLE_CLIENT_ID!, nonce });
}
