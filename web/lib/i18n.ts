// Languages, shared with the browser: no I/O.
// Each component keeps its own strings next to it, built with dict(): English is the reference,
// and TypeScript refuses a language that misses a key. Strings with values are functions.

export const LANGS = [
  { id: "en", short: "EN", label: "English", locale: "en-US" },
  { id: "fr", short: "FR", label: "Français", locale: "fr-FR" },
] as const;
export type Lang = (typeof LANGS)[number]["id"];
export const DEFAULT_LANG: Lang = "en";
/** Set by the language menu, read by the server on every request. */
export const LANG_COOKIE = "tb-lang";

export const isLang = (x: unknown): x is Lang => LANGS.some((l) => l.id === x);
export const localeOf = (lang: Lang) => LANGS.find((l) => l.id === lang)!.locale;

/** One dictionary per language, with the same keys as English. */
export const dict = <T>(en: T, others: Record<Exclude<Lang, "en">, NoInfer<T>>): Record<Lang, T> => ({ en, ...others });

/** Numbers in the reader's format: 1,227 and 55.2% in English, 1 227 and 55,2 % in French. */
export function fmt(lang: Lang) {
  const loc = localeOf(lang);
  return {
    // French groups digits with a narrow no-break space (U+202F), missing from the condensed font: use a plain no-break space.
    n: (x: number) => x.toLocaleString(loc).replace(/\u202f/g, "\u00a0"),
    pct: (x: number, d = 1) => new Intl.NumberFormat(loc, { style: "percent", minimumFractionDigits: d, maximumFractionDigits: d }).format(x),
  };
}

/** Strings used across the site. */
export const COMMON = dict(
  {
    slogan: "The perfect build for every situation",
    proof: (games: string) => `Built from ${games}+ high-elo games`,
    roles: { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "Bot", UTILITY: "Support" } as Record<string, string>,
    nav: { tierList: "Tier list", champions: "Champions", builds: "Champion builds", buildVsComp: "Build vs comp", items: "Items" },
    language: "Language",
    privacy: "Privacy",
    terms: "Terms",
    games: (n: string) => `${n} games`,
    winRate: "Win rate",
    riot:
      "thebuild.gg isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.",
  },
  {
    fr: {
      slogan: "Le build parfait pour chaque situation",
      proof: (games: string) => `Basé sur plus de ${games} parties high-elo`,
      roles: { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "Bot", UTILITY: "Support" },
      nav: { tierList: "Tier list", champions: "Champions", builds: "Builds des champions", buildVsComp: "Build contre une compo", items: "Objets" },
      language: "Langue",
      privacy: "Confidentialité",
      terms: "Conditions",
      games: (n: string) => `${n} parties`,
      winRate: "Taux de victoire",
      riot:
        "thebuild.gg n'est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque officiellement impliqué dans la production ou la gestion des propriétés de Riot Games. Riot Games et toutes les propriétés associées sont des marques commerciales ou des marques déposées de Riot Games, Inc.",
    },
  },
);
