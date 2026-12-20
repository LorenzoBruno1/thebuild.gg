"use client";
import { useId, useState, useTransition } from "react";
import { deleteAccountAction, setHiddenAction } from "@/app/account/actions";
import { dict } from "@/lib/i18n";
import { HoldButton } from "./HoldButton";
import { useLang } from "./LangProvider";
import { SquishSwitch } from "./SquishSwitch";

const T = dict(
  {
    title: "Privacy",
    hide: "Hide my profile",
    hideText: "Only you will see your thebuild.gg profile, and it leaves the search suggestions. Your games still appear in other players' games: Riot makes them public.",
    del: "Delete my account",
    delText: "Deletes your account, your sign-in methods, your banner and your note, for good. Hold the button to confirm.",
    holding: "Keep holding…", busy: "Deleting…",
    err: { auth: "Your session has expired: sign in again.", storage: "Not available right now. Try again later." },
  },
  {
    fr: {
      title: "Confidentialité",
      hide: "Masquer mon profil",
      hideText: "Toi seul verras ton profil thebuild.gg, et il disparaît des suggestions de recherche. Tes parties restent visibles dans celles des autres joueurs : Riot les rend publiques.",
      del: "Supprimer mon compte",
      delText: "Efface pour de bon ton compte, tes moyens de connexion, ta bannière et ta note. Maintiens le bouton appuyé pour confirmer.",
      holding: "Maintiens…", busy: "Suppression…",
      err: { auth: "Ta session a expiré : reconnecte-toi.", storage: "Indisponible pour le moment. Réessaie plus tard." },
    },
  },
);

const PANEL = "rounded-lg glass ring-1 ring-white/[0.08]";

/**
 * The account's privacy settings: hide the profile (a switch, saved at once) and delete the account (hold to confirm).
 * canHide: only a Riot account proven through RSO has a profile to hide.
 */
export function AccountPrivacy({ hidden: initial, canHide }: { hidden: boolean; canHide: boolean }) {
  const t = T[useLang()];
  const id = useId();
  const [hidden, setHidden] = useState(initial);
  const [error, setError] = useState<keyof typeof t.err>();
  const [, start] = useTransition();

  const toggle = (next: boolean) => {
    setHidden(next);
    start(async () => {
      const r = await setHiddenAction(next);
      if (r.error) { setHidden(!next); setError(r.error); } else setError(undefined);
    });
  };
  const remove = () => start(async () => {
    const r = await deleteAccountAction(); // on success it signs out and leaves the page
    if (r?.error) setError(r.error);
  });

  return (
    <section className={`${PANEL} ap-panel`} aria-labelledby={`${id}t`}>
      <h2 id={`${id}t`} className="cap border-b border-white/[0.06] px-4 py-2.5 text-xs font-bold text-label">{t.title}</h2>
      {canHide && (
        <div className="ap-row">
          <div>
            <p className="ap-row-title">{t.hide}</p>
            <p id={`${id}h`} className="ap-row-text">{t.hideText}</p>
          </div>
          <SquishSwitch checked={hidden} onChange={toggle} label={t.hide} describedBy={`${id}h`} />
        </div>
      )}
      <div className="ap-row">
        <div>
          <p className="ap-row-title">{t.del}</p>
          <p id={`${id}d`} className="ap-row-text">{t.delText}</p>
        </div>
        <HoldButton label={t.del} holding={t.holding} busy={t.busy} onConfirm={remove} describedBy={`${id}d`} />
      </div>
      {error && <p role="alert" className="px-4 pb-3 text-sm text-enemy">{t.err[error]}</p>}
    </section>
  );
}
