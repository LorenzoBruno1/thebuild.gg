import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { ModeSoon, ModeTabs } from "@/components/ModeTabs";
import { Model3D } from "@/components/Model3D";
import { LOCAL_3D, PORO } from "@/components/models3d";
import { Icon } from "@/components/Icon";
import { TierBadge } from "@/components/TierBadge";
import { loadAramTierList } from "@/lib/aram";
import { championById } from "@/lib/dd";
import { dict, fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, breadcrumb, riotPatch } from "@/lib/seo";

const T = dict(
  {
    metaTitle: (patch: string) => `ARAM Tier List ${patch}: Best ARAM Champions`,
    metaDescription: (patch: string, games: string) => `Every League of Legends champion ranked S+ to D for ARAM on patch ${patch}, from ${games} ARAM games: win rate, pick rate and games.`,
    title: "ARAM tier list",
    sub: (patch: string, games: string, day: string) => `Patch ${patch} · ${games} ARAM games · updated ${day}`,
    intro: (patch: string, best: string) => `The best ARAM champions on patch ${patch} are ${best}. Win rates are weighted by sample size, so a champion with few games cannot top the list.`,
    champion: "Champion", tier: "Tier", winRate: "Win rate", pick: "Pick rate", games: "Games",
  },
  {
    fr: {
      metaTitle: (patch: string) => `Tier list ARAM ${patch} : les meilleurs champions en ARAM`,
      metaDescription: (patch: string, games: string) => `Tous les champions de League of Legends classés de S+ à D en ARAM au patch ${patch}, à partir de ${games} parties ARAM : taux de victoire, pick rate et nombre de parties.`,
      title: "Tier list ARAM",
      sub: (patch: string, games: string, day: string) => `Patch ${patch} · ${games} parties ARAM · mise à jour le ${day}`,
      intro: (patch: string, best: string) => `Les meilleurs champions en ARAM au patch ${patch} sont ${best}. Les taux de victoire tiennent compte du nombre de parties : un champion rarement joué ne peut pas finir en tête.`,
      champion: "Champion", tier: "Tier", winRate: "Victoires", pick: "Pick rate", games: "Parties",
    },
  },
);

const day = (iso: string, lang: Lang) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** The ARAM tier list, one of the three modes of the tier list. Until the ARAM games are collected it says the list is coming, and stays out of search engines. */
export async function generateMetadata(): Promise<Metadata> {
  const [t, lang] = await Promise.all([loadAramTierList(), getLang()]);
  const tx = T[lang];
  if (!t) return { title: tx.title, robots: { index: false, follow: true }, alternates: { canonical: "/tier-list/aram" } };
  return {
    title: { absolute: tx.metaTitle(riotPatch(t.patch)) },
    description: tx.metaDescription(riotPatch(t.patch), fmt(lang).n(t.games)),
    alternates: { canonical: "/tier-list/aram" },
  };
}

export default async function AramTierListPage() {
  const [t, lang] = await Promise.all([loadAramTierList(), getLang()]);
  if (!t) return <><Header /><ModeSoon mode="aram" lang={lang} /></>;
  const tx = T[lang], { n, pct } = fmt(lang);
  const best = t.rows.slice(0, 3).map((r) => `${championById(r.id)?.name} (${pct(r.wr)})`).join(", ");
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-16 pt-6 sm:px-6">
        <ModeTabs mode="aram" lang={lang} />
        <JsonLd data={breadcrumb([["Home", "/"], ["ARAM tier list", "/tier-list/aram"]])} />
        <div className="flex items-stretch justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{tx.title}</h1>
              <p className="mt-1.5 text-sm text-mute">{tx.sub(riotPatch(t.patch), n(t.games), day(t.updated, lang))}</p>
            </div>
            <p className="max-w-3xl text-[15px] leading-relaxed text-ink/90">{tx.intro(riotPatch(t.patch), best)}</p>
          </div>
          {/* The poro, as tall as the title and its text, its right edge on the table's, where the 3D models are on
              (components/models3d.ts). */}
          {LOCAL_3D && (
            <div className="hidden w-[220px] flex-none sm:block" aria-hidden="true">
              <Model3D src={PORO.src} animation={PORO.animation} still={PORO.still} target={PORO.target} orbit={PORO.orbit} sway={PORO.sway}
                turn={false} minHeight={0} style={{ height: "100%" }} />
            </div>
          )}
        </div>
        <div className="relative overflow-x-auto bg-night ring-1 ring-line">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead className="text-left text-xs text-mute">
              <tr className="border-b border-line">
                <th scope="col" className="w-12 px-3 py-2.5 text-center font-semibold">#</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">{tx.champion}</th>
                <th scope="col" className="w-20 px-3 py-2.5 font-semibold">{tx.tier}</th>
                <th scope="col" className="w-28 px-3 py-2.5 font-semibold">{tx.winRate}</th>
                <th scope="col" className="w-28 px-3 py-2.5 font-semibold">{tx.pick}</th>
                <th scope="col" className="w-24 px-3 py-2.5 font-semibold">{tx.games}</th>
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r, i) => {
                const c = championById(r.id);
                return c && (
                  <tr key={r.id} className="group border-b border-line/60 last:border-0 hover:bg-white/[0.04]">
                    <td className="px-3 py-2 text-center text-mute">{i + 1}</td>
                    <td className="px-3 py-2">
                      <Link href={`/aram/${c.id}`} className="flex items-center gap-3 font-semibold group-hover:text-label">
                        <Icon kind="champion" id={c.id} alt="" size={34} className="ring-1 ring-white/10" />{c.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2"><TierBadge tier={r.tier} size={30} /></td>
                    <td className={`px-3 py-2 font-semibold ${r.wr >= 0.52 ? "text-accent" : r.wr < 0.48 ? "text-enemy" : "text-ink"}`}>{pct(r.wr)}</td>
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
