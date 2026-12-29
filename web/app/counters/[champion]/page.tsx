import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Byline } from "@/components/Byline";
import { Icon } from "@/components/Icon";
import { ChampionNav, dayLabel } from "@/components/ChampionNav";
import { championById } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { ELOS, MIN_COUNTER, MIN_DUEL, ROLE_LABEL, counterList, loadMatchups, pairSlug, parseElo, rankGames, rolesByGames, type Matchups } from "@/lib/matchups";
import { EloFilter } from "@/components/EloFilter";
import { CounterArena } from "@/components/CounterArena";
import { getLang } from "@/lib/lang";
import type { Role } from "@/lib/recommend";
import { JsonLd, SITE, breadcrumb, riotPatch, author } from "@/lib/seo";

type Props = { params: Promise<{ champion: string }>; searchParams: Promise<{ role?: string; elo?: string }> };
const { n, pct } = fmt("en");

async function load(props: Props) {
  const { champion } = await props.params;
  const c = championById(champion);
  const sp = await props.searchParams, elo = parseElo(sp.elo);
  const m = c && (await loadMatchups(c.id, elo));
  const all = c && (await loadMatchups(c.id, "all"));
  if (!c || !m || !all) return null;
  const roles = rolesByGames(m).filter((r) => counterList(m, r).length >= 3);
  const asked = sp.role?.toUpperCase() as Role | undefined;
  const role = asked && roles.includes(asked) ? asked : roles[0];
  return role ? { c, m, all, elo, roles, role, list: counterList(m, role) } : null;
}

const lane = (m: Matchups, role: Role) => Object.values(m.roles[role] ?? {}).reduce((a, d) => a + d.g, 0);
const names = (l: { name: string; wr: number; g: number }[]) => l.map((x) => `${x.name} (${pct(x.wr)} over ${n(x.g)} games)`).join(", ");

/** The quotable answer: hardest and easiest lane opponents, with scope and sample in the sentence. */
function answer(name: string, role: Role, patch: string, list: ReturnType<typeof counterList>, rank: string) {
  const hard = list.slice(0, 3), easy = list.slice(-3).reverse();
  return [`In ${rank} on patch ${patch}, the hardest lane opponents for ${name} ${ROLE_LABEL[role]} are ${names(hard)}.`,
    `${name} does best against ${names(easy)}.`];
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await load(props);
  if (!x) return {};
  const patch = riotPatch(x.m.patch), top = x.list.slice(0, 3).map((c) => c.name).join(", ");
  return {
    title: { absolute: `${x.c.name} Counters ${patch}: Who Counters ${x.c.name} (${ROLE_LABEL[x.role]})` },
    description: `${top} counter ${x.c.name} ${ROLE_LABEL[x.role]} hardest on patch ${patch}, from ${n(lane(x.m, x.role))} ${ELOS[x.elo].label} games. Win rate, games and KDA for every lane matchup.`,
    alternates: { canonical: `/counters/${x.c.id}` },
    ...(x.elo !== "master" && { robots: { index: false, follow: true } }),
  };
}

