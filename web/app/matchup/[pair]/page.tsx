import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { dayLabel } from "@/components/ChampionNav";
import { championById } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { MIN_DUEL, MIN_DUEL_INDEX, ROLE_LABEL, duelOf, loadMatchups, pairSlug, parsePair } from "@/lib/matchups";
import { JsonLd, SITE, breadcrumb, riotPatch, snippet } from "@/lib/seo";
import { BuildBody } from "../../build/[champion]/BuildBody";

type Props = { params: Promise<{ pair: string }> };
const { n, pct } = fmt("en");

async function load(props: Props) {
  const ids = parsePair((await props.params).pair);
  if (!ids) return null;
  const [a, b] = ids.map((id) => championById(id)!);
  const [ma, mb] = await Promise.all([loadMatchups(a.id), loadMatchups(b.id)]);
  const duel = ma && duelOf(ma, b.id);
  if (!ma || !duel || duel.d.g < MIN_DUEL) return null;
  return { a, b, m: ma, role: duel.role, d: duel.d, back: mb?.roles[duel.role]?.[a.id] ?? null };
}

const verdict = (wr: number) => (wr >= 0.52 ? "favoured" : wr <= 0.48 ? "hard" : "even");

/** The quotable answer: who wins the lane, by how much, over how many games. */
function answer(x: NonNullable<Awaited<ReturnType<typeof load>>>) {
  const wr = x.d.w / x.d.g, patch = riotPatch(x.m.patch), v = verdict(wr);
  const call = v === "favoured" ? `${x.a.name} is favoured` : v === "hard" ? `${x.b.name} is favoured` : "the matchup is even";
  return `Across all ranks, ${x.a.name} wins ${pct(wr)} of ${n(x.d.g)} ranked ${ROLE_LABEL[x.role]} games against ${x.b.name} on patch ${patch}: ${call}. `
    + `${x.a.name} averages ${x.d.k} / ${x.d.d} / ${x.d.a}` + (x.back ? ` against ${x.b.name}'s ${x.back.k} / ${x.back.d} / ${x.back.a}.` : ".");
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await load(props);
  if (!x) return {};
  return {
    title: { absolute: `${x.a.name} vs ${x.b.name}: Build, Runes & Win Rate (${ROLE_LABEL[x.role]}, ${riotPatch(x.m.patch)})` },
    description: snippet([`${x.a.name} vs ${x.b.name} (${ROLE_LABEL[x.role]}, ${riotPatch(x.m.patch)}): ${x.a.name} wins ${pct(x.d.w / x.d.g)} of ${n(x.d.g)} games, all ranks.`,
      `${x.a.name} KDA ${x.d.k} / ${x.d.d} / ${x.d.a}.`, `The build, runes and items for this lane.`]),
    alternates: { canonical: `/matchup/${pairSlug(x.a.id, x.b.id)}` },
    // Small samples are served for players but kept out of the index: a few dozen games is not an answer.
    ...(x.d.g < MIN_DUEL_INDEX && { robots: { index: false, follow: true } }),
  };
}

export default async function MatchupPage(props: Props) {
  const x = await load(props);
  if (!x) notFound();
  const { a, b, m, role, d, back } = x;
  const wr = d.w / d.g, v = verdict(wr), slug = pairSlug(a.id, b.id);
  const tone = v === "favoured" ? "text-ally" : v === "hard" ? "text-enemy" : "text-ink";
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-6 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Counters", "/counters"], [a.name, `/counters/${a.id}`], [`${a.name} vs ${b.name}`, `/matchup/${slug}`]]),
          { "@type": "WebPage", "@id": `${SITE}/matchup/${slug}`, url: `${SITE}/matchup/${slug}`, name: `${a.name} vs ${b.name}`, dateModified: m.updated, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <header className="space-y-4">
          <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{a.name} vs {b.name}</h1>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line lg:grid-cols-5">
            {[
              [`${a.name} win rate`, <span key="wr" className={tone}>{pct(wr)}</span>, "all ranks"],
              ["Games", n(d.g), `${ROLE_LABEL[role]} lane`],
              ["Patch", riotPatch(m.patch), `Updated ${dayLabel(m.updated)}`],
              [`${a.name} KDA`, `${d.k} / ${d.d} / ${d.a}`, "average"],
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
              back && back.g >= MIN_DUEL && [`/matchup/${pairSlug(b.id, a.id)}`, b.id, `${b.name} vs ${a.name}`],
              [`/counters/${a.id}`, a.id, `All ${a.name} counters`],
              [`/counters/${b.id}`, b.id, `All ${b.name} counters`],
            ].filter((l): l is string[] => !!l).map(([href, id, label]) => (
              <Link key={href} href={href} className="inline-flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3.5 font-medium text-ink ring-1 ring-white/10 transition hover:bg-white/10 hover:ring-label/50">
                <Icon kind="champion" id={id} alt="" size={24} className="rounded-full" />
                {label}
                <span aria-hidden className="text-label">→</span>
              </Link>
            ))}
          </nav>
        </header>
        <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{a.name} build against {b.name}, high elo</h2>
        <BuildBody champion={a.id} vs={b.id} roleParam={role} />
      </main>
    </>
  );
}
