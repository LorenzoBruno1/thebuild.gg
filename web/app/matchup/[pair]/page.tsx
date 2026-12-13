import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { championById, sheet } from "@/lib/dd";
import { getLang } from "@/lib/lang";
import { bannerSrc } from "@/lib/skins";
import type { Role } from "@/lib/recommend";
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

/** The lane as players say it, for the banner. */
const LANE: Record<Role, string> = { TOP: "Toplane", JUNGLE: "Jungle", MIDDLE: "Midlane", BOTTOM: "Botlane", UTILITY: "Support" };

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
  const { a, b, m, role, d, elo, backAll } = x;
  const slug = pairSlug(a.id, b.id);
  const eloQ = elo === DEFAULT_ELO ? "" : `?elo=${elo}`;
  const { back } = x, fr = (await getLang()) === "fr";
  const sa = sheet(a.id), sb = sheet(b.id), kda = (q: { k: number; d: number; a: number }) => (q.k + q.a) / Math.max(1, q.d), one = (v: number) => v.toFixed(1);
  // The same numbers for both champions; `low`: the smaller one is the better one.
  type Row = { label: string; a: number; b: number; fa: string; fb: string; low?: boolean };
  const rows: Row[] = [
    ...(d ? [{ label: fr ? "Taux de victoire" : "Win rate", a: d.w / d.g, b: 1 - d.w / d.g, fa: pct(d.w / d.g), fb: pct(1 - d.w / d.g) }] : []),
    ...(d && back ? [
      { label: "KDA", a: kda(d), b: kda(back), fa: kda(d).toFixed(2), fb: kda(back).toFixed(2) },
      { label: "Kills", a: d.k, b: back.k, fa: one(d.k), fb: one(back.k) },
      { label: fr ? "Morts" : "Deaths", a: d.d, b: back.d, fa: one(d.d), fb: one(back.d), low: true },
      { label: "Assists", a: d.a, b: back.a, fa: one(d.a), fb: one(back.a) },
    ] : []),
    ...(sa && sb ? [
      { label: fr ? "Début de partie" : "Early game", a: sa.early, b: sb.early, fa: `${sa.early}/5`, fb: `${sb.early}/5` },
      { label: fr ? "Fin de partie" : "Late game", a: sa.scaling, b: sb.scaling, fa: `${sa.scaling}/5`, fb: `${sb.scaling}/5` },
    ] : []),
  ];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-6 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Counters", "/counters"], [a.name, `/counters/${a.id}`], [`${a.name} vs ${b.name}`, `/matchup/${slug}`]]),
          { "@type": "WebPage", "@id": `${SITE}/matchup/${slug}`, url: `${SITE}/matchup/${slug}`, name: `${a.name} vs ${b.name}`, dateModified: m.updated, isPartOf: { "@id": `${SITE}/#website` } }]} />
        {/* The banner: both splash arts side by side, the pair as the page's title over them, then the one-sentence answer a search engine quotes. */}
        <header className="card rise vs mh">
          <div aria-hidden className="vs-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={bannerSrc(a.id)} alt="" className="vs-img is-me" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={bannerSrc(b.id)} alt="" className="vs-img is-foe" />
            <span className="mh-shade" />
          </div>
          <h1 className="mh-title"><span>{a.name} <i>vs</i> {b.name}</span><small>{LANE[role]} · Patch {riotPatch(m.patch)}</small></h1>
          <p className="mh-lead">{answer(x)}</p>
        </header>
        {/* The face-off: each champion's tall loading-screen art on its side, and between them the same numbers for both, the better one lit. */}
        <section className="card rise md" style={{ "--i": 1 } as React.CSSProperties} aria-label={`${a.name} vs ${b.name}`}>
          {[a, b].map((c, k) => (
            <Link key={c.id} href={`/build/${c.id}`} className={`md-art ${k ? "is-foe" : "is-me"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/dd/loading/${c.id}.webp`} alt={c.name} width={308} height={560} />
              <span>{c.name}</span>
            </Link>
          ))}
          <div className="md-mid">
            <h2 className="md-h">{fr ? "Qui s'en sort le mieux" : "Who comes out ahead"}</h2>
            {rows.length > 0 ? (
              <ul className="md-rows">
                {rows.map((r) => {
                  const up = r.a === r.b ? 0 : (r.a > r.b) !== !!r.low ? 1 : -1, sum = r.a + r.b || 1, share = r.low ? r.b / sum : r.a / sum;
                  return (
                    <li key={r.label} className={up > 0 ? "me-up" : up < 0 ? "foe-up" : ""}>
                      <b>{r.fa}</b><em>{r.label}</em><b>{r.fb}</b>
                      <span aria-hidden><i style={{ width: `${Math.round(share * 100)}%` }} /></span>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="md-none">{fr ? "Pas encore de parties à ce rang : choisis un rang plus large." : "No games at this rank yet: pick a wider rank."}</p>}
            <p className="md-foot">{d ? `${n(d.g)} ${fr ? "parties" : "games"} · ${ELOS[elo].label}` : ELOS[elo].label}</p>
            <EloFilter elo={elo} href={(q) => `/matchup/${slug}${q ? `?${q}` : ""}`} />
          </div>
        </section>
        <h2 className="sr-only">{a.name} build against {b.name}</h2>
        <BuildBody champion={a.id} vs={b.id} roleParam={role} record={d ? { games: d.g, winRate: d.w / d.g } : undefined} noHero />
        {/* The links to the neighbouring pages close the page. */}
        <footer className="space-y-4 border-t border-white/10 pt-6">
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
