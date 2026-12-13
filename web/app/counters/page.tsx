import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { allChampions } from "@/lib/dd";
import { loadMatchups } from "@/lib/matchups";
import { JsonLd, breadcrumb, riotPatch } from "@/lib/seo";
import { tierlist } from "@/lib/tierlist";

export const metadata: Metadata = {
  title: { absolute: `LoL Counters ${riotPatch(tierlist.patch)}: Every Champion's Best and Worst Matchups` },
  description: "Who counters every League of Legends champion, lane by lane: win rate, games and KDA for each matchup, from ranked games of every rank.",
  alternates: { canonical: "/counters" },
};

export default async function CountersIndex() {
  const champs = (await Promise.all(allChampions().map(async (c) => ((await loadMatchups(c.id)) ? c : null)))).filter((c) => c !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={breadcrumb([["Home", "/"], ["Counters", "/counters"]])} />
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">LoL counters</h1>
        <p className="max-w-2xl text-[15px] text-mute">Pick a champion to see who beats it in lane and who it beats, from ranked games on patch {riotPatch(tierlist.patch)}.</p>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-3">
          {champs.map((c) => (
            <li key={c.id}>
              <Link href={`/counters/${c.id}`} className="group flex flex-col items-center gap-1.5 text-center text-xs font-semibold text-mute hover:text-ink">
                <Icon kind="champion" id={c.id} alt="" size={56} className="ring-1 ring-white/10 group-hover:ring-label" />
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
