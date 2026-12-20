"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { COMMON, LANGS, LANG_COOKIE, type Lang } from "@/lib/i18n";
import { useLang } from "./LangProvider";

/**
 * Globe and language code; opens the list of languages. The choice goes in a cookie for a year,
 * then the server renders the page again in that language: every page follows it.
 */
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const t = COMMON[lang];

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  function pick(id: Lang) {
    setOpen(false);
    if (id === lang) return;
    document.cookie = `${LANG_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = id;
    start(() => router.refresh());
  }

  return (
    <div ref={box} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t.language}: ${LANGS.find((l) => l.id === lang)!.label}`}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 font-cond text-sm font-bold uppercase tracking-[0.08em] text-ink ring-1 ring-white/15 transition-colors hover:ring-accent ${pending ? "opacity-60" : ""}`}
      >
        <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4 text-mute">
          <circle cx="10" cy="10" r="7.5" /><path d="M2.5 10h15M10 2.5c2.2 2.3 2.2 12.7 0 15M10 2.5c-2.2 2.3-2.2 12.7 0 15" />
        </svg>
        {lang}
        <svg aria-hidden viewBox="0 0 10 6" className={`ml-0.5 h-1.5 w-2.5 text-mute transition-transform ${open ? "rotate-180" : ""}`}><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      <ul id={menuId} hidden={!open} style={{ "--n": LANGS.length } as React.CSSProperties} className="menu-out absolute right-0 top-full z-[70] mt-1.5 min-w-40 overflow-hidden rounded-lg bg-night py-1 ring-1 ring-line">
        {LANGS.map((l, i) => (
          <li key={l.id} className="menu-row" style={{ "--i": i } as React.CSSProperties}>
            <button
              type="button"
              lang={l.id}
              aria-current={l.id === lang}
              onClick={() => pick(l.id)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-white/[0.06] ${l.id === lang ? "text-accent" : "text-ink"}`}
            >
              <span className="w-6 font-cond font-bold uppercase tracking-[0.08em] text-mute">{l.short}</span>
              {l.label}
              {l.id === lang && <svg aria-hidden viewBox="0 0 16 16" className="ml-auto size-3.5"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" /></svg>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
