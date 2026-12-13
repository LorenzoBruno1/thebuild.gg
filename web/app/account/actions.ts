"use server";
import { championById } from "@/lib/dd";
import { getSession } from "@/lib/session";
import { isSkin } from "@/lib/skins";
import { cleanNote, savePrefs } from "@/lib/userPrefs";

export type SaveState = { ok?: boolean; error?: "auth" | "invalid" | "storage"; at?: number };

/**
 * Saves the banner and the note of the signed-in player. The puuid comes from the signed session cookie only,
 * never from the form: a player can only change their own profile.
 */
export async function savePrefsAction(_prev: SaveState, form: FormData): Promise<SaveState> {
  const s = await getSession();
  if (!s?.puuid) return { error: "auth" }; // the profile belongs to a Riot account: Riot Sign-On must have run
  const champ = String(form.get("champion") ?? "");
  const skin = Number(form.get("skin") ?? 0);
  let bannerChampion: string | undefined, bannerSkin: number | undefined;
  if (champ) {
    const c = championById(champ);
    if (!c || !Number.isInteger(skin) || !isSkin(c.id, skin)) return { error: "invalid" };
    bannerChampion = c.id;
    bannerSkin = skin;
  }
  const note = cleanNote(form.get("note"));
  try {
    await savePrefs(s.puuid, { bannerChampion, bannerSkin, note: note || undefined });
  } catch {
    return { error: "storage" };
  }
  return { ok: true, at: Date.now() };
}
