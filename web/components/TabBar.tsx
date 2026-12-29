"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { dict } from "@/lib/i18n";
import { useLang } from "./LangProvider";

const T = dict(
  { home: "Home", tierList: "Tier list", champions: "Champions", counters: "Counters", items: "Items", label: "Main menu" },
  { fr: { home: "Accueil", tierList: "Tier list", champions: "Champions", counters: "Counters", items: "Objets", label: "Menu principal" } },
);

type Key = "home" | "tierList" | "champions" | "counters" | "items";
/** Line icons on a 24 grid, drawn with the text colour. */
const ICON: Record<Key, React.ReactNode> = {
  home: <path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-6h-5.6v6H5A1.5 1.5 0 0 1 3.5 19Z" />,
  // A ranking: three bars, longest first.
  tierList: <><path d="M4 6h16" /><path d="M4 12h11" /><path d="M4 18h6" /></>,
  champions: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-3.9 3.8-6.2 7.5-6.2s6.7 2.3 7.5 6.2" /></>,
  counters: <><path d="M14.5 17.5 3.5 6.5v-3h3l11 11" /><path d="m13 19 6-6" /><path d="m16.5 16.5 4 4" /><path d="M14.5 6.5 17.5 3.5h3v3l-3 3" /><path d="m5 14 5 5" /><path d="m7.5 16.5-4 4" /></>,
  items: <><path d="M5.5 8.5h13l-1.2 11a1.5 1.5 0 0 1-1.5 1.3H8.2a1.5 1.5 0 0 1-1.5-1.3Z" /><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" /></>,
};

/** Which tab a page belongs to: a champion's runes, ARAM and counters pages sit under their own sections. */
const TABS: { key: Key; href: string; also?: RegExp }[] = [
  { key: "home", href: "/" },
  { key: "tierList", href: "/tier-list" },
  { key: "champions", href: "/build", also: /^\/(runes|aram|pro|spells?|rune|dragon-soul)(\/|$)/ },
  { key: "counters", href: "/counters", also: /^\/matchup(\/|$)/ },
  { key: "items", href: "/item" },
];

/** Pages for the team only (mock-ups, labs): no menu. */
const BARE = /^\/(maquette|logo-lab|tier-lab|projecteur|jungle-demo)(\/|$)/;

/**
 * The app's menu on phones and tablets (under 1024px, where the header has no room for its links): five tabs fixed
 * at the bottom, within reach of the thumb, above the iPhone's home bar. Wider screens keep the links in the header.
 */
export function TabBar() {
  const t = T[useLang()];
  const path = usePathname();
  if (BARE.test(path)) return null;
  return (
    <nav className="tabbar" aria-label={t.label}>
      {TABS.map(({ key, href, also }) => {
        const on = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`) || !!also?.test(path);
        return (
          <Link key={key} href={href} aria-current={on ? "page" : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[key]}</svg>
            <span>{t[key]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
