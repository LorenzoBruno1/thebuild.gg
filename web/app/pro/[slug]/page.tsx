import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { ItemIcon } from "@/components/BuildView";
import { dayLabel } from "@/components/ChampionNav";
import { championById, item, rune } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { ROLE_LABEL } from "@/lib/matchups";
import { loadPro, type Pro } from "@/lib/pro";
import { JsonLd, SITE, author, breadcrumb, riotPatch, snippet, type QA } from "@/lib/seo";
import { Faq } from "@/components/Faq";
import { Byline } from "@/components/Byline";

type Props = { params: Promise<{ slug: string }> };
const { n, pct } = fmt("en");
const champ = (id: string) => championById(id)?.name ?? id;
const role = (p: Pro) => (p.role ? ROLE_LABEL[p.role] : null);

function answer(p: Pro) {
  const pool = p.champions.slice(0, 3).map((c) => `${champ(c.champion)} (${n(c.games)} games, ${pct(c.wins / c.games, 0)} won)`).join(", ");
  return `${p.name}${p.team ? ` (${p.team}${role(p) ? `, ${role(p)}` : ""})` : ""} played ${n(p.games)} ranked solo queue games on patch ${p.patches.map(riotPatch).join(" and ")}, winning ${pct(p.wins / p.games)}. Most played: ${pool}. Last game: ${dayLabel(p.lastGame)}.`;
}

/** Most frequent values first, with their counts. */
const tally = <T,>(xs: T[]) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<T, number>())].sort((a, b) => b[1] - a[1]);

/** Questions answered from the pro's own file: pool, win rate, team, and the runes and items of the recent games on the main champion. */
function faq(p: Pro): QA[] {
  const patch = p.patches.map(riotPatch).join(" and "), main = p.champions[0];
  const out: QA[] = [
    { q: `What champions does ${p.name} play?`, a: `In ${n(p.games)} ranked solo queue games on patch ${patch}, ${p.name} played ${p.champions.slice(0, 5).map((c) => `${champ(c.champion)} (${n(c.games)} games)`).join(", ")} the most.` },
    { q: `What is ${p.name}'s win rate?`, a: `${p.name} won ${n(p.wins)} of ${n(p.games)} ranked solo queue games on patch ${patch}, a ${pct(p.wins / p.games)} win rate.` },
  ];
  if (p.team) out.push({ q: `What team is ${p.name} on?`, a: `${p.name} plays for ${p.team}${role(p) ? ` as ${role(p)}` : ""}.` });
  const games = main ? p.recent.filter((g) => g.champion === main.champion) : [];
  const [ks] = tally(games.map((g) => g.keystone).filter((k) => rune(k)));
  // Completed items only: boots and components (under 2000 gold) would crowd the list.
  const items = tally(games.flatMap((g) => g.items.filter((i) => (item(i)?.gold ?? 0) >= 2000))).slice(0, 3).map(([i]) => item(i)!.name);
  if (ks && items.length) out.push({ q: `What runes and items does ${p.name} build on ${champ(main.champion)}?`,
    a: `In ${p.name}'s last ${n(games.length)} solo queue ${games.length > 1 ? "games" : "game"} on ${champ(main.champion)}, the keystone was ${rune(ks[0])!.name} in ${ks[1]} of them and the most built items were ${items.join(", ")}.` });
  return out;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await loadPro((await params).slug);
  if (!p) return {};
  const top = p.champions[0] ? champ(p.champions[0].champion) : "";
  const title = `${p.name} Build: Champions, Runes & Items`;
  return {
    title: { absolute: top && title.length + top.length + 3 <= 60 ? `${title} (${top})` : title },
    description: snippet([`${p.name}${p.team ? ` (${p.team})` : ""} in solo queue: ${n(p.games)} games on patch ${p.patches.map(riotPatch).join(" and ")}, ${pct(p.wins / p.games, 0)} won.`,
      `Plays ${p.champions.slice(0, 3).map((c) => champ(c.champion)).join(", ")}.`, "Runes and items of every recent game."], 155),
    alternates: { canonical: `/pro/${p.slug}` },
  };
}

export default async function ProPage({ params }: Props) {
  const p = await loadPro((await params).slug);
  if (!p) notFound();
  const questions = faq(p);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-8 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Pro builds", "/pro"], [p.name, `/pro/${p.slug}`]]),
          { "@type": "ProfilePage", "@id": `${SITE}/pro/${p.slug}`, url: `${SITE}/pro/${p.slug}`, dateModified: p.updated, author,
            mainEntity: { "@type": "Person", name: p.name, ...(p.team && { memberOf: { "@type": "SportsTeam", name: p.team } }) } }]} />
        <header className="flex items-center gap-4">
          {p.champions[0] && <Icon kind="champion" id={p.champions[0].champion} alt="" size={64} className="ring-1 ring-white/15" />}
          <div>
            <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{p.name} builds</h1>
            <p className="mt-1 text-sm text-mute">{[p.team, role(p), p.region, `${n(p.games)} solo queue games`, `Updated ${dayLabel(p.updated)}`].filter(Boolean).join(" · ")}</p>
          </div>
        </header>
        <p className="max-w-3xl text-[15px] leading-relaxed text-ink/90">{answer(p)}</p>
        <Byline updated={p.updated} />

        <section className="space-y-3">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Champion pool</h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {p.champions.slice(0, 8).map((c) => (
              <li key={c.champion}>
                <Link href={`/build/${c.champion}`} className="flex items-center gap-3 bg-night px-3 py-2.5 ring-1 ring-line hover:ring-label">
                  <Icon kind="champion" id={c.champion} alt="" size={36} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{champ(c.champion)}</span>
                    <span className="text-xs text-mute">{c.k} / {c.d} / {c.a}</span></span>
                  <span className="text-right text-xs text-mute"><span className={`block text-sm font-semibold ${c.wins / c.games >= 0.5 ? "text-ally" : "text-enemy"}`}>{pct(c.wins / c.games, 0)}</span>{n(c.games)} games</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Last games</h2>
          <ol className="divide-y divide-line/60 bg-night ring-1 ring-line">
            {p.recent.map((g) => (
              <li key={g.match} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
                <span className={`w-10 text-xs font-bold uppercase ${g.win ? "text-ally" : "text-enemy"}`}>{g.win ? "Win" : "Loss"}</span>
                <Link href={`/build/${g.champion}`} className="flex w-44 items-center gap-2 font-semibold hover:text-label">
                  <Icon kind="champion" id={g.champion} alt="" size={32} />{champ(g.champion)}
                </Link>
                <span className="w-28 text-sm text-mute">{g.vs ? <>vs <Link href={`/counters/${g.vs}`} className="hover:text-ink">{champ(g.vs)}</Link></> : "No lane opponent"}</span>
                <span className="w-20 text-sm">{g.k} / {g.d} / {g.a}</span>
                <Icon link kind="rune" id={g.keystone} alt={rune(g.keystone)?.name ?? ""} size={26} className="!rounded-full !bg-transparent" />
                <span className="flex gap-1">{g.items.filter((i) => item(i)).map((i, k) => <ItemIcon key={k} id={i} size={26} />)}</span>
                <span className="ml-auto text-xs text-mute">{dayLabel(new Date(g.at).toISOString().slice(0, 10))}</span>
              </li>
            ))}
          </ol>
        </section>

        <Faq title={`${p.name}: questions`} items={questions} />
      </main>
    </>
  );
}
