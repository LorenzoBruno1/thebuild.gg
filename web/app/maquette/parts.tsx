import Link from "next/link";
import { Logo, Mark } from "@/components/Header";

const NAV = [["/tier-list", "Tier list"], ["/build", "Champions"], ["/item", "Objets"], ["/patch", "Patch"]] as const;

/** The site's top bar, as on the current home page: the logo left, the destinations right. */
export function Top() {
  return (
    <header className="mq-top">
      <Logo />
      <nav className="mq-nav" aria-label="Navigation">
        {NAV.map(([href, label]) => <Link key={label} href={href}>{label}</Link>)}
      </nav>
    </header>
  );
}

/** The wordmark and the slogan, as on the current home page. */
export function Brandline() {
  return (
    <h1 className="mq-brandline">
      <span className="mq-word"><span aria-hidden className="mq-word-mark"><Mark className="size-full" /></span><span>the<span className="grad-text">build</span></span></span>
      <span className="mq-slogan">Le <em>build</em> parfait pour chaque situation</span>
    </h1>
  );
}
