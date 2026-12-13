import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { dayLabel } from "@/components/ChampionNav";
import { championById, item, loadBuild, rune, sheet } from "@/lib/dd";
import { loadRunes } from "@/lib/runes";
import { fmt } from "@/lib/i18n";
import { DEFAULT_ELO, ELOS, MIN_DUEL, MIN_DUEL_INDEX, ROLE_LABEL, duelOf, loadMatchups, pairSlug, parseElo, parsePair, rankGames } from "@/lib/matchups";
import { EloFilter } from "@/components/EloFilter";
import { JsonLd, SITE, breadcrumb, riotPatch, snippet } from "@/lib/seo";
import { BuildBody } from "../../build/[champion]/BuildBody";

type Props = { params: Promise<{ pair: string }>; searchParams: Promise<{ elo?: string }> };
const { n, pct } = fmt("en");

async function load(props: Props) {
  const ids = parsePair((await props.params).pair);
  if (!ids) return null;
  const [a, b] = ids.map((id) => championById(id)!);
  const elo = parseElo((await props.searchParams).elo);
  // The page exists and its lane is fixed from every game; the numbers shown come from the chosen rank.
  const [all, ma, mb, master] = await Promise.all([loadMatchups(a.id, "all"), loadMatchups(a.id, elo), loadMatchups(b.id, elo), loadMatchups(a.id, DEFAULT_ELO)]);
  const duel = all && duelOf(all, b.id);
  if (!all || !ma || !duel || duel.d.g < MIN_DUEL) return null;
  const d = ma.roles[duel.role]?.[b.id] ?? null;
  return { a, b, m: ma, elo, role: duel.role, d, back: mb?.roles[duel.role]?.[a.id] ?? null, backAll: all && (await loadMatchups(b.id, "all"))?.roles[duel.role]?.[a.id],
    indexed: (master?.roles[duel.role]?.[b.id]?.g ?? 0) >= MIN_DUEL_INDEX };
}

const verdict = (wr: number) => (wr >= 0.52 ? "favoured" : wr <= 0.48 ? "hard" : "even");

type X = NonNullable<Awaited<ReturnType<typeof load>>>;
/** Below this many games the text says the sample is small: a trend, not a verdict. */
const SMALL = 50;
/** The role as people say it in a sentence: "in the jungle", "in mid lane". */
const IN_ROLE: Record<string, string> = { TOP: "top lane", JUNGLE: "the jungle", MIDDLE: "mid lane", BOTTOM: "bot lane", UTILITY: "the support role" };

/** First sentence: who wins, by how much, over how many games. It must answer "who wins A vs B" on its own. */
function verdictLine(x: X) {
  const patch = riotPatch(x.m.patch), role = IN_ROLE[x.role];
  if (!x.d) return `No ${rankGames(x.elo).replace(" games", "")} game of ${x.a.name} against ${x.b.name} in ${role} on patch ${patch} yet: pick a wider rank.`;
  const wr = x.d.w / x.d.g, v = verdict(wr), of = `${pct(wr)} of ${n(x.d.g)} ${rankGames(x.elo)} against ${x.b.name} on patch ${patch}`;
  const head = v === "favoured" ? `${x.a.name} beats ${x.b.name} in ${role}: ${x.a.name} wins ${of}.`
    : v === "hard" ? `${x.b.name} beats ${x.a.name} in ${role}: ${x.a.name} wins only ${of}.`
    : `${x.a.name} vs ${x.b.name} is an even matchup in ${role}: ${x.a.name} wins ${of}.`;
  return head + (x.d.g < SMALL ? " That is a small sample, so read it as a trend." : "");
}

/** Who is stronger when, from both champions' sheets, and what that means for the champion played. */
function tempoLine(x: X) {
  const sa = sheet(x.a.id), sb = sheet(x.b.id);
  if (!sa || !sb) return "";
  const early = sb.early - sa.early, late = sa.scaling - sb.scaling;
  if (early > 0 && late > 0) return `${x.b.name} is stronger early and ${x.a.name} scales better, so ${x.a.name} should avoid early fights and play for the game after two items.`;
  if (early < 0 && late < 0) return `${x.a.name} is stronger early and ${x.b.name} scales better, so ${x.a.name} should press the advantage before ${x.b.name} completes items.`;
  if (early > 0) return `${x.b.name} is stronger early (${sb.danger.toLowerCase()}, ${sb.when}), so ${x.a.name} should play safe until the first items.`;
  if (early < 0) return `${x.a.name} is stronger early, so the first levels are the time to take the lead.`;
  return late > 0 ? `${x.a.name} scales better, so a slow game favours ${x.a.name}.` : late < 0 ? `${x.b.name} scales better, so ${x.a.name} should end the game early.` : "";
}

