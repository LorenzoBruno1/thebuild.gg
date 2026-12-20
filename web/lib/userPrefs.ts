import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// A player's profile preferences, keyed by puuid: the banner art, a short note, and whether the profile is hidden.
// Stored in Cloudflare D1 when the Worker has a `DB` binding (table in migrations/0001_prefs.sql, 0003_hidden.sql),
// else in .data/prefs-<puuid>.json, which only lasts on a local dev server (a Worker's disk is not kept).

/** hidden: the player hid their profile from everyone but themselves (/account). */
export type Prefs = { bannerChampion?: string; bannerSkin?: number; note?: string; hidden?: boolean; updatedAt: number };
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
  remove(puuid: string): Promise<void>;
  /** Which of these players hid their profile. */
  hiddenAmong(puuids: string[]): Promise<Set<string>>;
}

// The few D1 calls we use (the full types come from @cloudflare/workers-types, not installed here).
type D1 = {
  prepare(sql: string): { bind(...v: unknown[]): { first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> } };
};
type Row = { banner_champion: string | null; banner_skin: number | null; note: string | null; hidden: number | null; updated_at: number };

const d1Store = (db: D1): Store => ({
  async get(puuid) {
    const r = await db.prepare("SELECT banner_champion, banner_skin, note, hidden, updated_at FROM prefs WHERE puuid = ?").bind(puuid).first<Row>();
    return r && {
      ...(r.banner_champion ? { bannerChampion: r.banner_champion } : {}),
      ...(r.banner_skin != null ? { bannerSkin: r.banner_skin } : {}),
      ...(r.note ? { note: r.note } : {}),
      ...(r.hidden ? { hidden: true } : {}),
      updatedAt: r.updated_at,
    };
  },
  async put(puuid, p) {
    await db.prepare(
      `INSERT INTO prefs (puuid, banner_champion, banner_skin, note, hidden, updated_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(puuid) DO UPDATE SET banner_champion = excluded.banner_champion, banner_skin = excluded.banner_skin,
       note = excluded.note, hidden = excluded.hidden, updated_at = excluded.updated_at`,
    ).bind(puuid, p.bannerChampion ?? null, p.bannerSkin ?? null, p.note ?? null, p.hidden ? 1 : 0, p.updatedAt).run();
  },
  async remove(puuid) {
    await db.prepare("DELETE FROM prefs WHERE puuid = ?").bind(puuid).run();
  },
  async hiddenAmong(puuids) {
    if (!puuids.length) return new Set();
    const { results } = await db.prepare(`SELECT puuid FROM prefs WHERE hidden = 1 AND puuid IN (${puuids.map(() => "?").join(", ")})`).bind(...puuids).all<{ puuid: string }>();
    return new Set(results.map((r) => r.puuid));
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
  async remove(puuid) {
    if (process.env.NODE_ENV === "production") throw new Error("no-storage");
    await fs.rm(fileOf(puuid), { force: true });
  },
  async hiddenAmong(puuids) {
    const all = await Promise.all(puuids.map(async (id) => ((await this.get(id))?.hidden ? id : null)));
    return new Set(all.filter((x): x is string => !!x));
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

/** Saves the banner and the note. Whether the profile is hidden is kept as it was (it has its own switch). */
export async function savePrefs(puuid: string, p: Omit<Prefs, "updatedAt" | "hidden">): Promise<Prefs> {
  const st = await store();
  const full: Prefs = { ...p, ...((await st.get(puuid))?.hidden && { hidden: true }), updatedAt: Date.now() };
  await st.put(puuid, full);
  return full;
}

/** Hides the profile from everyone but its player, or shows it again. The banner and the note are kept. */
export async function setHidden(puuid: string, hidden: boolean): Promise<void> {
  const st = await store();
  const prev = await st.get(puuid);
  await st.put(puuid, { bannerChampion: prev?.bannerChampion, bannerSkin: prev?.bannerSkin, note: prev?.note, ...(hidden && { hidden: true }), updatedAt: Date.now() });
}

/** Deletes everything kept for this player (account deletion). */
export async function deletePrefs(puuid: string): Promise<void> {
  await (await store()).remove(puuid);
}

/** The players among these who hid their profile. A storage failure hides no one: search keeps working. */
export async function hiddenAmong(puuids: string[]): Promise<Set<string>> {
  try { return await (await store()).hiddenAmong(puuids); } catch { return new Set(); }
}
