// Small JWT helpers on Web Crypto, so they run the same on Workers and Node. No "@/" import: the tests load this file.

const enc = new TextEncoder();
export const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const json64 = (v: object) => b64url(enc.encode(JSON.stringify(v)));

/** The payload of a JWT, unverified. Null if it does not parse. */
export function decodeJwt(token: unknown): Record<string, unknown> | null {
  if (typeof token !== "string") return null;
  try {
    const v = JSON.parse(new TextDecoder().decode(unb64url(token.split(".")[1] ?? "")));
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Checks an OpenID ID token's claims. Its signature is not checked: the token comes straight from the provider's token
 * endpoint over TLS, authenticated with our client secret, which OpenID Connect Core 3.1.3.7 accepts in place of it.
 * Returns the subject (the provider's stable user id) or null.
 */
export function idTokenSubject(token: unknown, want: { iss: string[]; aud: string; nonce: string }, now = Date.now()): string | null {
  const p = decodeJwt(token);
  if (!p || typeof p.sub !== "string" || !p.sub) return null;
  if (!want.iss.includes(String(p.iss))) return null;
  const aud = Array.isArray(p.aud) ? p.aud : [p.aud];
  if (!aud.includes(want.aud)) return null;
  if (typeof p.exp !== "number" || p.exp * 1000 < now) return null;
  if (p.nonce !== want.nonce) return null;
  return p.sub;
}

/** Signs a JWT with ES256 from a PKCS#8 PEM key (Apple's .p8 file). Web Crypto's ECDSA output is already JWS's r||s form. */
export async function signEs256(pem: string, header: object, claims: object): Promise<string> {
  const der = unb64url(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "").replace(/\+/g, "-").replace(/\//g, "_"));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const data = `${json64({ alg: "ES256", typ: "JWT", ...header })}.${json64(claims)}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(data)));
  return `${data}.${b64url(sig)}`;
}

/** PKCE (RFC 7636): a random verifier and its S256 challenge. */
export async function pkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(verifier))));
  return { verifier, challenge };
}

export const randomToken = () => b64url(crypto.getRandomValues(new Uint8Array(24)));
