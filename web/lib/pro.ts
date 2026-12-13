import type { Role } from "@/lib/recommend";

type Game = { match: string; at: number; patch: string; champion: string; role: Role | ""; win: boolean; k: number; d: number; a: number; items: number[]; keystone: number; vs: string | null };
/** One pro's solo queue, every account pooled, from pros_pages.py. No Riot ID in it. */
export type Pro = {
  slug: string; name: string; team: string | null; region: string; role: Role | null; updated: string; games: number; wins: number; lastGame: string; patches: string[];
  champions: { champion: string; games: number; wins: number; k: number; d: number; a: number }[];
  recent: Game[];
};
export type ProIndex = { updated: string; pros: { slug: string; name: string; team: string | null; region: string; role: Role | null; games: number; top: string[] }[] };

export async function loadPro(slug: string): Promise<Pro | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    return (await import(`@/data/pro/${slug}.json`)).default as Pro;
  } catch {
    return null;
  }
}

export async function loadProIndex(): Promise<ProIndex> {
  return (await import("@/data/pro/_index.json")).default as unknown as ProIndex;
}
