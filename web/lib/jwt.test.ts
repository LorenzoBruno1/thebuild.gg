import { test } from "node:test";
import assert from "node:assert/strict";
import { b64url, decodeJwt, idTokenSubject, signEs256, unb64url } from "./jwt.ts";

const tok = (p: object) => `x.${b64url(new TextEncoder().encode(JSON.stringify(p)))}.y`;
const want = { iss: ["https://accounts.google.com"], aud: "client", nonce: "n1" };
const good = { sub: "123", iss: "https://accounts.google.com", aud: "client", exp: Date.now() / 1000 + 60, nonce: "n1" };

test("idTokenSubject accepts a valid token and refuses every wrong claim", () => {
  assert.equal(idTokenSubject(tok(good), want), "123");
  assert.equal(idTokenSubject(tok({ ...good, aud: ["other", "client"] }), want), "123");
  for (const bad of [{ iss: "https://evil" }, { aud: "other" }, { exp: 1 }, { nonce: "n2" }, { sub: "" }]) {
    assert.equal(idTokenSubject(tok({ ...good, ...bad }), want), null, JSON.stringify(bad));
  }
  assert.equal(idTokenSubject("garbage", want), null);
});

test("signEs256 makes a JWT that verifies with the matching public key", async () => {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const der = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey));
  const pem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(der).toString("base64")}\n-----END PRIVATE KEY-----`;
  const jwt = await signEs256(pem, { kid: "K1" }, { iss: "TEAM", sub: "svc" });
  const [h, p, s] = jwt.split(".");
  assert.deepEqual(decodeJwt(jwt), { iss: "TEAM", sub: "svc" });
  assert.equal(JSON.parse(new TextDecoder().decode(unb64url(h))).kid, "K1");
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, kp.publicKey, unb64url(s), new TextEncoder().encode(`${h}.${p}`));
  assert.ok(ok);
});
