import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ChampionTabs } from "@/components/ChampionNav";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { championById, loadBuild, rune } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import type { ChampionBuild, RoleBuild } from "@/lib/recommend";
import { tierlist } from "@/lib/tierlist";
import { JsonLd, SITE, author, breadcrumb, buildAnswer, buildFacts, buildSnippet, type QA } from "@/lib/seo";
import { BuildBody, T } from "./BuildBody";
import { DuelAnswer, DuelTitle, duelAnswer, duelMeta, loadDuel } from "../../matchup/[pair]/duel";

/** The first enemy picked on the page. */
const foeOf = (champion: string, vs?: string) => { const c = championById((vs ?? "").split(",")[0]?.trim() ?? ""); return c && c.id !== champion ? c : null; };

const { n, pct } = fmt("en");
const trees = (a: number, b: number) => { const x = rune(a)?.name, y = rune(b)?.name; return x && y ? ` (${x} primary, ${y} secondary)` : ""; };

/** The champion's questions, answered from the same most played role buildFacts quotes. English only. */
function buildFaq(name: string, build: ChampionBuild, f: NonNullable<ReturnType<typeof buildFacts>>): QA[] {
  const [key, r] = (Object.entries(build.roles) as [string, RoleBuild][]).sort((a, b) => b[1].games - a[1].games)[0];
  const scope = `${n(r.games)} high-elo ${name} ${f.role} games on patch ${f.patch}`;
  const core = r.core[0], ru = r.runes[0], sk = r.skillOrder[0];
  const tier = tierlist.rows.find((t) => t.id === build.champion && t.role === key)?.tier;
  return [
    ...(f.core && core ? [{ q: `What is the best ${name} build?`, a: `Based on ${scope}, the core build is ${f.core.join(" → ")}: the most played core, with a ${pct(core.winRate)} win rate over ${n(core.games)} games.` }] : []),
    ...(f.keystone && ru ? [{ q: `What runes should ${name} take?`, a: `${f.keystone}${trees(ru.primary, ru.secondary)}: taken in ${pct(ru.share)} of ${scope}, with a ${pct(ru.winRate)} win rate.` }] : []),
    ...(sk?.priority ? [{ q: `What is ${name}'s skill order?`, a: `Max ${sk.priority.split(">").join(", then ")}: players level ${name}'s skills in that order in ${n(sk.games)} of ${scope}.` }] : []),
    ...(f.hardest ? [{ q: `Who counters ${name}?`, a: `${f.hardest.name} is ${name}'s hardest ${f.role} matchup: ${name} wins ${pct(f.hardest.winRate)} of ${n(f.hardest.games)} high-elo games against ${f.hardest.name} on patch ${f.patch}.` }] : []),
    { q: `Is ${name} good this patch?`, a: `${name} wins ${pct(f.winRate)} of ${n(r.games)} high-elo games as ${f.role} on patch ${f.patch}${tier ? ` and sits in ${tier} tier on the Master+ ${f.role} tier list` : ""}.` },
  ];
}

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
  // Search engines cut titles past 60 characters and descriptions past 155: the role and the hardest matchup go first.
  const title = f && `${c.name} Build ${f.patch}: Runes, Items & Counters`;
  const description = f && buildSnippet(c.name, f);
  return {
    title: title ? { absolute: title.length + f.role.length + 3 <= 60 ? `${title} (${f.role})` : title } : t.title(c.name),
    description: f ? (description!.length > 155 ? buildSnippet(c.name, { ...f, hardest: null }) : description) : t.description(c.name),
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
            { "@type": "WebPage", "@id": `${SITE}/build/${me.id}`, url: `${SITE}/build/${me.id}`, name: `${me.name} build`, isPartOf: { "@id": `${SITE}/#website` }, ...(build?.updated && { dateModified: build.updated }), author,
              about: { "@type": "VideoGame", name: "League of Legends" } }]} />
          {/* The tabs belong to the champion page alone: against an enemy the page is the duel, as on /matchup. */}
          {!foe && <ChampionTabs id={me.id} name={me.name} tab="build" />}
          {/* The quotable answer in the HTML, with its date: what search snippets and AI answers lift. */}
          {foe ? <DuelTitle a={me.name} b={foe.name} />
            : facts && <p className="max-w-3xl text-sm leading-relaxed text-mute">{buildAnswer(me.name, facts)}</p>}
          {!foe && facts && <Byline updated={build?.updated} />}
        </>}
        <BuildBody champion={champion} vs={vs} roleParam={role} team={team}
          lead={me && foe ? <DuelAnswer text={duel ? duelAnswer(duel) : `Too few ${me.name} games against ${foe.name} this patch to say who wins the lane.`} /> : undefined} />
        {/* The champion's questions only: against an enemy the page is the duel, with its own. */}
        {me && build && facts && !foe && <Faq title={`${me.name} build: questions`} items={buildFaq(me.name, build, facts)} />}
      </main>
    </>
  );
}
