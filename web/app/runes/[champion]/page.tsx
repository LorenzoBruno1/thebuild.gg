import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { ChampionNav, dayLabel } from "@/components/ChampionNav";
import { championById, loadBuild, rune, shard, spell } from "@/lib/dd";
import { fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { MIN_DUEL, ROLE_LABEL, loadMatchups, pairSlug } from "@/lib/matchups";
import { loadProIndex } from "@/lib/pro";
import { TREES } from "@/lib/runeAtlas";
import { RUNE_TREES, SHARD_ROWS } from "@/lib/runeTrees";
import { MIN_RUNE_WR, loadRunes, matchupSwitches, type RoleRunes } from "@/lib/runes";
import type { Role, RoleBuild } from "@/lib/recommend";
import { JsonLd, SITE, breadcrumb, riotPatch, snippet } from "@/lib/seo";

type Props = { params: Promise<{ champion: string }>; searchParams: Promise<{ role?: string; page?: string }> };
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
  if (!role) return null;
  const [stats, m, pros] = await Promise.all([loadRunes(c.id), loadMatchups(c.id, "all"), loadProIndex()]);
  const r = build.roles[role]!;
  const page = Math.min(Math.max(Number((await props.searchParams).page) || 1, 1), Math.min(r.runes.length, 4)) - 1;
  return { c, build, roles, role, page, lang: await getLang(), r, s: stats?.roles[role] ?? null, duels: m?.roles[role] ?? {}, pros: pros.pros };
}

const wrClass = (w: number, g: number) => (g < MIN_RUNE_WR ? "text-mute" : w >= 0.52 ? "text-ally" : w < 0.48 ? "text-enemy" : "text-ink");

