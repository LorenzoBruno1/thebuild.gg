import "server-only";
import { cache } from "react";
import { readIds, readSolo, writeIds, writeSolo, type SoloGame } from "@/lib/lp";
import { getMatchIds, getMatchRaw } from "@/lib/riot";

// The player's year of ranked solo games, shared by the profile and the year recap: read from Riot once, kept on disk,
// the missing ones fetched in the background. Moved out of the profile page unchanged.

/** Each server's usual time zone: the hours a player keeps are read there, whoever looks at the page. */
export const REGION_TZ: Record<string, string> = {
  euw: "Europe/Paris", eune: "Europe/Warsaw", na: "America/Chicago", kr: "Asia/Seoul", br: "America/Sao_Paulo", lan: "America/Mexico_City",
  las: "America/Santiago", oce: "Australia/Sydney", tr: "Europe/Istanbul", ru: "Europe/Moscow", jp: "Asia/Tokyo", me: "Asia/Dubai",
  sea: "Asia/Singapore", tw: "Asia/Taipei", vn: "Asia/Ho_Chi_Minh",
};

// One background job per player fetches the solo games we do not have yet, slowly enough for a development key
// (100 calls per two minutes, shared with the page itself). shortcut: an in-process timer; in production, a queue.
const filling = ((globalThis as { __tbFill?: Map<string, number> }).__tbFill ??= new Map<string, number>());
// Every player's job shares one pace: one background call every 3 s in all, however many profiles were opened, so the
// pages always keep most of the key's quota (several jobs side by side used to starve them).
const pace = ((globalThis as { __tbPace?: { next: number } }).__tbPace ??= { next: 0 });
export const turn = async () => {
  const at = Math.max(Date.now(), pace.next);
  pace.next = at + 3_000;
  if (at > Date.now()) await new Promise((x) => setTimeout(x, at - Date.now()));
};
function backfill(cluster: string, puuid: string, missing: string[]) {
  if (!missing.length || filling.has(puuid)) return;
  filling.set(puuid, missing.length);
  void (async () => {
    const known = readSolo(puuid);
    let fresh = 0;
    for (const id of missing) {
      // A busy answer is retried after the pause Riot asks for, so no hole is left in the run of games.
      for (let attempt = 0; attempt < 5; attempt++) {
        await turn();
        const r = await getMatchRaw(cluster, id, puuid);
        if (r.status === 401 || r.status === 403) { filling.delete(puuid); return; }
        if (r.status === 200 || r.status === 404) {
          // A game Riot no longer has (or without this player) is noted as gone, so it does not block the ones before it.
          known[id] = r.game ?? { id, end: 0, win: false, remake: true, championId: 0, gone: true };
          fresh++;
          break;
        }
        // Riot is busy: every job waits the pause it asks for, not only this one.
        pace.next = Math.max(pace.next, Date.now() + (Math.min(120, r.retryAfter) + 1) * 1000);
      }
      filling.set(puuid, (filling.get(puuid) ?? 1) - 1);
      if (fresh % 10 === 0) writeSolo(puuid, { ...readSolo(puuid), ...known });
    }
    writeSolo(puuid, { ...readSolo(puuid), ...known });
    filling.delete(puuid);
  })();
}

/**
 * The player's solo games of the last twelve months for the LP chart. The list of games comes from Riot in pages of
 * 100; each game is fetched once, kept on disk, and missing ones arrive in the background (see backfill).
 * Returns the unbroken run of known games from the most recent one, and how many are still to come.
 */
export const loadSolo = cache(async (cluster: string, puuid: string) => {
  const since = Math.floor((Date.now() - 365 * 86_400_000) / 1000);
  // The full list is read from Riot at most every six hours; in between, one call adds the newest games.
  // If Riot is busy, the list we already have is used, so the chart never disappears.
  const stored = readIds(puuid);
  let ids = stored.ids;
  try {
    if (!ids.length || Date.now() - stored.at > 6 * 3_600_000) {
      const all: string[] = [];
      for (let start = 0; start < 1000; start += 100) {
        const page = await getMatchIds(cluster, puuid, 420, 100, start, since);
        all.push(...page);
        if (page.length < 100) break;
      }
      ids = all;
      writeIds(puuid, { at: Date.now(), ids });
    } else {
      const have = new Set(ids);
      const fresh = (await getMatchIds(cluster, puuid, 420, 20)).filter((id) => !have.has(id));
      if (fresh.length) { ids = [...fresh, ...ids]; writeIds(puuid, { at: stored.at, ids }); }
    }
  } catch (e) {
    if (!ids.length) throw e;
  }
  const known = readSolo(puuid);
  // First visit (or new games since): the newest ones are fetched now, so the curve shows at once; the rest come in the background.
  const head = ids.slice(0, 10).filter((id) => !known[id]);
  if (head.length) {
    const got = await Promise.all(head.map((id) => getMatchRaw(cluster, id, puuid).catch(() => null)));
    let added = 0;
    got.forEach((r, i) => {
      if (r?.status === 200 || r?.status === 404) { known[head[i]] = r.game ?? { id: head[i], end: 0, win: false, remake: true, championId: 0, gone: true }; added++; }
    });
    if (added) writeSolo(puuid, { ...readSolo(puuid), ...known });
  }
  // Games stored before the statistics existed lack their role, score and length: they are fetched again, newest first.
  // The newest missing games come first: until they are in, the curve cannot be placed on the rank of today.
  const lead = ids.findIndex((id) => known[id]);
  const skipped = lead < 0 ? ids.length : lead;
  backfill(cluster, puuid, [...ids.slice(0, skipped), ...ids.filter((id) => known[id] && !known[id].gone && known[id].dur == null), ...ids.slice(skipped).filter((id) => !known[id])]);
  const games: SoloGame[] = [];
  // The newest games not fetched yet are skipped here (the curve waits for them, see `skipped`); the run stops at the first hole after them.
  let started = false, run = 0;
  for (const id of ids) {
    if (!known[id]) { if (started) break; continue; }
    started = true;
    run++;
    if (!known[id].gone) games.push(known[id]);
  }
  // `run`: the games of the run, those Riot no longer has included (so a gone game does not keep the history "incomplete").
  // `read`: every game of the list we already have, for the progress shown while the rest arrives.
  // `skipped`: the newest games not read yet. While there are any, the curve, the peak and the LP totals wait for them.
  return { games, complete: run === ids.length, total: ids.length, read: ids.filter((id) => known[id]).length, skipped };
});
