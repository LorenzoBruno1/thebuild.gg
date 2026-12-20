import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PROVIDERS, memoryStore, type AccountStore, type Provider, type User } from "./accounts";

// Where accounts live: Cloudflare D1 when the Worker has a `DB` binding (tables in migrations/0002_users.sql),
// else .data/accounts.json, which only lasts on a local dev server. Production without D1 refuses to write.

type D1 = {
  prepare(sql: string): { bind(...v: unknown[]): { first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> } };
};
type UserRow = { id: string; puuid: string | null; game_name: string | null; tag_line: string | null; region: string | null; created_at: number };

const fromRow = (r: UserRow): User => ({
  id: r.id, createdAt: r.created_at,
  ...(r.puuid && { riot: { puuid: r.puuid, gameName: r.game_name ?? "", tagLine: r.tag_line ?? "", region: r.region ?? "euw" } }),
});

const d1Store = (db: D1): AccountStore => ({
  async user(id) {
    const r = await db.prepare("SELECT id, puuid, game_name, tag_line, region, created_at FROM users WHERE id = ?").bind(id).first<UserRow>();
    return r && fromRow(r);
  },
  async owner(p, s) {
    return (await db.prepare("SELECT user_id FROM identities WHERE provider = ? AND subject = ?").bind(p, s).first<{ user_id: string }>())?.user_id ?? null;
  },
  async providers(id) {
    const { results } = await db.prepare("SELECT provider FROM identities WHERE user_id = ?").bind(id).all<{ provider: Provider }>();
    return PROVIDERS.filter((p) => results.some((r) => r.provider === p));
  },
  async createUser(u) {
    await db.prepare("INSERT INTO users (id, created_at) VALUES (?, ?)").bind(u.id, u.createdAt).run();
  },
  async setRiot(id, r) {
    // The puuid is unique: a Riot account reaches this only through its own identity row, so no other user holds it.
    await db.prepare("UPDATE users SET puuid = ?, game_name = ?, tag_line = ?, region = ? WHERE id = ?").bind(r.puuid, r.gameName, r.tagLine, r.region, id).run();
  },
  async attach(p, s, id) {
    await db.prepare("INSERT INTO identities (provider, subject, user_id, created_at) VALUES (?, ?, ?, ?)").bind(p, s, id, Date.now()).run();
  },
  async deleteUser(id) {
    // The identities first: the foreign key cascades too, but this does not rely on it being switched on.
    await db.prepare("DELETE FROM identities WHERE user_id = ?").bind(id).run();
    await db.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
  },
});

const FILE = path.join(process.cwd(), ".data", "accounts.json");
async function fileStore(): Promise<AccountStore> {
  if (process.env.NODE_ENV === "production") throw new Error("no-storage"); // a Worker's disk forgets: refuse rather than pretend
  const data = await fs.readFile(FILE, "utf8").then(JSON.parse).catch(() => ({ users: {}, identities: {} }));
  const mem = memoryStore(data);
  const save = async () => { await fs.mkdir(path.dirname(FILE), { recursive: true }); await fs.writeFile(FILE, JSON.stringify(mem.data)); };
  return {
    ...mem,
    async createUser(u) { await mem.createUser(u); await save(); },
    async setRiot(id, r) { await mem.setRiot(id, r); await save(); },
    async attach(p, s, id) { await mem.attach(p, s, id); await save(); },
    async deleteUser(id) { await mem.deleteUser(id); await save(); },
  };
}

export async function accountStore(): Promise<AccountStore> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = (env as unknown as { DB?: D1 }).DB;
    if (db) return d1Store(db);
  } catch {
    // not running on Workers (plain `next dev` / tests)
  }
  return fileStore();
}