/** The questions people type, answered from the numbers on the page. */
function questions(champ: string, role: string, patch: string, s: RoleRunes) {
  const [k1, k2] = s.keystones, tree = s.trees[0], pros = s.pros?.keystones[0];
  const off = s.keystones.find((k) => k[0] !== k1[0]) ? k2 : null;
  return [
    { q: `What is the best keystone for ${champ} ${role}?`, a: `${name(k1[0])}: picked in ${pct(k1[1] / s.games, 0)} of ${n(s.games)} high-elo ${champ} ${role} games on patch ${patch}, with a ${pct(k1[2] / k1[1])} win rate.` },
    ...(off ? [{ q: `${name(k1[0])} or ${name(off[0])} on ${champ}?`, a: `${name(k1[0])} wins ${pct(k1[2] / k1[1])} over ${n(k1[1])} games; ${name(off[0])} wins ${pct(off[2] / off[1])} over ${n(off[1])} games${off[1] < MIN_RUNE_WR ? ", too few to call" : ""}.` }] : []),
    { q: `Which secondary tree does ${champ} take?`, a: `${name(tree[0])} in ${pct(tree[1] / s.games, 0)} of games (${pct(tree[2] / tree[1])} win rate)${s.trees[1] ? `, then ${name(s.trees[1][0])} in ${pct(s.trees[1][1] / s.games, 0)}` : ""}.` },
    { q: `Which stat shards for ${champ}?`, a: s.shards.map((row) => shard(row[0][0])).join(", ") + "." },
    ...(pros && s.pros ? [{ q: `What runes do pros play on ${champ}?`, a: `Pros took ${name(pros[0])} in ${pros[1]} of their ${s.pros.keystones.reduce((a, k) => a + k[1], 0)} ${champ} ${role} solo queue games on patch ${patch}.` }] : []),
  ];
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
  const { c, build, roles, role, r, page, lang } = x;
  const { s: stats, duels, pros } = x;
  const patch = riotPatch(build.patch), best = r.runes[0];
  const faq = stats ? questions(c.name, ROLE_LABEL[role], patch, stats) : [];
  const switches = stats ? matchupSwitches(stats).slice(0, 10) : [];
  const proSlug = (nm: string, team: string | null) => pros.find((p) => p.name === nm && p.team === team)?.slug;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-8 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Champions", "/build"], [c.name, `/build/${c.id}`], ["Runes", `/runes/${c.id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/runes/${c.id}`, url: `${SITE}/runes/${c.id}`, name: `${c.name} runes`, ...(build.updated && { dateModified: build.updated }), isPartOf: { "@id": `${SITE}/#website` } },
          ...(faq.length ? [{ "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : [])]} />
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

        <p className="text-[15px] leading-relaxed text-ink/90">
          The best {c.name} {ROLE_LABEL[role]} runes on patch {patch} are {spoken(best)}, with {best.shards.map((s) => shard(s)).join(", ")}: {pct(best.winRate)} win rate over {n(best.games)} high-elo games, picked in {pct(best.share, 0)} of them.
        </p>

        <RuneSheet pages={r.runes.slice(0, 4)} at={page} lang={lang} stats={stats}
          href={(i) => `/runes/${c.id}${[role !== roles[0] && `role=${role.toLowerCase()}`, i > 0 && `page=${i + 1}`].filter(Boolean).map((q, k) => (k ? "&" : "?") + q).join("")}`} />

        {stats && (
          <>
            <Section title={`${c.name} keystones compared`} sub={`Every keystone played in ${n(stats.games)} high-elo ${ROLE_LABEL[role]} games`}>
              <ul className="divide-y divide-line">
                {stats.keystones.filter((k) => k[1] / stats.games >= 0.005).map(([id, g, w]) => (
                  <li key={id} className="grid grid-cols-[40px_1fr_auto] items-center gap-4 py-3 sm:grid-cols-[40px_1fr_220px_auto]">
                    <Icon link kind="rune" id={id} alt={name(id)} size={40} className="!rounded-full !bg-transparent" />
                    <div className="min-w-0"><p className="font-semibold">{name(id)}</p><p className="line-clamp-2 text-xs text-mute">{rune(id)?.desc}</p></div>
                    <Bar share={g / stats.games} className="hidden sm:block" />
                    <p className="text-right text-sm"><span className={`font-semibold ${wrClass(w / g, g)}`}>{pct(w / g)}</span><span className="block text-xs text-mute">{pct(g / stats.games, 0)} · {n(g)} games</span></p>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title={`${c.name} rune by rune`} sub="How often each rune is picked, and how it does">
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-5">
                  <Tree id={best.primary} rows={RUNE_TREES[best.primary]?.slice(1) ?? []} s={stats} />
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-mute">Stat shards</p>
                    {SHARD_ROWS.map((row, i) => (
                      <div key={i} className="grid grid-cols-3 gap-2">
                        {row.map((id) => { const hit = stats.shards[i].find((x) => x[0] === id); return <Pick key={id} id={id} shardRow cell g={hit?.[1] ?? 0} w={hit?.[2] ?? 0} total={stats.games} />; })}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-mute">Secondary tree</p>
                    <div className="flex flex-wrap gap-2">{stats.trees.filter((t) => t[0] !== best.primary).map(([id, g, w]) => <Pick key={id} id={id} g={g} w={w} total={stats.games} />)}</div>
                  </div>
                  <Tree id={best.secondary} rows={RUNE_TREES[best.secondary]?.slice(1) ?? []} s={stats} />
                </div>
              </div>
            </Section>

            {switches.length > 0 && (
              <Section title={`${c.name} runes by matchup`} sub={`Lane opponents where ${c.name} players change keystone`}>
                <ul className="grid gap-2 md:grid-cols-2">
                  {switches.map(({ foe, ks, g }) => {
                    const f = championById(foe), d = duels[foe];
                    const label = <><Icon kind="champion" id={foe} alt="" size={32} /><span className="min-w-0"><span className="block font-semibold">vs {f?.name}</span><span className="text-xs text-mute">{n(g)} games</span></span></>;
                    return (
                      <li key={foe} className="flex items-center justify-between gap-3 bg-night px-3 py-2 ring-1 ring-line">
                        {d && d.g >= MIN_DUEL ? <Link href={`/matchup/${pairSlug(c.id, foe)}`} className="flex items-center gap-3 hover:text-label">{label}</Link> : <span className="flex items-center gap-3">{label}</span>}
                        <span className="flex flex-wrap justify-end gap-3">
                          {ks.map(([id, kg, kw]) => (
                            <span key={id} className="flex items-center gap-1.5 text-sm"><Icon link kind="rune" id={id} alt={name(id)} size={26} className="!rounded-full !bg-transparent" />
                              <span><span className="block text-xs">{pct(kg / g, 0)}</span><span className={`block text-xs ${wrClass(kw / kg, kg)}`}>{pct(kw / kg)} win</span></span></span>
                          ))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            {stats.pros && stats.pros.players.length > 0 && (
              <Section title={`What pros run on ${c.name}`} sub={`${n(stats.pros.keystones.reduce((a, k) => a + k[1], 0))} solo queue games by pro players`}>
                <div className="flex flex-wrap gap-2">{stats.pros.keystones.map(([id, g, w]) => <Pick key={id} id={id} g={g} w={w} total={stats.pros!.keystones.reduce((a, k) => a + k[1], 0)} />)}</div>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {stats.pros.players.map(([nm, team, ks, g]) => {
                    const slug = proSlug(nm, team);
                    const body = <><Icon kind="rune" id={ks} alt={name(ks)} size={22} className="!rounded-full !bg-transparent" /><span className="font-semibold">{nm}</span>{team && <span className="text-mute">{team}</span>}<span className="text-xs text-mute">{g} games</span></>;
                    return <li key={nm + team}>{slug
                      ? <Link href={`/pro/${slug}`} className="flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3 text-sm ring-1 ring-white/10 transition hover:bg-white/10">{body}</Link>
                      : <span className="flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3 text-sm ring-1 ring-white/10">{body}</span>}</li>;
                  })}
                </ul>
              </Section>
            )}
          </>
        )}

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
        {faq.length > 0 && (
          <section className="max-w-3xl space-y-4">
            <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{c.name} runes: questions</h2>
            {faq.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold text-ink">{f.q}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-mute">{f.a}</p>
              </div>
            ))}
          </section>
        )}
        <p className="text-sm"><Link href={`/build/${c.id}`} className="text-label hover:underline">{c.name} items and skill order →</Link></p>
      </main>
    </>
  );
}

const hd = (id: number) => `/dd/rune-hd/${id}.webp`;
const treeColor = (id: number) => TREES.find((t) => t.id === id)?.color ?? "#9aa7f7";

/**
 * The champion's rune pages, drawn like a rune's close-up: one tab per page, then the open page as two lit
 * halves (keystone and main tree, secondary tree and shards), every rune with what it does and a link to its own page.
 */
function RuneSheet({ pages, at, lang, stats, href }: { pages: Page[]; at: number; lang: Lang; stats: RoleRunes | null; href: (i: number) => string }) {
  const fr = lang === "fr", f = fmt(lang), p = pages[at];
  const nm = (id: number) => rune(id, lang)?.name ?? String(id);
  /** A tree as the game lays it out: every row with all its choices in their places, the taken one lit and named beside it. */
  const Rows = ({ rows, picked }: { rows: number[][]; picked: number[] }) => (
    <ol className="cr-rows">
      {rows.map((row, k) => {
        const on = row.find((id) => picked.includes(id));
        const [g, w] = on ? (k === 0 && rows.length === 4 ? stats?.keystones.find((x) => x[0] === on)?.slice(1) as [number, number] | undefined : stats?.perks[on]) ?? [0, 0] : [0, 0];
        return (
          <li key={k} className={on ? "" : "is-off"}>
            <span className="cr-opts">
              {row.map((id) => (
                <Link key={id} href={`/rune/${id}`} title={nm(id)} aria-label={nm(id)} className={id === on ? "is-on" : ""}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={hd(id)} alt="" width={46} height={46} loading="lazy" />
                </Link>
              ))}
            </span>
            {on && <span className="cr-perk-txt"><b>{nm(on)}</b><span>{rune(on, lang)?.desc}</span></span>}
            {on && stats && g > 0 && <span className="cr-perk-num"><b>{f.pct(g / stats.games, 0)}</b><em>{f.pct(w / g)} {fr ? "vict." : "wins"}</em></span>}
          </li>
        );
      })}
    </ol>
  );
  return (
    <section className="cr rn" style={{ ["--rn" as string]: treeColor(p.primary) }}>
      {pages.length > 1 && (
        <nav className="cr-tabs no-bar" aria-label={fr ? "Pages de runes" : "Rune pages"}>
          {pages.map((x, i) => (
            <Link key={i} href={href(i)} scroll={false} aria-current={i === at ? "page" : undefined} className="cr-tab" style={{ ["--rn" as string]: treeColor(x.primary) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hd(x.keystone)} alt="" width={34} height={34} />
              <span><b>{i === 0 ? (fr ? "La plus jouée" : "Most played") : `Option ${i + 1}`}</b><small>{nm(x.keystone)} + {nm(x.secondary)}</small></span>
              <em className={x.winRate >= 0.52 ? "is-good" : x.winRate < 0.48 ? "is-bad" : ""}>{f.pct(x.winRate)}</em>
            </Link>
          ))}
        </nav>
      )}
      <dl className="rn-stats cr-stats">
        <div><dt>{fr ? "Victoires" : "Win rate"}</dt><dd className={p.winRate >= 0.52 ? "is-good" : p.winRate < 0.48 ? "is-bad" : ""}>{f.pct(p.winRate)}</dd><small>{fr ? "avec cette page" : "with this page"}</small></div>
        <div><dt>{fr ? "Prise dans" : "Taken in"}</dt><dd>{f.pct(p.share, 0)}</dd><small>{fr ? "des parties à ce rôle" : "of games in this role"}</small></div>
        <div><dt>{fr ? "Parties" : "Games"}</dt><dd>{f.n(p.games)}</dd><small>{fr ? "high-elo" : "high elo"}</small></div>
      </dl>
      <div className="cr-duo">
        <article className="cr-side is-key">
          <Link href={`/rune/${p.keystone}`} className="cr-head">
            <span className="rn-medal" aria-hidden><i /><i /><i />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hd(p.keystone)} alt="" width={168} height={168} />
            </span>
            <span className="rn-text">
              <span className="rn-kicker">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={hd(p.primary)} alt="" width={18} height={18} />{nm(p.primary)} · {fr ? "Rune clé" : "Keystone"}
              </span>
              <h2>{nm(p.keystone)}</h2>
              <span className="rn-short">{rune(p.keystone, lang)?.desc}</span>
            </span>
          </Link>
          <Rows rows={RUNE_TREES[p.primary] ?? []} picked={[p.keystone, ...p.perks]} />
        </article>
        <article className="cr-side" style={{ ["--rn" as string]: treeColor(p.secondary) }}>
          <Link href={`/rune/${p.secondary}`} className="cr-head">
            <span className="rn-medal" aria-hidden><i /><i /><i />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hd(p.secondary)} alt="" width={96} height={96} />
            </span>
            <span className="rn-text">
              <span className="rn-kicker">{fr ? "Arbre secondaire" : "Secondary tree"}</span>
              <h2>{nm(p.secondary)}</h2>
              <span className="rn-short">{TREES.find((t) => t.id === p.secondary)?.pitch[lang]}</span>
            </span>
          </Link>
          <Rows rows={RUNE_TREES[p.secondary]?.slice(1) ?? []} picked={p.perks2} />
          <ol className="cr-rows cr-shards" aria-label={fr ? "Fragments" : "Stat shards"}>
            {SHARD_ROWS.map((row, k) => (
              <li key={k}>
                <span className="cr-opts">
                  {row.map((id, n2) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={`${id}-${n2}`} src={`/dd/shard/${id}.png`} alt="" title={shard(id, lang)} width={26} height={26} className={id === p.shards[k] ? "is-on" : ""} />
                  ))}
                </span>
                <span className="cr-perk-txt"><b>{shard(p.shards[k], lang)}</b></span>
              </li>
            ))}
          </ol>
        </article>
      </div>
    </section>
  );
}

function Section({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="cr-sec">
      <div><h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{title}</h2><p className="text-sm text-mute">{sub}</p></div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Bar({ share, className = "" }: { share: number; className?: string }) {
  return <div className={`h-1.5 overflow-hidden rounded-full bg-white/10 ${className}`}><div className="h-full rounded-full bg-label" style={{ width: `${Math.max(2, share * 100)}%` }} /></div>;
}

/** One option with its pick rate and win rate; the unpicked ones fade. */
function Pick({ id, g, w, total, shardRow, cell }: { id: number; g: number; w: number; total: number; shardRow?: boolean; cell?: boolean }) {
  const share = total ? g / total : 0;
  return (
    <div className={`flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 ring-1 ${cell ? "max-sm:flex-col max-sm:gap-1 max-sm:text-center" : ""} ${share >= 0.5 ? "bg-white/5 ring-label/40" : "ring-line"} ${share < 0.02 ? "opacity-40" : ""}`}>
      {shardRow
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={`/dd/shard/${id}.png`} alt="" width={22} height={22} className="size-5.5 shrink-0" />
        : <Icon link kind="rune" id={id} alt={name(id)} size={28} className="shrink-0 !rounded-full !bg-transparent" />}
      <span className="min-w-0 text-sm leading-tight">
        <span className={`block ${cell ? "max-sm:line-clamp-2 max-sm:text-xs sm:truncate" : "truncate"}`}>{shardRow ? shard(id) : name(id)}</span>
        <span className="text-xs text-mute">{pct(share, 0)}{g > 0 && <> · <span className={wrClass(w / g, g)}>{pct(w / g)}</span></>}</span>
      </span>
    </div>
  );
}

function Tree({ id, rows, s }: { id: number; rows: number[][]; s: RoleRunes }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase text-mute">{name(id)}</p>
      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-3 gap-2">
          {row.map((r) => { const [g, w] = s.perks[r] ?? [0, 0]; return <Pick key={r} id={r} cell g={g} w={w} total={s.games} />; })}
        </div>
      ))}
    </div>
  );
}
