import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { allChampions } from "@/lib/dd";
import { ELOS, DEFAULT_ELO, MIN_COUNTER, ROLE_LABEL, counterList, loadMatchups, type Matchups } from "@/lib/matchups";
import type { Role } from "@/lib/recommend";
import { JsonLd, SITE, author, breadcrumb, riotPatch, type QA } from "@/lib/seo";
import { Faq } from "@/components/Faq";
import { Byline } from "@/components/Byline";
import { fmt } from "@/lib/i18n";
import { tierlist } from "@/lib/tierlist";

export const metadata: Metadata = {
  title: { absolute: `LoL Counters ${riotPatch(tierlist.patch)}: Every Champion's Best and Worst Matchups` },
  description: "Who counters every League of Legends champion, lane by lane: win rate, games and KDA for each matchup, from ranked games of every rank.",
  alternates: { canonical: "/counters" },
};

const { n, pct } = fmt("en");

/** Per role, the most lopsided lane matchup on the page's data (same order as the counter lists: shrunk toward 50 %). */
function faq(all: { name: string; m: Matchups }[]): QA[] {
  const rank = ELOS[DEFAULT_ELO].label, patch = riotPatch(all[0]?.m.patch ?? tierlist.patch);
  const worst = (Object.keys(ROLE_LABEL) as Role[]).map((role) => {
    const rows = all.flatMap(({ name, m }) => counterList(m, role).slice(0, 1).map((o) => ({ name, o })));
    const score = (x: (typeof rows)[number]) => (x.o.w + 25) / (x.o.g + 50);
    return { role, top: rows.sort((a, b) => score(a) - score(b))[0] };
  }).filter((x) => x.top);
  return [
    ...(worst.length ? [{ q: "Who is the hardest counter in each role in LoL?", a: `In ${rank} games on patch ${patch}, the most lopsided lane matchups are: ${worst.map(({ role, top }) => `${ROLE_LABEL[role]}, ${top.o.name} against ${top.name} (${top.name} wins ${pct(top.o.wr)} over ${n(top.o.g)} games)`).join("; ")}.` }] : []),
    { q: "How are LoL counters calculated?", a: `Each counter is a lane matchup from ranked Solo/Duo games, ${rank} by default, read through the Riot Games API. Opponents with fewer than ${MIN_COUNTER} games are left out, and the order pulls small samples toward a 50% win rate so a few lucky games cannot top the list.` },
    { q: "How many champions have counter data?", a: `${n(all.length)} champions have lane matchup data on patch ${patch}, each with its own counters page.` },
  ];
}

export default async function CountersIndex() {
  const loaded = (await Promise.all(allChampions().map(async (c) => { const m = await loadMatchups(c.id); return m ? { c, m } : null; }))).filter((x) => x !== null)
    .sort((a, b) => a.c.name.localeCompare(b.c.name));
  const champs = loaded.map((x) => x.c);
  const updated = loaded.reduce((d, x) => (x.m.updated > d ? x.m.updated : d), "");
  const questions = faq(loaded.map((x) => ({ name: x.c.name, m: x.m })));
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Counters", "/counters"]]),
          { "@type": "WebPage", "@id": `${SITE}/counters`, url: `${SITE}/counters`, name: "LoL counters", ...(updated && { dateModified: updated }), author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">LoL counters</h1>
        <p className="max-w-2xl text-[15px] text-mute">Pick a champion to see who beats it in lane and who it beats, from ranked games on patch {riotPatch(tierlist.patch)}.</p>
        <Byline updated={updated || null} />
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

        <Faq title="LoL counters: questions" items={questions} />
      </main>
    </>
  );
}
