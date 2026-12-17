import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Byline } from "@/components/Byline";
import { Icon } from "@/components/Icon";
import { DEFAULT_ELO, MIN_DUEL, pairSlug, parseElo, parsePair } from "@/lib/matchups";
import { EloFilter } from "@/components/EloFilter";
import { JsonLd, SITE, breadcrumb, author } from "@/lib/seo";
import { DuelAnswer, DuelTitle, duelAnswer, duelFaq, duelMeta, loadDuel } from "./duel";
import { BuildBody } from "../../build/[champion]/BuildBody";

type Props = { params: Promise<{ pair: string }>; searchParams: Promise<{ elo?: string; team?: string }> };

async function load(props: Props) {
  const ids = parsePair((await props.params).pair);
  return ids && loadDuel(ids[0], ids[1], parseElo((await props.searchParams).elo));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await load(props);
  if (!x) return {};
  return duelMeta(x);
}

export default async function MatchupPage(props: Props) {
  const x = await load(props);
  if (!x) notFound();
  const { a, b, m, role, d, elo, backAll } = x;
  const slug = pairSlug(a.id, b.id);
  const eloQ = elo === DEFAULT_ELO ? "" : `?elo=${elo}`;
  const faq = await duelFaq(x);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-6 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Counters", "/counters"], [a.name, `/counters/${a.id}`], [`${a.name} vs ${b.name}`, `/matchup/${slug}`]]),
          { "@type": "WebPage", "@id": `${SITE}/matchup/${slug}`, url: `${SITE}/matchup/${slug}`, name: `${a.name} vs ${b.name}`, dateModified: m.updated, author, isPartOf: { "@id": `${SITE}/#website` } },
          { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]} />
        {/* The title sits centred above the face-off card; the answer sentence goes under the card, above "before the game". */}
        <DuelTitle a={a.name} b={b.name} />
        <Byline updated={m.updated} />
        <BuildBody champion={a.id} vs={b.id} roleParam={role} record={d ? { games: d.g, winRate: d.w / d.g } : undefined} team={(await props.searchParams).team} lead={<DuelAnswer text={duelAnswer(x)} />} />
        <section className="max-w-3xl space-y-4">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{a.name} vs {b.name}: questions</h2>
          {faq.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold text-ink">{f.q}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-mute">{f.a}</p>
            </div>
          ))}
        </section>
        {/* The rank filter and the links to the neighbouring pages close the page. */}
        <footer className="space-y-4 border-t border-white/10 pt-6">
          <EloFilter elo={elo} href={(q) => `/matchup/${slug}${q ? `?${q}` : ""}`} />
          <nav aria-label="Related pages" className="flex flex-wrap gap-2 text-sm">
            {[
              backAll && backAll.g >= MIN_DUEL && [`/matchup/${pairSlug(b.id, a.id)}${eloQ}`, b.id, `${b.name} vs ${a.name}`],
              [`/counters/${a.id}${eloQ}`, a.id, `All ${a.name} counters`],
              [`/counters/${b.id}${eloQ}`, b.id, `All ${b.name} counters`],
            ].filter((l): l is string[] => !!l).map(([href, id, label]) => (
              <Link key={href} href={href} className="inline-flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3.5 font-medium text-ink ring-1 ring-white/10 transition hover:bg-white/10 hover:ring-label/50">
                <Icon kind="champion" id={id} alt="" size={24} className="rounded-full" />
                {label}
                <span aria-hidden className="text-label">→</span>
              </Link>
            ))}
          </nav>
        </footer>
      </main>
    </>
  );
}
