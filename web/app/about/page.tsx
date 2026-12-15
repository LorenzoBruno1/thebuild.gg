import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Faq } from "@/components/Faq";
import { CONTACT, GAMES } from "@/lib/brand";
import { MIN_COUNTER, MIN_DUEL, MIN_DUEL_INDEX } from "@/lib/matchups";
import { REGIONS } from "@/lib/regions";
import { AUTHOR_NAME, JsonLd, SITE, author, breadcrumb } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "About thebuild.gg: Who Runs It, Data & Method" },
  description: `Who runs thebuild.gg, where its League of Legends numbers come from (${GAMES.toLocaleString("en-US")}+ high-elo ranked games via the Riot Games API) and the rules behind every page.`,
  alternates: { canonical: "/about" },
};

const games = GAMES.toLocaleString("en-US");

export default function AboutPage() {
  const faq = [
    { q: "Who runs thebuild.gg?", a: `${AUTHOR_NAME}, who builds the data pipeline and the site. thebuild.gg is an independent fan site, not affiliated with Riot Games.` },
    { q: "Where do the numbers come from?", a: `From ranked Solo/Duo games read through the official Riot Games API: more than ${games} high-elo games (Master and above) on the last two patches, plus the solo queue games of known pro players.` },
    { q: "How many games does a page need?", a: `A counter needs ${MIN_COUNTER} games to be listed, a matchup page needs ${MIN_DUEL} games to exist and ${MIN_DUEL_INDEX} Master+ games to be offered to search engines. Every page states its own sample.` },
    { q: "How do I report a mistake?", a: `Write to ${CONTACT} with the page address and what looks wrong.` },
  ];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl space-y-8 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["About", "/about"]]),
          { "@type": "AboutPage", "@id": `${SITE}/about`, url: `${SITE}/about`, name: "About thebuild.gg", isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": `${SITE}/#org` } },
          { ...author, description: "Runs thebuild.gg: data pipeline, statistics and site." }]} />
        <header className="space-y-2">
          <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em]">About thebuild.gg</h1>
          <p className="text-[15px] leading-relaxed text-ink/90">thebuild.gg gives the League of Legends build for your game: the items, runes and matchups that win, read from {games}+ high-elo ranked games and adapted to the enemy team.</p>
        </header>

        <section id="author" className="space-y-2">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Who runs it</h2>
          <p className="text-[15px] leading-relaxed text-mute">{AUTHOR_NAME} builds and runs thebuild.gg: the game collection, the statistics and the pages. Every page that carries numbers is signed with his name and the date of its data.</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Where the data comes from</h2>
          <ul className="list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-mute">
            <li>Ranked Solo/Duo games read through the official Riot Games API, on {REGIONS.length} servers.</li>
            <li>The default sample is Master and above, on the last two patches. The rank filter widens it to Diamond, Emerald, Platinum or every rank.</li>
            <li>Pro pages use the solo queue games of known pro players, not their tournament games.</li>
            <li>Champion, item, rune and spell names and descriptions come from Riot&apos;s Data Dragon.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Method</h2>
          <ul className="list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-mute">
            <li>Every win rate is shown with the number of games behind it, and small samples are labelled as such.</li>
            <li>Counters are ranked with the win rate pulled toward 50% when a matchup has few games, so one lucky streak does not top the list.</li>
            <li>A matchup page exists from {MIN_DUEL} games and is offered to search engines from {MIN_DUEL_INDEX} Master+ games.</li>
            <li>Builds, runes and counters are recomputed when new games are collected; the date on each page is the date of its data.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">What this site will not do</h2>
          <ul className="list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-mute">
            <li>Publish a number without its sample, or a verdict from a handful of games.</li>
            <li>Run anything inside your game client: everything is read from public game data.</li>
            <li>Show private account data: only what the Riot Games API makes public.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Corrections</h2>
          <p className="text-[15px] leading-relaxed text-mute">Something wrong? Write to <a href={`mailto:${CONTACT}`} className="text-ink underline">{CONTACT}</a>. See also the <Link href="/faq" className="text-ink underline">FAQ</Link>.</p>
        </section>

        <p className="text-xs text-mute">thebuild.gg is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. League of Legends is a trademark of Riot Games, Inc.</p>

        <Faq title="About thebuild.gg: questions" items={faq} />
      </main>
    </>
  );
}
