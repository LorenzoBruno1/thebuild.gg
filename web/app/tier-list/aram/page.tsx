import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { ModeSoon, ModeTabs } from "@/components/ModeTabs";
import { Icon } from "@/components/Icon";
import { TierBadge } from "@/components/TierBadge";
import { dayLabel } from "@/components/ChampionNav";
import { loadAramTierList } from "@/lib/aram";
import { championById } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, breadcrumb, riotPatch } from "@/lib/seo";

const { n, pct } = fmt("en");

/** The ARAM tier list, one of the three modes of the tier list. Until the ARAM games are collected it says the list is coming, and stays out of search engines. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await loadAramTierList();
  if (!t) return { title: (await getLang()) === "fr" ? "Tier list ARAM" : "ARAM tier list", robots: { index: false, follow: true }, alternates: { canonical: "/tier-list/aram" } };
  return {
    title: { absolute: `ARAM Tier List ${riotPatch(t.patch)}: Best ARAM Champions` },
    description: `Every League of Legends champion ranked S+ to D for ARAM on patch ${riotPatch(t.patch)}, from ${n(t.games)} ARAM games: win rate, pick rate and games.`,
    alternates: { canonical: "/tier-list/aram" },
  };
}

export default async function AramTierListPage() {
  const [t, lang] = await Promise.all([loadAramTierList(), getLang()]);
  if (!t) return <><Header /><ModeSoon mode="aram" lang={lang} /></>;
  const best = t.rows.slice(0, 3).map((r) => `${championById(r.id)?.name} (${pct(r.wr)})`).join(", ");
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-16 pt-6 sm:px-6">
        <ModeTabs mode="aram" lang={lang} />
        <JsonLd data={breadcrumb([["Home", "/"], ["ARAM tier list", "/tier-list/aram"]])} />
        <div>
          <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">ARAM tier list</h1>
          <p className="mt-1.5 text-sm text-mute">Patch {riotPatch(t.patch)} · {n(t.games)} ARAM games · Updated {dayLabel(t.updated)}</p>
        </div>
        <p className="max-w-3xl text-[15px] leading-relaxed text-ink/90">The best ARAM champions on patch {riotPatch(t.patch)} are {best}. Win rates are weighted by sample size, so a champion with few games cannot top the list.</p>
        <div className="overflow-x-auto bg-night ring-1 ring-line">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead className="text-left text-xs text-mute">
              <tr className="border-b border-line">
                <th scope="col" className="w-12 px-3 py-2.5 text-center font-semibold">#</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Champion</th>
                <th scope="col" className="w-20 px-3 py-2.5 font-semibold">Tier</th>
                <th scope="col" className="w-28 px-3 py-2.5 font-semibold">Win rate</th>
                <th scope="col" className="w-28 px-3 py-2.5 font-semibold">Pick rate</th>
                <th scope="col" className="w-24 px-3 py-2.5 font-semibold">Games</th>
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
