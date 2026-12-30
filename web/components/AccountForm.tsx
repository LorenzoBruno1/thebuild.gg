"use client";
import { useActionState, useMemo, useState } from "react";
import { savePrefsAction, type SaveState } from "@/app/account/actions";
import { dict } from "@/lib/i18n";
import { BANNER_IMG, bannerSrc } from "@/lib/skins";
import { BANNER_FADE_EASED } from "@/components/fades";
import { ChampionPicker } from "./ChampionPicker";
import { useLang } from "./LangProvider";
import { SkinName, SkinPicker, SkinProvider, type Skin } from "./SkinStage";

const NOTE_MAX = 140;

const T = dict(
  {
    preview: "Preview", banner: "Profile banner", champion: "Banner champion",
    auto: "Automatic: your most played champion", autoOn: "Automatic (most played champion)",
    base: "Default", skins: "Skins", skin: "Skin",
    note: "Profile note", notePh: "A short line shown under your name (plain text).",
    save: "Save", saving: "Saving…", saved: "Saved. It shows on your profile now.",
    err: { auth: "Your session has expired: sign in again.", invalid: "That champion or skin doesn't exist.", storage: "Saving is not available right now. Try again later." },
  },
  {
    fr: {
      preview: "Aperçu", banner: "Bannière du profil", champion: "Champion de la bannière",
      auto: "Automatique : ton champion le plus joué", autoOn: "Automatique (champion le plus joué)",
      base: "Par défaut", skins: "Skins", skin: "Skin",
      note: "Note du profil", notePh: "Une courte phrase affichée sous ton nom (texte brut).",
      save: "Enregistrer", saving: "Enregistrement…", saved: "Enregistré. C'est visible sur ton profil.",
      err: { auth: "Ta session a expiré : reconnecte-toi.", invalid: "Ce champion ou ce skin n'existe pas.", storage: "L'enregistrement est indisponible pour le moment. Réessaie plus tard." },
    },
  },
);

const PANEL = "rounded-lg glass ring-1 ring-white/[0.08]";
/** The same cleaning as the server (lib/userPrefs cleanNote), so the preview and the counter show what will be saved. */
const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
const count = (s: string) => Array.from(clean(s)).length;

/** The /account banner and note form, with a live preview drawn like the profile banner. */
export function AccountForm({ champions, skins, initial, gameName, tagLine, icon }: {
  champions: { id: string; name: string }[];
  skins: Record<string, Skin[]>;
  initial: { champion?: string; skin?: number; note?: string };
  gameName: string; tagLine: string; icon?: string;
}) {
  const t = T[useLang()];
  const [champ, setChamp] = useState(initial.champion ?? "");
  const [skin, setSkin] = useState(initial.skin ?? 0);
  const [note, setNote] = useState(initial.note ?? "");
  const [state, action, pending] = useActionState<SaveState, FormData>(savePrefsAction, {});
  const name = useMemo(() => champions.find((c) => c.id === champ)?.name ?? "", [champ, champions]);
  const n = count(note);
  const fade = BANNER_FADE_EASED;
  const pick = (id: string) => { setChamp(id); setSkin(0); };

  const preview = (
    <div className="relative min-h-[11rem] overflow-hidden">
      {champ && (
        <div aria-hidden style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "min(62%, 760px)", overflow: "hidden", maskImage: fade, WebkitMaskImage: fade }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={`${champ}-${skin}`} src={bannerSrc(champ, skin)} alt="" className="splash-in" style={BANNER_IMG} />
        </div>
      )}
      <div className="relative flex items-center gap-5 p-5">
        {icon
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={icon} alt="" width={80} height={80} className="size-20 shrink-0 rounded-lg ring-1 ring-white/15" />
          : <span aria-hidden className="size-20 shrink-0 rounded-lg bg-white/[0.06] ring-1 ring-white/15" />}
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2 text-[26px] font-extrabold leading-tight tracking-tight">
            <span className="truncate">{gameName}</span><span className="text-base font-semibold text-mute">#{tagLine}</span>
          </p>
          {clean(note) && <p className="mt-1 max-w-[34rem] break-words text-sm italic text-mute">“{clean(note)}”</p>}
          <p className="mt-2 text-xs text-mute">{champ ? name : t.auto}</p>
          {champ && <SkinName label={t.skin} />}
        </div>
      </div>
    </div>
  );

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="champion" value={champ} />
      <input type="hidden" name="skin" value={skin} />

      <section className={`${PANEL} overflow-hidden`} aria-label={t.preview}>
        <h2 className="cap border-b border-white/[0.06] px-4 py-2.5 text-xs font-bold text-label">{t.preview} · {t.banner}</h2>
        {champ ? (
          <SkinProvider id={champ} base={t.base} skins={skins[champ] ?? []} value={skin} onPick={setSkin}>
            <div className="grid lg:grid-cols-[auto_minmax(0,1fr)]">
              {preview}
              <SkinPicker label={t.skins} />
            </div>
          </SkinProvider>
        ) : preview}
      </section>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <section className={`${PANEL} space-y-3 p-4`}>
          <ChampionPicker champions={champions} label={t.champion} highlight={champ ? [champ] : []} onPick={pick} />
          <button type="button" onClick={() => pick("")} aria-pressed={!champ}
            className={`inline-flex h-8 items-center rounded px-3 text-xs font-bold ring-1 ${!champ ? "bg-white/[0.12] text-ink ring-white/15" : "text-mute ring-white/10 hover:text-ink"}`}>
            {t.autoOn}
          </button>
        </section>

        <section className={`${PANEL} flex flex-col gap-3 p-4`}>
          <label className="block">
            <span className="cap mb-1.5 block text-xs font-bold text-label">{t.note}</span>
            <textarea name="note" value={note} onChange={(e) => setNote(e.target.value.replace(/[\r\n]+/g, " "))} maxLength={NOTE_MAX + 20} rows={3}
              placeholder={t.notePh} aria-describedby="note-count"
              className="w-full resize-none rounded-lg bg-white/5 px-3 py-2 text-sm text-ink ring-1 ring-white/10 placeholder:text-mute/80 focus:outline-none focus:ring-label" />
            <span id="note-count" className={`mt-1 block text-right text-xs tabular-nums ${n > NOTE_MAX ? "text-enemy" : "text-mute"}`}>{n}/{NOTE_MAX}</span>
          </label>
          <div className="mt-auto space-y-2">
            <button type="submit" disabled={pending || n > NOTE_MAX} className="btn-grad inline-flex h-10 w-full items-center justify-center rounded-full px-6 text-sm font-bold disabled:opacity-50">
              {pending ? t.saving : t.save}
            </button>
            <p role="status" className="min-h-5 text-center text-xs">
              {state.ok && !pending && <span className="text-ally">{t.saved}</span>}
              {state.error && !pending && <span className="text-enemy">{t.err[state.error]}</span>}
            </p>
          </div>
        </section>
      </div>
    </form>
  );
}
