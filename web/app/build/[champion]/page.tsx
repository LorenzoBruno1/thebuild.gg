import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ChampionTabs, dayLabel } from "@/components/ChampionNav";
import { championById, loadBuild } from "@/lib/dd";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, breadcrumb, buildAnswer, buildFacts, buildSnippet } from "@/lib/seo";
import { BuildBody, T } from "./BuildBody";
import { DuelLead, duelMeta, loadDuel } from "../../matchup/[pair]/duel";

/** The first enemy picked on the page. */
const foeOf = (champion: string, vs?: string) => { const c = championById((vs ?? "").split(",")[0]?.trim() ?? ""); return c && c.id !== champion ? c : null; };

type Props = { params: Promise<{ champion: string }>; searchParams: Promise<{ vs?: string; role?: string; team?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { champion } = await params;
  const c = championById(champion);
  if (!c) return {};
  // Opened on an enemy, the page answers the same question as the duel page: same title, and the duel page is the address search engines keep.
  const foe = foeOf(c.id, (await searchParams).vs);
  const duel = foe && await loadDuel(c.id, foe.id);
  if (duel) return duelMeta(duel);
  // A pair too rare to measure still names itself, but stays out of the index: there is no number to quote.
  if (foe) return { title: { absolute: `${c.name} vs ${foe.name}: Build, Runes & Items` }, description: `${c.name} vs ${foe.name}: the build, runes and items for this lane.`, alternates: { canonical: `/build/${c.id}` }, robots: { index: false, follow: true } };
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
  const foe = me ? foeOf(me.id, vs) : null;
  const duel = me && foe ? await loadDuel(me.id, foe.id) : null;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-12 pt-5 sm:px-6">
        {me && <>
          {!foe && <h1 className="sr-only">{t.h1(me.name)}</h1>}
          <JsonLd data={[breadcrumb([["Home", "/"], ["Champions", "/build"], [me.name, `/build/${me.id}`]]),
            { "@type": "WebPage", "@id": `${SITE}/build/${me.id}`, url: `${SITE}/build/${me.id}`, name: `${me.name} build`, isPartOf: { "@id": `${SITE}/#website` }, ...(build?.updated && { dateModified: build.updated }),
              about: { "@type": "VideoGame", name: "League of Legends" } }]} />
          {/* The tabs belong to the champion page alone: against an enemy the page is the duel, as on /matchup. */}
          {!foe && <ChampionTabs id={me.id} name={me.name} tab="build" />}
          {/* The quotable answer in the HTML, with its date: what search snippets and AI answers lift. */}
          {duel ? <DuelLead x={duel} />
            : foe ? <header className="lp mu-lead"><h1 className="lp-head">{me.name} vs {foe.name}</h1><p>Too few {me.name} games against {foe.name} this patch to say who wins the lane.</p></header>
            : facts && <p className="max-w-3xl text-sm leading-relaxed text-mute">{buildAnswer(me.name, facts)}{build?.updated && ` Updated ${dayLabel(build.updated)}.`}</p>}
        </>}
        <BuildBody champion={champion} vs={vs} roleParam={role} team={team} />
      </main>
    </>
  );
}
