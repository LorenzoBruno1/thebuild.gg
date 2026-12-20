"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { championById } from "@/lib/dd";
import { SESSION_COOKIE, getSession } from "@/lib/session";
import { isSkin } from "@/lib/skins";
import { accountStore } from "@/lib/users";
import { cleanNote, deletePrefs, savePrefs, setHidden } from "@/lib/userPrefs";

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

/** Hides the signed-in player's profile from everyone but them, or shows it again. Answers with the state saved. */
export async function setHiddenAction(hidden: boolean): Promise<{ hidden?: boolean; error?: "auth" | "storage" }> {
  const s = await getSession();
  if (!s?.puuid) return { error: "auth" }; // only a Riot account proven through RSO has a profile to hide
  try {
    await setHidden(s.puuid, hidden === true);
  } catch {
    return { error: "storage" };
  }
  return { hidden: hidden === true };
}

/**
 * Deletes the signed-in account for good: the account, every sign-in method attached to it (Riot, Google, Apple) and
 * what the player set on their profile (banner, note, hidden). Then signs out. The account comes from the signed
 * session cookie only: nobody can delete someone else's.
 */
export async function deleteAccountAction(): Promise<{ error: "auth" | "storage" }> {
  const s = await getSession();
  if (!s) return { error: "auth" };
  try {
    const store = await accountStore();
    const puuid = (await store.user(s.uid))?.riot?.puuid ?? s.puuid;
    if (puuid) await deletePrefs(puuid);
    await store.deleteUser(s.uid);
  } catch {
    return { error: "storage" };
  }
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/account?deleted=1");
}
