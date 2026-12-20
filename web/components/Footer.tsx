import Link from "next/link";
import { GAMES } from "@/lib/brand";
import { COMMON, fmt, type Lang } from "@/lib/i18n";
import { Mark } from "./Header";
import { IdeaBox } from "./IdeaBox";
import { LangSwitch } from "./LangSwitch";
import { SOCIAL } from "./social";

const T = {
  fr: { explore: "Explorer", patch: "Notes de patch", you: "Ton compte", account: "Paramètres du compte", signIn: "Connexion", legal: "Légal", privacy: "Politique de confidentialité", terms: "Conditions d'utilisation", community: "Communauté", soon: "Bientôt", rights: "Tous droits réservés." },
  en: { explore: "Explore", patch: "Patch notes", you: "Your account", account: "Account settings", signIn: "Sign in", legal: "Legal", privacy: "Privacy policy", terms: "Terms of service", community: "Community", soon: "Soon", rights: "All rights reserved." },
} as const;

/** The site map at the bottom of every page, under the idea box: the brand on the left, then a column per kind of link, then the Riot notice. Only pages that exist are linked. */
export function Footer({ lang }: { lang: Lang }) {
  const c = COMMON[lang], t = T[lang];
  const cols: { title: string; links: [string, string][] }[] = [
    { title: t.explore, links: [["/tier-list", c.nav.tierList], ["/build", c.nav.champions], ["/counters", "Counters"], ["/pro", "Pro builds"], ["/item", c.nav.items], ["/runes", "Runes"], ["/spells", lang === "fr" ? "Sorts" : "Spells"], ["/patch", t.patch], ["/esport", "E-sport"], ["/faq", "FAQ"], ["/about", lang === "fr" ? "À propos" : "About"]] },
    { title: t.you, links: [["/account", t.account]] },
    { title: t.legal, links: [["/privacy", t.privacy], ["/terms", t.terms]] },
  ];
  return (
    <footer className="ft">
      <IdeaBox lang={lang} />
      <div className="ft-top">
        <div className="ft-brand">
          <Link href="/" className="ft-logo"><Mark className="size-7" /><span>thebuild.gg</span></Link>
          <p>{c.slogan}.</p>
          <p className="ft-proof">{c.proof(fmt(lang).n(GAMES))}</p>
        </div>
        {cols.map((col) => (
          <nav key={col.title} className={`ft-col ${col.links.length > 6 ? "is-two" : ""}`} aria-label={col.title}>
            <p className="ft-title">{col.title}</p>
            <ul>{col.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
        ))}
        <div className="ft-col">
          <p className="ft-title">{t.community}</p>
          <p className="ft-social">
            {SOCIAL.map(([n, d]) => (
              <span key={n} title={`${n} · ${t.soon}`} aria-label={`${n} · ${t.soon}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden><path d={d} /></svg>
              </span>
            ))}
          </p>
          {/* Google's "preferred source" setting: readers who pick the site see it more in Top Stories. */}
          {lang === "en" && <p className="text-sm"><a href="https://www.google.com/preferences/source?q=thebuild.gg" target="_blank" rel="noopener">Add thebuild.gg as a preferred source on Google</a></p>}
          <LangSwitch className="ft-lang [&_ul]:bottom-full [&_ul]:top-auto [&_ul]:mb-1.5 [&_ul]:left-0 [&_ul]:right-auto" />
        </div>
      </div>
      <div className="ft-bottom">
        <p>© {new Date().getFullYear()} thebuild.gg. {t.rights}</p>
        <p>{c.riot}</p>
      </div>
    </footer>
  );
}
