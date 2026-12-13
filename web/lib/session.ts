import "server-only";
import { cookies } from "next/headers";
import type { User } from "./accounts";
import { b64url, unb64url } from "./jwt";

// The signed-in user (lib/accounts.ts): signed in with Riot, Google or Apple. Only Riot Sign-On proves the user owns a
// Riot account, so the Riot fields are there only once RSO has run on this account.
// The session is a cookie we sign ourselves (HMAC-SHA256 through Web Crypto, so it runs the same on Workers and Node):
// base64url(JSON) + "." + base64url(signature). Nothing secret is inside, only who the player is and until when.

export const SESSION_COOKIE = "tb-session";
/** The short-lived cookie that carries the OAuth `state` between /api/auth/login and /api/auth/callback. */
export const STATE_COOKIE = "tb-oauth";
export const SESSION_DAYS = 30;

/** uid: the thebuild account. The Riot fields: the Riot account proven through RSO, when there is one. */
export type Session = { uid: string; puuid?: string; gameName?: string; tagLine?: string; region?: string; exp: number; dev?: true };

const isProd = process.env.NODE_ENV === "production";

/** RSO is on when Riot has given us credentials and a session secret is set. */
export const rsoEnabled = () =>
  !!(process.env.RSO_CLIENT_ID && process.env.RSO_CLIENT_SECRET && process.env.RSO_REDIRECT_URI && process.env.SESSION_SECRET);

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.SESSION_SECRET);
export const appleEnabled = () =>
  !!(process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY && process.env.SESSION_SECRET);

/** The fake login (type any Riot ID) exists only on a local dev server that has no RSO credentials. Never in production. */
export const devLoginAllowed = () => !isProd && !process.env.RSO_CLIENT_ID;

/** The signing key. A fixed one is used on a dev server without SESSION_SECRET; production refuses to sign without it. */
function secret(): string | null {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  return isProd ? null : "thebuild-dev-only-session-secret-not-for-production";
}

const enc = new TextEncoder();

async function hmac(data: string, key: string): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}
const same = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
};

/** Signs any small JSON value. Returns null when no key is available (production without SESSION_SECRET). */
export async function seal(value: object): Promise<string | null> {
  const key = secret();
  if (!key) return null;
  const body = b64url(enc.encode(JSON.stringify(value)));
  return `${body}.${b64url(await hmac(body, key))}`;
}

/** Checks the signature and the `exp` field (ms). Anything wrong reads as nothing. */
export async function unseal<T extends { exp: number }>(token: string | undefined): Promise<T | null> {
  const key = secret();
  if (!key || !token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    if (!same(unb64url(sig), await hmac(body, key))) return null;
    const v = JSON.parse(new TextDecoder().decode(unb64url(body))) as T;
    return typeof v?.exp === "number" && v.exp > Date.now() ? v : null;
  } catch {
    return null;
  }
}

/** Cookie flags: httpOnly, SameSite=Lax, Secure (on a plain-http local dev server Secure is left off so the cookie sticks). */
export const cookieOptions = (maxAgeSec: number, https: boolean) => ({
  httpOnly: true, secure: isProd || https, sameSite: "lax" as const, path: "/", maxAge: maxAgeSec,
});

export async function sessionCookie(user: User, https: boolean, dev?: true) {
  const s: Session = { uid: user.id, ...user.riot, ...(dev && { dev }), exp: Date.now() + SESSION_DAYS * 86_400_000 };
  const value = await seal(s);
  return value && { name: SESSION_COOKIE, value, options: cookieOptions(SESSION_DAYS * 86_400, https) };
}

/** The signed-in player for this request, or null. A dev session is ignored if the server is not a dev server any more. */
export async function getSession(): Promise<Session | null> {
  const s = await unseal<Session>((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s || typeof s.uid !== "string") return null; // also drops the sessions from before accounts (no uid)
  if (s.dev && !devLoginAllowed()) return null;
  return s;
}

/** Same-origin check for our own POST routes (forms on this site only). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host"); } catch { return false; }
}

/** Only paths on this site, never "//evil.com" or a full URL. */
export const safeNext = (n: unknown) => (typeof n === "string" && /^\/(?![/\\])/.test(n) ? n : "/account");
