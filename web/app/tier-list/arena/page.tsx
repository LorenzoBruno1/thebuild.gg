import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Model3D } from "@/components/Model3D";
import { DUCK_ARENA, LOCAL_3D } from "@/components/models3d";
import { Icon } from "@/components/Icon";
import { ModeSoon, ModeTabs } from "@/components/ModeTabs";
import { TierBadge } from "@/components/TierBadge";
import { loadArenaTierList } from "@/lib/arena";
import { championById } from "@/lib/dd";
import { dict, fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, breadcrumb, riotPatch } from "@/lib/seo";

const T = dict(
  {
    metaTitle: (patch: string) => `Arena Tier List ${patch}: Best Arena Champions`,
    metaDescription: (patch: string, games: string) => `Every League of Legends champion ranked S+ to D for Arena on patch ${patch}, from ${games} Arena games: average placement, wins and first places.`,
    soonTitle: "Arena tier list",
    title: "Arena tier list",
    sub: (patch: string, games: string, day: string) => `Patch ${patch} · ${games} Arena games · updated ${day}`,
    intro: (patch: string, best: string, teams: number) => `The best Arena champions on patch ${patch} are ${best}. Champions are ranked by their average placement out of ${teams} teams, pulled toward the average when they have few games, so a rare pick cannot top the list.`,
    champion: "Champion", tier: "Tier", avg: "Average place", top: (half: number) => `Top ${half}`, first: "1st place", pick: "Pick rate", games: "Games",
    avgTip: "Average placement at the end of the game: 1 is first. Lower is better.",
    topTip: (half: number) => `Games finished in the top ${half}, which the game counts as a win`,
  },
  {
    fr: {
      metaTitle: (patch: string) => `Tier list Arena ${patch} : les meilleurs champions en Arena`,
      metaDescription: (patch: string, games: string) => `Tous les champions de League of Legends classés de S+ à D en Arena au patch ${patch}, à partir de ${games} parties Arena : place moyenne, victoires et premières places.`,
      soonTitle: "Tier list Arena",
      title: "Tier list Arena",
      sub: (patch: string, games: string, day: string) => `Patch ${patch} · ${games} parties Arena · mise à jour le ${day}`,
      intro: (patch: string, best: string, teams: number) => `Les meilleurs champions en Arena au patch ${patch} sont ${best}. Ils sont classés par leur place moyenne sur ${teams} équipes, ramenée vers la moyenne quand ils ont peu de parties : un champion rarement joué ne peut pas finir en tête.`,
      champion: "Champion", tier: "Tier", avg: "Place moyenne", top: (half: number) => `Top ${half}`, first: "1re place", pick: "Pick rate", games: "Parties",
      avgTip: "Place moyenne en fin de partie : 1, c'est premier. Plus c'est bas, mieux c'est.",
      topTip: (half: number) => `Parties finies dans le top ${half}, que le jeu compte comme une victoire`,
    },
  },
);

const day = (iso: string, lang: Lang) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** The Arena tier list, one of the three modes of the tier list (arena.py). Until the Arena games are collected it says the list is coming, and stays out of search engines. */
export async function generateMetadata(): Promise<Metadata> {
  const [a, lang] = await Promise.all([loadArenaTierList(), getLang()]);
  const t = T[lang];
  if (!a) return { title: t.soonTitle, robots: { index: false, follow: true }, alternates: { canonical: "/tier-list/arena" } };
  return {
    title: { absolute: t.metaTitle(riotPatch(a.patch)) },
    description: t.metaDescription(riotPatch(a.patch), fmt(lang).n(a.games)),
    alternates: { canonical: "/tier-list/arena" },
  };
}

export default async function ArenaTierListPage() {
  const [a, lang] = await Promise.all([loadArenaTierList(), getLang()]);
  if (!a) return <><Header /><ModeSoon mode="arena" lang={lang} /></>;
  const t = T[lang], { n, pct } = fmt(lang);
  const place = (x: number) => x.toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const best = a.rows.slice(0, 3).map((r) => `${championById(r.id)?.name} (${place(r.avg)})`).join(", ");
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-16 pt-6 sm:px-6">
        <ModeTabs mode="arena" lang={lang} />
        <JsonLd data={breadcrumb([["Home", "/"], ["Arena tier list", "/tier-list/arena"]])} />
        <div className="flex items-stretch justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{t.title}</h1>
              <p className="mt-1.5 text-sm text-mute">{t.sub(riotPatch(a.patch), n(a.games), day(a.updated, lang))}</p>
            </div>
            <p className="max-w-3xl text-[15px] leading-relaxed text-ink/90">{t.intro(riotPatch(a.patch), best, a.teams)}</p>
          </div>
          {/* The duck with its knife, as tall as the title and its text, its right edge on the table's, where the 3D models
              are on (components/models3d.ts). */}
          {LOCAL_3D && (
            <div className="hidden w-[220px] flex-none sm:block" aria-hidden="true">
              <Model3D src={DUCK_ARENA.src} animation={DUCK_ARENA.animation} still={DUCK_ARENA.still} target={DUCK_ARENA.target}
                orbit={DUCK_ARENA.orbit} sway={DUCK_ARENA.sway} turn={false} minHeight={0} style={{ height: "100%" }} />
            </div>
          )}
        </div>
        <div className="relative overflow-x-auto bg-night ring-1 ring-line">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead className="text-left text-xs text-mute">
              <tr className="border-b border-line">
                <th scope="col" className="w-12 px-3 py-2.5 text-center font-semibold">#</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">{t.champion}</th>
                <th scope="col" className="w-20 px-3 py-2.5 font-semibold">{t.tier}</th>
                <th scope="col" className="w-32 px-3 py-2.5 font-semibold" title={t.avgTip}>{t.avg}</th>
                <th scope="col" className="w-24 px-3 py-2.5 font-semibold" title={t.topTip(Math.floor(a.teams / 2))}>{t.top(Math.floor(a.teams / 2))}</th>
                <th scope="col" className="w-24 px-3 py-2.5 font-semibold">{t.first}</th>
                <th scope="col" className="w-24 px-3 py-2.5 font-semibold">{t.pick}</th>
                <th scope="col" className="w-24 px-3 py-2.5 font-semibold">{t.games}</th>
              </tr>
            </thead>
            <tbody>
              {a.rows.map((r, i) => {
                const c = championById(r.id);
                // Placement: a quarter of a place better than the average reads green, a quarter worse reads red. Judged on
                // the two decimals shown, so two equal numbers never get two colours.
                const shown = Math.round(r.avg * 100) / 100;
                const tone = shown <= a.avgPlace - 0.25 ? "text-accent" : shown >= a.avgPlace + 0.25 ? "text-enemy" : "text-ink";
                return c && (
                  <tr key={r.id} className="border-b border-line/60 last:border-0 hover:bg-white/[0.04]">
                    <td className="px-3 py-2 text-center text-mute">{i + 1}</td>
                    <td className="px-3 py-2">
                      <span className="flex items-center gap-3 font-semibold">
                        <Icon kind="champion" id={c.id} alt="" size={34} className="ring-1 ring-white/10" />{c.name}
                      </span>
                    </td>
                    <td className="px-3 py-2"><TierBadge tier={r.tier} size={30} /></td>
                    <td className={`px-3 py-2 font-semibold ${tone}`}>{place(r.avg)}</td>
                    <td className="px-3 py-2">{pct(r.top)}</td>
                    <td className="px-3 py-2">{pct(r.first)}</td>
                    <td className="px-3 py-2">{pct(r.pr)}</td>
                    <td className="px-3 py-2 text-mute">{n(r.g)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
