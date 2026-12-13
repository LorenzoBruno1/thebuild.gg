import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ChampionTabs, dayLabel } from "@/components/ChampionNav";
import { championById, loadBuild } from "@/lib/dd";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, breadcrumb, buildAnswer, buildFacts, buildSnippet } from "@/lib/seo";
import { BuildBody, T } from "./BuildBody";

type Props = { params: Promise<{ champion: string }>; searchParams: Promise<{ vs?: string; role?: string; team?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { champion } = await params;
  const c = championById(champion);
  if (!c) return {};
  const build = await loadBuild(c.id);
  const lang = await getLang();
  const t = T[lang];
  // English titles and descriptions carry the patch, the role and the data itself: what searchers and AI answers quote.
  const f = lang === "en" ? buildFacts(build) : null;
  return {
    title: f ? { absolute: `${c.name} Build ${f.patch}: Runes, Items & Counters (${f.role})` } : t.title(c.name),
    description: f ? buildSnippet(c.name, f) : t.description(c.name),
    alternates: { canonical: `/build/${c.id}` },
    // Thin page until the data session ships this champion.
    ...(!build && { robots: { index: false, follow: true } }),
  };
}

export default async function BuildPage({ params, searchParams }: Props) {
  const { champion } = await params;
  const { vs, role, team } = await searchParams;
  const me = championById(champion);
  const lang = await getLang();
  const t = T[lang];
  const build = me ? await loadBuild(me.id) : null;
  const facts = lang === "en" ? buildFacts(build) : null;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-12 pt-5 sm:px-6">
        {me && <>
          <h1 className="sr-only">{t.h1(me.name)}</h1>
          <JsonLd data={[breadcrumb([["Home", "/"], ["Champions", "/build"], [me.name, `/build/${me.id}`]]),
            { "@type": "WebPage", "@id": `${SITE}/build/${me.id}`, url: `${SITE}/build/${me.id}`, name: `${me.name} build`, isPartOf: { "@id": `${SITE}/#website` }, ...(build?.updated && { dateModified: build.updated }),
              about: { "@type": "VideoGame", name: "League of Legends" } }]} />
          <ChampionTabs id={me.id} name={me.name} tab="build" />
          {/* The quotable answer in the HTML, with its date: what search snippets and AI answers lift. */}
          {facts && <p className="max-w-3xl text-sm leading-relaxed text-mute">{buildAnswer(me.name, facts)}{build?.updated && ` Updated ${dayLabel(build.updated)}.`}</p>}
        </>}
        <BuildBody champion={champion} vs={vs} roleParam={role} team={team} />
      </main>
    </>
  );
}
