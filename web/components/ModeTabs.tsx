import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { ButtonLink, StatePanel } from "@/components/StatePanel";
import { Model3D } from "@/components/Model3D";
import { LOCAL_3D, PORO } from "@/components/models3d";
import { loadAramTierList } from "@/lib/aram";
import { loadArenaTierList } from "@/lib/arena";
import { dict, type Lang } from "@/lib/i18n";
import { SlidePill } from "./SlidePill";

/**
 * The game modes of the tier list, on one line at the top of each tier list page: Ranked (solo/duo), Arena, ARAM.
 * Underlined tabs like the role tabs, larger and in the condensed face since they sit above everything else on the page.
 * A mode with no data yet still shows, marked “soon”, and opens a page that says so.
 */
export type Mode = "ranked" | "arena" | "aram";
export const MODE_HREF: Record<Mode, string> = { ranked: "/tier-list", arena: "/tier-list/arena", aram: "/tier-list/aram" };

const T = dict(
  { label: "Game mode", ranked: "Ranked", arena: "Arena", aram: "ARAM", soon: "soon" },
  { fr: { label: "Mode de jeu", ranked: "Classé", arena: "Arena", aram: "ARAM", soon: "bientôt" } },
);

/** Which modes have a tier list to show. Arena waits for its first data. */
export async function modesReady(): Promise<Record<Mode, boolean>> {
  const [aram, arena] = await Promise.all([loadAramTierList(), loadArenaTierList()]);
  return { ranked: true, arena: arena !== null, aram: aram !== null };
}

export async function ModeTabs({ mode, lang }: { mode: Mode; lang: Lang }) {
  const t = T[lang], ready = await modesReady();
  return (
    <nav aria-label={t.label} className="mode-tabs">
      {(["ranked", "arena", "aram"] as const).map((m) => (
        <Link key={m} href={MODE_HREF[m]} aria-current={m === mode ? "page" : undefined}>
          {t[m]}
          {!ready[m] && <small>{t.soon}</small>}
        </Link>
      ))}
      <SlidePill kind="line" memo="mode-tabs" />
    </nav>
  );
}

const SOON = dict(
  {
    title: { arena: "Arena tier list: soon", aram: "ARAM tier list: soon" } as Record<"arena" | "aram", string>,
    text: {
      arena: "We are building the Arena ranking from our own games: each champion's average place, how often it finishes in the top 3, and how often it comes first.",
      aram: "We are building the ARAM ranking from our own games: each champion's win rate and how often it is played.",
    } as Record<"arena" | "aram", string>,
    cta: "See the ranked tier list",
  },
  {
    fr: {
      title: { arena: "Tier list Arena : bientôt", aram: "Tier list ARAM : bientôt" },
      text: {
        arena: "On prépare le classement des champions en Arena à partir de nos propres parties : leur place moyenne, combien de fois ils finissent dans le top 3, et combien de fois ils finissent premiers.",
        aram: "On prépare le classement des champions en ARAM à partir de nos propres parties : leur taux de victoire et combien ils sont joués.",
      },
      cta: "Voir la tier list classée",
    },
  },
);

/** The page of a mode with no data yet: the mode tabs, then a short note in the site's message panel. */
export function ModeSoon({ mode, lang }: { mode: "arena" | "aram"; lang: Lang }) {
  const t = SOON[lang];
  return (
    <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
      <ModeTabs mode={mode} lang={lang} />
      {/* ARAM waits with its poro where the 3D models are on (components/models3d.ts), with the mascot everywhere else. */}
      <StatePanel title={t.title[mode]} mascot={mode === "aram" && LOCAL_3D
        ? <Model3D src={PORO.src} animation={PORO.animation} still={PORO.still} orbit={PORO.orbit} sway={PORO.sway} minHeight={0} style={{ width: 170, height: 140 }} />
        : <Mascot pose={mode === "aram" ? "bulle" : "saute"} size={120} decorative />}>
        <p>{t.text[mode]}</p>
        <ButtonLink href={MODE_HREF.ranked} primary>{t.cta}</ButtonLink>
      </StatePanel>
    </main>
  );
}