export default async function CountersPage(props: Props) {
  const x = await load(props);
  if (!x) notFound();
  const { c, m, all, elo, roles, role, list } = x;
  const patch = riotPatch(m.patch), rank = ELOS[elo].label;
  const [hardText, easyText] = answer(c.name, role, patch, list, rankGames(elo));
  const q = (role2: Role | null, eloQ: string) => { const p = [role2 && role2 !== roles[0] ? `role=${role2.toLowerCase()}` : "", eloQ].filter(Boolean).join("&"); return `/counters/${c.id}${p ? `?${p}` : ""}`; };
  const eloQ = elo === "master" ? "" : `elo=${elo}`;
  const duel = (id: string) => ((all.roles[role]?.[id]?.g ?? 0) >= MIN_DUEL ? `/matchup/${pairSlug(c.id, id)}${eloQ ? `?${eloQ}` : ""}` : null);
  const hard = list.slice(0, 8), easy = list.slice(-8).reverse();
  const faq = [
    { q: `Who counters ${c.name}?`, a: hardText },
    { q: `Who does ${c.name} counter?`, a: easyText },
    { q: "Where do these numbers come from?", a: `Ranked Solo/Duo games on patches ${Object.keys(m.patches).map(riotPatch).join(" and ")}, read through the Riot Games API. The page shows ${rank} games by default (the same games as the ${c.name} build); the rank filter switches to Diamond+, Emerald+, Platinum+ or every rank. Each matchup is ${c.name} against the enemy in the same lane; opponents with fewer than ${MIN_COUNTER} games are left out, and the order weighs small samples toward 50 %.` },
  ];

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-8 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Counters", "/counters"], [c.name, `/counters/${c.id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/counters/${c.id}`, url: `${SITE}/counters/${c.id}`, name: `${c.name} counters`, dateModified: m.updated, author, isPartOf: { "@id": `${SITE}/#website` } },
          { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]} />
        <ChampionNav id={c.id} name={c.name} tab="counters" title={`${c.name} counters`}
          facts={`Patch ${patch} · ${n(lane(m, role))} ${rank} ${ROLE_LABEL[role]} games · Updated ${dayLabel(m.updated)}`} />

        {roles.length > 1 && (
          <nav aria-label="Role" className="flex flex-wrap gap-1">
            {roles.map((r) => (
              <Link key={r} href={q(r, eloQ)} aria-current={r === role ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${r === role ? "bg-white/10 text-ink ring-label" : "text-mute ring-line hover:text-ink"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/position/${r}.svg`} alt="" width={14} height={14} className="size-3.5" />{ROLE_LABEL[r]}
              </Link>
            ))}
          </nav>
        )}

        <EloFilter elo={elo} href={(e) => q(role, e)} />

        {/* Every opponent at a glance: one bubble each, placed by win rate, the ones that beat this champion on the left. */}
        <CounterArena me={{ id: c.id, name: c.name }} list={list} lang={await getLang()} href={(id) => duel(id) ?? `/counters/${id}`} />

        <p className="text-[15px] leading-relaxed text-ink/90">{hardText} {easyText}</p>
        <Byline updated={m.updated} />

        <div className="grid gap-6 lg:grid-cols-2">
          <Column title={`Champions that counter ${c.name}`} tone="enemy" rows={hard} duel={duel} />
          <Column title={`Champions ${c.name} counters`} tone="ally" rows={easy} duel={duel} />
        </div>

        <section className="space-y-3">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Every {ROLE_LABEL[role]} matchup</h2>
          <div className="relative overflow-x-auto bg-night ring-1 ring-line">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead className="text-left text-xs text-mute">
                <tr className="border-b border-line">
                  <th scope="col" className="px-3 py-2.5 font-semibold">Opponent</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">{c.name} win rate</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Games</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">{c.name} KDA</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold"><span className="sr-only">Matchup</span></th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id} className="border-b border-line/60 last:border-0 hover:bg-white/[0.04]">
                    <td className="px-3 py-2">
                      <Link href={`/counters/${o.id}`} className="flex items-center gap-3 font-semibold hover:text-label">
                        <Icon kind="champion" id={o.id} alt="" size={30} className="ring-1 ring-white/10" />{o.name}
                      </Link>
                    </td>
                    <td className={`px-3 py-2 font-semibold ${o.wr >= 0.52 ? "text-ally" : o.wr < 0.48 ? "text-enemy" : "text-ink"}`}>{pct(o.wr)}</td>
                    <td className="px-3 py-2 text-mute">{n(o.g)}</td>
                    <td className="px-3 py-2 text-mute">{o.k} / {o.d} / {o.a}</td>
                    <td className="px-3 py-2 text-right">
                      {duel(o.id) && <Link href={duel(o.id)!} className="text-label hover:underline">{c.name} vs {o.name} →</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="max-w-3xl space-y-4">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{c.name} counters: questions</h2>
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

function Column({ title, tone, rows, duel }: { title: string; tone: "ally" | "enemy"; rows: ReturnType<typeof counterList>; duel: (id: string) => string | null }) {
  return (
    <section className="space-y-3">
      <h2 className={`font-cond text-xl font-bold uppercase tracking-[0.04em] ${tone === "enemy" ? "text-enemy" : "text-ally"}`}>{title}</h2>
      <ol className="divide-y divide-line/60 bg-night ring-1 ring-line">
        {rows.map((o) => (
          <li key={o.id}>
            <Link href={duel(o.id) ?? `/counters/${o.id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/[0.04]">
              <Icon kind="champion" id={o.id} alt="" size={36} className="ring-1 ring-white/10" />
              <span className="min-w-0 flex-1 font-semibold">{o.name}</span>
              <span className={`font-semibold ${tone === "enemy" ? "text-enemy" : "text-ally"}`}>{pct(o.wr)}</span>
              <span className="w-24 text-right text-xs text-mute">{n(o.g)} games</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
