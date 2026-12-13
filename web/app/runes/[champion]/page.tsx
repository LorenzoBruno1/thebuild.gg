import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { ChampionNav, dayLabel } from "@/components/ChampionNav";
import { championById, loadBuild, rune, shard, spell } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { ROLE_LABEL } from "@/lib/matchups";
import type { Role, RoleBuild } from "@/lib/recommend";
import { JsonLd, SITE, breadcrumb, riotPatch, snippet } from "@/lib/seo";

type Props = { params: Promise<{ champion: string }>; searchParams: Promise<{ role?: string }> };
type Page = RoleBuild["runes"][number];
const { n, pct } = fmt("en");
const name = (id: number) => rune(id)?.name ?? String(id);

async function load(props: Props) {
  const c = championById((await props.params).champion);
  const build = c && (await loadBuild(c.id));
  if (!c || !build) return null;
  const roles = (Object.keys(build.roles) as Role[]).filter((r) => build.roles[r]!.runes.length).sort((a, b) => build.roles[b]!.games - build.roles[a]!.games);
  const asked = (await props.searchParams).role?.toUpperCase() as Role | undefined;
  const role = asked && roles.includes(asked) ? asked : roles[0];
  return role ? { c, build, roles, role, r: build.roles[role]! } : null;
}

/** "Lethal Tempo with Presence of Mind, Legend: Bloodline, Cut Down, and Inspiration (Magical Footwear, Biscuit Delivery)". */
const spoken = (p: Page) => `${name(p.keystone)} with ${p.perks.map(name).join(", ")}, and ${name(p.secondary)} (${p.perks2.map(name).join(", ")})`;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await load(props);
  if (!x) return {};
  const p = x.r.runes[0], patch = riotPatch(x.build.patch);
  return {
    title: { absolute: `${x.c.name} Runes ${patch}: Best Runes & Shards (${ROLE_LABEL[x.role]})` },
    description: snippet([`Best ${x.c.name} ${ROLE_LABEL[x.role]} runes ${patch}: ${name(p.keystone)}, ${p.perks.map(name).join(", ")} + ${name(p.secondary)}.`,
      `${pct(p.winRate)} win rate over ${n(p.games)} high-elo games.`, "Shards and summoner spells included."]),
    alternates: { canonical: `/runes/${x.c.id}` },
  };
}

export default async function RunesPage(props: Props) {
  const x = await load(props);
  if (!x) notFound();
  const { c, build, roles, role, r } = x;
  const patch = riotPatch(build.patch), best = r.runes[0];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-8 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Champions", "/build"], [c.name, `/build/${c.id}`], ["Runes", `/runes/${c.id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/runes/${c.id}`, url: `${SITE}/runes/${c.id}`, name: `${c.name} runes`, ...(build.updated && { dateModified: build.updated }), isPartOf: { "@id": `${SITE}/#website` } }]} />
        <ChampionNav id={c.id} name={c.name} tab="runes" title={`${c.name} runes`}
          facts={`${ROLE_LABEL[role]} · Patch ${patch} · ${n(r.games)} high-elo games${build.updated ? ` · Updated ${dayLabel(build.updated)}` : ""}`} />

        {roles.length > 1 && (
          <nav aria-label="Role" className="flex flex-wrap gap-1">
            {roles.map((x) => (
              <Link key={x} href={x === roles[0] ? `/runes/${c.id}` : `/runes/${c.id}?role=${x.toLowerCase()}`} aria-current={x === role ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${x === role ? "bg-white/10 text-ink ring-label" : "text-mute ring-line hover:text-ink"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/position/${x}.svg`} alt="" width={14} height={14} className="size-3.5" />{ROLE_LABEL[x]}
              </Link>
            ))}
          </nav>
        )}

        <p className="max-w-3xl text-[15px] leading-relaxed text-ink/90">
          The best {c.name} {ROLE_LABEL[role]} runes on patch {patch} are {spoken(best)}, with {best.shards.map((s) => shard(s)).join(", ")}: {pct(best.winRate)} win rate over {n(best.games)} high-elo games, picked in {pct(best.share, 0)} of them.
        </p>

        <div className="grid gap-5 lg:grid-cols-2">
          {r.runes.slice(0, 4).map((p, i) => <RunePage key={i} p={p} rank={i + 1} />)}
        </div>

        {r.spells.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{c.name} summoner spells</h2>
            <ul className="flex flex-wrap gap-3">
              {r.spells.slice(0, 3).map((s, i) => (
                <li key={i} className="flex items-center gap-3 bg-night px-4 py-3 ring-1 ring-line">
                  {s.spells.map((id) => <Icon key={id} kind="spell" id={spell(id)?.id ?? id} alt={spell(id)?.name ?? ""} size={32} />)}
                  <span className="text-sm"><span className="font-semibold">{s.spells.map((id) => spell(id)?.name).join(" + ")}</span>
                    <span className="block text-xs text-mute">{pct(s.winRate)} · {n(s.games)} games</span></span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="text-sm"><Link href={`/build/${c.id}`} className="text-label hover:underline">{c.name} items and skill order →</Link></p>
      </main>
    </>
  );
}

function RunePage({ p, rank }: { p: Page; rank: number }) {
  const Row = ({ ids, big }: { ids: number[]; big?: boolean }) => (
    <span className="flex flex-wrap items-center gap-2">
      {ids.map((id) => <span key={id} className="flex items-center gap-1.5 text-sm"><Icon kind="rune" id={id} alt="" size={big ? 40 : 28} className="!rounded-full !bg-transparent" />{name(id)}</span>)}
    </span>
  );
  return (
    <section className="space-y-4 bg-night p-4 ring-1 ring-line">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-cond text-lg font-bold uppercase tracking-[0.04em]">{rank === 1 ? "Most played" : `Option ${rank}`}: {name(p.keystone)}</h2>
        <span className="shrink-0 text-sm"><span className={`font-semibold ${p.winRate >= 0.52 ? "text-ally" : p.winRate < 0.48 ? "text-enemy" : ""}`}>{pct(p.winRate)}</span> <span className="text-mute">· {n(p.games)} games · {pct(p.share, 0)}</span></span>
      </div>
      <div className="space-y-2"><p className="text-xs font-semibold uppercase text-mute">{name(p.primary)}</p><Row ids={[p.keystone]} big /><Row ids={p.perks} /></div>
      <div className="space-y-2"><p className="text-xs font-semibold uppercase text-mute">{name(p.secondary)}</p><Row ids={p.perks2} /></div>
      <div className="flex flex-wrap gap-3">
        {p.shards.map((s, i) => (
          <span key={i} className="flex items-center gap-1.5 text-sm text-mute">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/dd/shard/${s}.png`} alt="" width={20} height={20} className="size-5" />{shard(s)}
          </span>
        ))}
      </div>
    </section>
  );
}
