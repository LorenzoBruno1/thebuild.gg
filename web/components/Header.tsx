"use client";
// Client: the game page's loading screen (a client component) renders this header too.
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { COMMON } from "@/lib/i18n";
import { AccountLink } from "./AccountLink";
import { useLang } from "./LangProvider";
import { LangSwitch } from "./LangSwitch";
import { SearchForm } from "./SearchForm";
import { TbMark } from "./LogoMarks";
import { NavPill } from "./NavPill";

/** The mark: the TB monogram (components/LogoMarks.tsx) — the T's crossbar over a shared stem, the B's bowls as two stat bars. */
export function Mark({ className = "size-7" }: { className?: string }) {
  return <TbMark id="tb-mark" className={`drop-shadow-[0_0_10px_rgb(93_179_95/0.45)] ${className}`} />;
}

/** Mark and wordmark. `tagline`: the slogan under the name (wide screens only, so the header stays one row on phones). */
export function Logo({ className = "", tagline = false }: { className?: string; tagline?: boolean }) {
  const { slogan } = COMMON[useLang()];
  return (
    <Link href="/" className={`flex min-h-10 shrink-0 items-center gap-2.5 text-ink ${className}`} aria-label={`thebuild.gg: ${slogan}`}>
      <Mark />
      <span className="leading-none">
        <span className={`hdr-word font-display text-xl font-bold tracking-tight ${tagline ? "hidden sm:block" : "block"}`}>the<span className="grad-text">build</span><span className="text-mute">.gg</span></span>
        {tagline && <span className="mt-1 hidden text-[10px] font-medium tracking-wide text-mute lg:block">{slogan}</span>}
      </span>
    </Link>
  );
}

/** Back, for the installed app (full screen, no browser bar): shown only there (globals.css, .hdr-back). A page opened straight from a link has no history: it goes home. */
function Back() {
  const router = useRouter();
  const lang = useLang();
  return (
    <button type="button" className="hdr-back" aria-label={lang === "fr" ? "Retour" : "Back"}
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m14.5 5.5-6.5 6.5 6.5 6.5" /></svg>
    </button>
  );
}

/** One fixed-height row: brand left, the Riot ID search in the middle, navigation and language right. Labels never wrap. */
export function Header({ riotId, region }: { riotId?: string; region?: string }) {
  const t = COMMON[useLang()].nav;
  const home = usePathname() === "/";
  // At the very top the header melts into the page: no background, no line. Once the page scrolls it gets a solid
  // background of the page's own colour, so nothing shows through its labels, still with no line or shadow.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 2);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`site-head sticky top-0 z-50 ${scrolled ? "is-scrolled" : ""}`}>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-3 sm:gap-5 sm:px-6">
        {!home && <Back />}
        <Logo />
        <div className="min-w-0 flex-1 lg:mx-auto lg:max-w-[30rem]">
          <SearchForm variant="compact" defaultValue={riotId} defaultRegion={region} fold />
        </div>
        <nav className="hidden items-center gap-1 font-cond text-sm font-bold uppercase tracking-[0.08em] lg:flex">
          <NavPill href="/tier-list">{t.tierList}</NavPill>
          <NavPill href="/build">{t.champions}</NavPill>
          <NavPill href="/counters">Counters</NavPill>
          <NavPill href="/item">{t.items}</NavPill>
        </nav>
        <AccountLink />
        {/* Signed in, the language sits in the account menu: this switch hides (globals.css, .hdr-lang). */}
        <LangSwitch className="hdr-lang" />
      </div>
    </header>
  );
}
