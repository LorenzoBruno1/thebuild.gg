import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { dayLabel } from "@/components/ChampionNav";
import { championById } from "@/lib/dd";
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

/** The quotable answer: who wins the lane, by how much, over how many games. */
function answer(x: NonNullable<Awaited<ReturnType<typeof load>>>) {
  const patch = riotPatch(x.m.patch), rank = ELOS[x.elo].label;
  if (!x.d) return `No ${rank} ${ROLE_LABEL[x.role]} game of ${x.a.name} against ${x.b.name} on patch ${patch} yet: pick a wider rank.`;
  const wr = x.d.w / x.d.g, v = verdict(wr);
  const call = v === "favoured" ? `${x.a.name} is favoured` : v === "hard" ? `${x.b.name} is favoured` : "the matchup is even";
  return `In ${rankGames(x.elo)} on patch ${patch}, ${x.a.name} wins ${pct(wr)} of ${n(x.d.g)} ${ROLE_LABEL[x.role]} games against ${x.b.name}: ${call}. `
    + `${x.a.name} averages ${x.d.k} / ${x.d.d} / ${x.d.a}` + (x.back ? ` against ${x.b.name}'s ${x.back.k} / ${x.back.d} / ${x.back.a}.` : ".");
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await load(props);
  if (!x) return {};
  return {
    title: { absolute: `${x.a.name} vs ${x.b.name}: Build, Runes & Win Rate (${ROLE_LABEL[x.role]}, ${riotPatch(x.m.patch)})` },
    description: snippet([x.d ? `${x.a.name} vs ${x.b.name} (${ROLE_LABEL[x.role]}, ${riotPatch(x.m.patch)}): ${x.a.name} wins ${pct(x.d.w / x.d.g)} of ${n(x.d.g)} ${ELOS[x.elo].label} games.` : `${x.a.name} vs ${x.b.name} (${ROLE_LABEL[x.role]}).`,
      x.d ? `${x.a.name} KDA ${x.d.k} / ${x.d.d} / ${x.d.a}.` : "", `The build, runes and items for this lane.`]),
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
  const tone = v === "favoured" ? "text-ally" : v === "hard" ? "text-enemy" : "text-ink";
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-6 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Counters", "/counters"], [a.name, `/counters/${a.id}`], [`${a.name} vs ${b.name}`, `/matchup/${slug}`]]),
          { "@type": "WebPage", "@id": `${SITE}/matchup/${slug}`, url: `${SITE}/matchup/${slug}`, name: `${a.name} vs ${b.name}`, dateModified: m.updated, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <header className="space-y-4">
          <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{a.name} vs {b.name}</h1>
          <EloFilter elo={elo} href={(q) => `/matchup/${slug}${q ? `?${q}` : ""}`} />
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line lg:grid-cols-5">
            {[
              [`${a.name} win rate`, d ? <span key="wr" className={tone}>{pct(wr)}</span> : "—", rank],
              ["Games", d ? n(d.g) : "0", `${ROLE_LABEL[role]} lane`],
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
          <p className="text-[15px] leading-relaxed text-ink/90">{answer(x)}</p>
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
      </main>
    </>
  );
}
