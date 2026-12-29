import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { championById } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { ROLE_LABEL } from "@/lib/matchups";
import { loadProIndex } from "@/lib/pro";
import { JsonLd, SITE, author, breadcrumb } from "@/lib/seo";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";

const { n } = fmt("en");

export const metadata: Metadata = {
  title: { absolute: "LoL Pro Builds: What Pro Players Build in Solo Queue" },
  description: "Champion pools, runes and items of League of Legends pro players in ranked solo queue, from their own games: LCK, LEC, LCS and more.",
  alternates: { canonical: "/pro" },
};

export default async function ProIndexPage() {
  const { pros, updated } = await loadProIndex();
  const top = pros[0], regions = [...new Set(pros.map((p) => p.region))];
  const faq = [
    { q: "How many LoL pro players are tracked?", a: `${n(pros.length)} pro players, from ${regions.length} servers (${regions.join(", ")}), with their ranked solo queue games.` },
    ...(top ? [{ q: "Which pro plays the most solo queue?", a: `${top.name}${top.team ? ` (${top.team})` : ""}, with ${n(top.games)} ranked games in our sample, mostly on ${top.top.slice(0, 3).map((c) => championById(c)?.name ?? c).join(", ")}.` }] : []),
    { q: "Where do the pro builds come from?", a: "From each pro player's own ranked solo queue games, read through the Riot Games API: their champions, runes and items, game by game. Tournament games are not included." },
  ];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Pro builds", "/pro"]]),
          { "@type": "WebPage", "@id": `${SITE}/pro`, url: `${SITE}/pro`, name: "Pro builds", dateModified: updated, author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">Pro builds</h1>
        <p className="max-w-2xl text-[15px] text-mute">{n(pros.length)} pro players and what they play in ranked solo queue, most active first.</p>
        <Byline updated={updated} />
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {pros.map((p) => (
            <li key={p.slug}>
              <Link href={`/pro/${p.slug}`} className="flex items-center gap-3 bg-night px-3 py-2.5 ring-1 ring-line hover:ring-label">
                <span className="flex -space-x-2">{p.top.map((c) => <Icon key={c} kind="champion" id={c} alt="" size={30} className="ring-2 ring-night" />)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.name}</span>
                  <span className="block truncate text-xs text-mute">{[p.team, p.role && ROLE_LABEL[p.role], p.region].filter(Boolean).join(" · ")}</span></span>
                <span className="text-xs text-mute">{n(p.games)} games</span>
              </Link>
            </li>
          ))}
        </ul>
        <Faq title="Pro builds: questions" items={faq} />
      </main>
    </>
  );
}
