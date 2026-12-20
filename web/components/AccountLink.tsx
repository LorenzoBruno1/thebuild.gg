"use client";
import { SOCIAL } from "./social";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { dict, LANGS, LANG_COOKIE } from "@/lib/i18n";
import { useLang } from "./LangProvider";

const T = dict(
  { signIn: "Sign in", account: "My account", profile: "See my profile", lang: "Language", settings: "Account settings", signOut: "Sign out", privacy: "Privacy policy", soon: "Coming soon" },
  { fr: { signIn: "Connexion", account: "Mon compte", profile: "Voir le profil", lang: "Langue", settings: "Paramètres du compte", signOut: "Se déconnecter", privacy: "Politique de confidentialité", soon: "Bientôt" } },
);

/** Small flags for the language choice. */
const FLAG: Record<string, React.ReactNode> = {
  fr: <svg viewBox="0 0 3 2" width="22" height="15" aria-hidden><path fill="#002654" d="M0 0h1v2H0z" /><path fill="#fff" d="M1 0h1v2H1z" /><path fill="#ce1126" d="M2 0h1v2H2z" /></svg>,
  en: <svg viewBox="0 0 60 30" width="22" height="15" aria-hidden><path fill="#012169" d="M0 0h60v30H0z" /><path stroke="#fff" strokeWidth="6" d="m0 0 60 30m0-30L0 30" /><path stroke="#c8102e" strokeWidth="3" d="m0 0 60 30m0-30L0 30" /><path stroke="#fff" strokeWidth="10" d="M30 0v30M0 15h60" /><path stroke="#c8102e" strokeWidth="6" d="M30 0v30M0 15h60" /></svg>,
};

/** Our networks (not open yet), as simple glyphs: name, then an SVG path on a 24 × 24 grid. */


type Me = { signedIn: boolean; riotId?: string; profile?: string };

/**
 * The header's account entry. Signed out: a "Sign in" link. Signed in: the Riot name with a chevron, opening a menu
 * (name and a link to the profile, language, account settings, sign out). The session cookie is httpOnly, so it asks
 * /api/auth/me.
 */
export function AccountLink() {
  const lang = useLang();
  const t = T[lang];
  const path = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let on = true;
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((j) => on && setMe(j)).catch(() => {});
    setOpen(false);
    return () => { on = false; };
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  // Signed in without a Riot account (Google or Apple only): a plain "Account" entry, no tag.
  const [name, tag] = me?.signedIn ? (me.riotId ? me.riotId.split("#") : [t.account, ""]) : [];
  if (!name) {
    return (
      <Link href="/account" title={t.signIn} aria-label={t.signIn}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-mute ring-1 ring-white/10 transition-colors hover:text-ink hover:ring-white/20">
        <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="currentColor"><path d="M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0H3Z" /></svg>
        <span className="hidden sm:inline">{t.signIn}</span>
      </Link>
    );
  }

  const other = LANGS.find((l) => l.id !== lang)!;
  const switchLang = () => {
    document.cookie = `${LANG_COOKIE}=${other.id}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = other.id;
    setOpen(false);
    start(() => router.refresh());
  };
  const face = <span aria-hidden className="acc-face">{name.slice(0, 1).toUpperCase()}</span>;

  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label={me?.riotId ? `${t.account}: ${me.riotId}` : t.account} className="acc-btn">
        {face}
        <span className="hidden max-w-[8rem] truncate sm:inline">{name}</span>
        <svg aria-hidden viewBox="0 0 12 12" className={`size-3 text-mute transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m3 4.5 3 3 3-3" /></svg>
      </button>
      {open && (
        <div role="menu" className="acc-menu menu-out">
          <Link href={me?.profile ?? "/account"} role="menuitem" className="acc-head menu-row">
            {face}
            <span className="min-w-0">
              <b className="block truncate">{name} {tag && <span className="font-semibold text-mute">#{tag}</span>}</b>
              <small>{t.profile}</small>
            </span>
          </Link>
          <div className="acc-group">
            <div className="acc-item is-lang menu-row" style={{ "--i": 1 } as React.CSSProperties}>
              <span>{t.lang}</span>
              <span className="acc-flags">
                {LANGS.map((l) => (
                  <button key={l.id} type="button" role="menuitemradio" aria-checked={l.id === lang} title={l.label} onClick={() => l.id !== lang && switchLang()} className={l.id === lang ? "is-on" : ""}>
                    {FLAG[l.id]}
                  </button>
                ))}
              </span>
            </div>
            <Link href="/account" role="menuitem" className="acc-item menu-row" style={{ "--i": 2 } as React.CSSProperties}>{t.settings}</Link>
            <form action="/api/auth/logout" method="post" className="menu-row" style={{ "--i": 3 } as React.CSSProperties}><button type="submit" role="menuitem" className="acc-item is-out">{t.signOut}</button></form>
          </div>
          <div className="acc-foot menu-row" style={{ "--i": 4 } as React.CSSProperties}>
            {/* Our networks are not open yet: the icons are there, greyed, with a "coming soon" hint. */}
            <span className="acc-social">
              {SOCIAL.map(([n, d]) => <span key={n} title={`${n} · ${t.soon}`} aria-label={`${n} · ${t.soon}`}><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden><path d={d} /></svg></span>)}
            </span>
            <Link href="/privacy" className="acc-privacy">{t.privacy}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