/** The runes and items Master+ players use in this matchup (the build's own sample). */
async function buildFacts(x: X) {
  const [build, runes] = await Promise.all([loadBuild(x.a.id), loadRunes(x.a.id)]);
  const r = build?.roles[x.role], rr = runes?.roles[x.role];
  const vs = rr?.vs[x.b.id], ks = vs?.[0] ?? rr?.keystones[0];
  const ksGames = vs ? vs.reduce((t, k) => t + k[1], 0) : rr?.games ?? 0;
  const core = r?.core[0]?.items.map((i) => item(i)?.name).filter(Boolean) ?? [];
  const boots = r?.boots[0] && item(r.boots[0].item)?.name;
  return {
    keystone: ks && { name: rune(ks[0])?.name ?? "", share: ks[1] / Math.max(1, ksGames), games: ksGames, wr: ks[2] / ks[1], vsFoe: !!vs },
    core, boots,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await load(props);
  if (!x) return {};
  return {
    title: { absolute: `${x.a.name} vs ${x.b.name} ${ROLE_LABEL[x.role]}: Win Rate, Build, Runes & Tips (${riotPatch(x.m.patch)})` },
    description: snippet([verdictLine(x), `Best runes, build and how to beat ${x.b.name} as ${x.a.name}.`]),
    alternates: { canonical: `/matchup/${pairSlug(x.a.id, x.b.id)}` },
    // Small samples are served for players but kept out of the index: a few dozen games is not an answer.
    // Indexed on the default view only: a small Master+ sample is served for players but kept out of the index.
    ...((!x.indexed || x.elo !== DEFAULT_ELO) && { robots: { index: false, follow: true } }),
  };
}

export default async function MatchupPage(props: Props) {
  const x = await load(props);
  if (!x) notFound();
  const { a, b, m, role, d, back, elo, backAll } = x;
  const wr = d ? d.w / d.g : 0.5, v = verdict(wr), slug = pairSlug(a.id, b.id), rank = ELOS[elo].label;
  const eloQ = elo === DEFAULT_ELO ? "" : `?elo=${elo}`;
  const facts = await buildFacts(x), sb = sheet(b.id), roleName = ROLE_LABEL[role];
  const [all, mst] = await Promise.all([loadMatchups(a.id, "all"), loadMatchups(a.id, "master")]);
  const counts = { master: mst?.roles[role]?.[b.id]?.g ?? 0, all: all?.roles[role]?.[b.id]?.g ?? 0 };
  const buildText = [facts.keystone && `${facts.keystone.name} (${pct(facts.keystone.share, 0)} of ${n(facts.keystone.games)} Master+ games${facts.keystone.vsFoe ? ` against ${b.name}` : ""})`,
    facts.core.length > 0 && `${facts.core.join(", ")}${facts.boots ? ` with ${facts.boots}` : ""}`].filter(Boolean);
  const faq = [
    { q: `Who wins, ${a.name} or ${b.name}?`, a: verdictLine(x) },
    { q: `Is ${a.name} good against ${b.name}?`, a: d ? `${v === "favoured" ? "Yes" : v === "hard" ? "No" : "It is even"}: ${a.name} wins ${pct(wr)} of ${n(d.g)} ${rankGames(elo)} against ${b.name} in ${IN_ROLE[role]}. ${tempoLine(x)}`.trim() : verdictLine(x) },
    ...(sb ? [{ q: `How to beat ${b.name} as ${a.name}?`, a: `${b.name} is ${/^[aeiou]/i.test(sb.kind) ? "an" : "a"} ${sb.kind.toLowerCase()}: watch for ${sb.danger.toLowerCase()} ${sb.when}. ${sb.notes[1] ?? ""}`.replace(/\s+/g, " ").trim() }] : []),
    ...(facts.keystone ? [{ q: `Best runes for ${a.name} vs ${b.name}?`, a: `${facts.keystone.name}: ${pct(facts.keystone.share, 0)} of ${n(facts.keystone.games)} Master+ ${a.name} ${roleName} games${facts.keystone.vsFoe ? ` against ${b.name}` : ""} take it, with a ${pct(facts.keystone.wr)} win rate.` }] : []),
    ...(facts.core.length ? [{ q: `Best build for ${a.name} vs ${b.name}?`, a: `${a.name}'s most played core in Master+ ${roleName}: ${facts.core.join(", ")}${facts.boots ? `, with ${facts.boots}` : ""}. The full build against ${b.name} is on this page.` }] : []),
    ...(back ? [{ q: `Does ${b.name} counter ${a.name}?`, a: `${b.name} wins ${pct(back.w / back.g)} of ${n(back.g)} ${rankGames(elo)} against ${a.name} in ${IN_ROLE[role]}: ${back.w / back.g >= 0.52 ? `yes, ${b.name} counters ${a.name}` : back.w / back.g <= 0.48 ? `no, ${a.name} has the edge` : "neither counters the other"}.` }] : []),
    { q: `How many games is ${a.name} vs ${b.name} based on?`, a: `${n(counts.master)} Master+ games and ${n(counts.all)} games across every rank on patch${Object.keys(m.patches).length > 1 ? "es" : ""} ${Object.keys(m.patches).map(riotPatch).join(" and ")}, ranked Solo/Duo, read through the Riot Games API. The rank filter at the top switches every number on the page.` },
  ];
  const tone = v === "favoured" ? "text-ally" : v === "hard" ? "text-enemy" : "text-ink";
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-6 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Counters", "/counters"], [a.name, `/counters/${a.id}`], [`${a.name} vs ${b.name}`, `/matchup/${slug}`]]),
          { "@type": "WebPage", "@id": `${SITE}/matchup/${slug}`, url: `${SITE}/matchup/${slug}`, name: `${a.name} vs ${b.name}`, dateModified: m.updated, isPartOf: { "@id": `${SITE}/#website` } },
          { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]} />
        <header className="space-y-4">
          <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{a.name} vs {b.name} <span className="text-mute">{roleName}</span></h1>
          <EloFilter elo={elo} href={(q) => `/matchup/${slug}${q ? `?${q}` : ""}`} />
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line lg:grid-cols-5">
            {[
              [`${a.name} win rate`, d ? <span key="wr" className={tone}>{pct(wr)}</span> : "—", rank],
              ["Games", d ? n(d.g) : "0", d && d.g < SMALL ? "small sample" : `${roleName}, ${rank}`],
              ["Patch", riotPatch(m.patch), `Updated ${dayLabel(m.updated)}`],
              [`${a.name} KDA`, d ? `${d.k} / ${d.d} / ${d.a}` : "—", "average"],
              [`${b.name} KDA`, back ? `${back.k} / ${back.d} / ${back.a}` : "—", "average"],
            ].map(([k, val, sub]) => (
              <div key={String(k)} className="bg-night px-4 py-3 last:col-span-2 lg:last:col-span-1">
                <dt className="text-xs text-mute">{k}</dt>
                <dd className="mt-1 font-cond text-xl font-bold">{val}</dd>
                <dd className="text-xs text-mute">{sub}</dd>
              </div>
            ))}
          </dl>
          <div className="space-y-1.5 text-[15px] leading-relaxed text-ink/90">
            <p><strong className="font-semibold text-ink">{verdictLine(x)}</strong> {tempoLine(x)}</p>
            {buildText.length > 0 && <p className="text-mute">In Master+ games, {a.name} players{facts.keystone?.vsFoe ? ` facing ${b.name}` : ""} take {buildText.join(" and build ")}.</p>}
          </div>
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
        </header>
        <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{a.name} build against {b.name}</h2>
        <BuildBody champion={a.id} vs={b.id} roleParam={role} record={d ? { games: d.g, winRate: d.w / d.g } : undefined} />
        <section className="max-w-3xl space-y-4">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{a.name} vs {b.name}: questions</h2>
          {faq.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold text-ink">{f.q}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-mute">{f.a}</p>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
