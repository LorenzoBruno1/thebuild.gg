import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// A player's profile preferences, keyed by puuid: the banner art and a short note.
// Stored in Cloudflare D1 when the Worker has a `DB` binding (table in migrations/0001_prefs.sql),
// else in .data/prefs-<puuid>.json, which only lasts on a local dev server (a Worker's disk is not kept).

export type Prefs = { bannerChampion?: string; bannerSkin?: number; note?: string; updatedAt: number };
export const NOTE_MAX = 140;

/** Plain text only: no control or direction-override characters, spaces collapsed, trimmed, at most 140 characters. */
export function cleanNote(raw: unknown): string {
  const s = String(raw ?? "")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(s).slice(0, NOTE_MAX).join("").trim();
}

interface Store {
  get(puuid: string): Promise<Prefs | null>;
  put(puuid: string, prefs: Prefs): Promise<void>;
}

// The few D1 calls we use (the full types come from @cloudflare/workers-types, not installed here).
type D1 = {
  prepare(sql: string): { bind(...v: unknown[]): { first<T>(): Promise<T | null>; run(): Promise<unknown> } };
};
type Row = { banner_champion: string | null; banner_skin: number | null; note: string | null; updated_at: number };

const d1Store = (db: D1): Store => ({
  async get(puuid) {
    const r = await db.prepare("SELECT banner_champion, banner_skin, note, updated_at FROM prefs WHERE puuid = ?").bind(puuid).first<Row>();
    return r && {
      ...(r.banner_champion ? { bannerChampion: r.banner_champion } : {}),
      ...(r.banner_skin != null ? { bannerSkin: r.banner_skin } : {}),
      ...(r.note ? { note: r.note } : {}),
      updatedAt: r.updated_at,
    };
  },
  async put(puuid, p) {
    await db.prepare(
      `INSERT INTO prefs (puuid, banner_champion, banner_skin, note, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(puuid) DO UPDATE SET banner_champion = excluded.banner_champion, banner_skin = excluded.banner_skin,
       note = excluded.note, updated_at = excluded.updated_at`,
    ).bind(puuid, p.bannerChampion ?? null, p.bannerSkin ?? null, p.note ?? null, p.updatedAt).run();
  },
});

const fileOf = (puuid: string) => path.join(process.cwd(), ".data", `prefs-${puuid.replace(/[^\w-]/g, "")}.json`);
const fileStore: Store = {
  async get(puuid) {
    try { return JSON.parse(await fs.readFile(fileOf(puuid), "utf8")) as Prefs; } catch { return null; }
  },
  async put(puuid, p) {
    if (process.env.NODE_ENV === "production") throw new Error("no-storage"); // a Worker's disk forgets: refuse rather than pretend
    await fs.mkdir(path.dirname(fileOf(puuid)), { recursive: true });
    await fs.writeFile(fileOf(puuid), JSON.stringify(p));
  },
};

async function store(): Promise<Store> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = (env as unknown as { DB?: D1 }).DB;
    if (db) return d1Store(db);
  } catch {
    // not running on Workers (plain `next dev` / tests)
  }
  return fileStore;
}

/** Saved prefs, or null. A storage failure reads as "nothing saved" so a profile never breaks over a banner. */
export async function getPrefs(puuid: string): Promise<Prefs | null> {
  try { return await (await store()).get(puuid); } catch { return null; }
}

export async function savePrefs(puuid: string, p: Omit<Prefs, "updatedAt">): Promise<Prefs> {
  const full: Prefs = { ...p, updatedAt: Date.now() };
  await (await store()).put(puuid, full);
  return full;
}
