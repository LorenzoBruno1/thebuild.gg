import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Byline } from "@/components/Byline";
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
import { JsonLd, SITE, breadcrumb, riotPatch, snippet, author } from "@/lib/seo";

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


/** The questions people type, answered from the numbers on the page. */
function questions(champ: string, role: string, patch: string, s: RoleRunes, lang: Lang) {
  const fr = lang === "fr", { n, pct } = fmt(lang);
  const name = (id: number) => rune(id, lang)?.name ?? String(id);
  const [k1, k2] = s.keystones, tree = s.trees[0], pros = s.pros?.keystones[0];
  const off = s.keystones.find((k) => k[0] !== k1[0]) ? k2 : null;
  const proGames = s.pros?.keystones.reduce((a, k) => a + k[1], 0) ?? 0;
  return fr ? [
    { q: `Quelle est la meilleure rune clé pour ${champ} ${role} ?`, a: `${name(k1[0])} : prise dans ${pct(k1[1] / s.games, 0)} des ${n(s.games)} parties high-elo de ${champ} ${role} du patch ${patch}, avec ${pct(k1[2] / k1[1])} de victoires.` },
    ...(off ? [{ q: `${name(k1[0])} ou ${name(off[0])} sur ${champ} ?`, a: `${name(k1[0])} gagne ${pct(k1[2] / k1[1])} sur ${n(k1[1])} parties ; ${name(off[0])} gagne ${pct(off[2] / off[1])} sur ${n(off[1])} parties${off[1] < MIN_RUNE_WR ? ", trop peu pour trancher" : ""}.` }] : []),
    { q: `Quel arbre secondaire prend ${champ} ?`, a: `${name(tree[0])} dans ${pct(tree[1] / s.games, 0)} des parties (${pct(tree[2] / tree[1])} de victoires)${s.trees[1] ? `, puis ${name(s.trees[1][0])} dans ${pct(s.trees[1][1] / s.games, 0)}` : ""}.` },
    { q: `Quels fragments pour ${champ} ?`, a: s.shards.map((row) => shard(row[0][0], lang)).join(", ") + "." },
    ...(pros && s.pros ? [{ q: `Quelles runes jouent les pros sur ${champ} ?`, a: `Les pros ont pris ${name(pros[0])} dans ${pros[1]} de leurs ${proGames} parties classées de ${champ} ${role} sur le patch ${patch}.` }] : []),
  ] : [
    { q: `What is the best keystone for ${champ} ${role}?`, a: `${name(k1[0])}: picked in ${pct(k1[1] / s.games, 0)} of ${n(s.games)} high-elo ${champ} ${role} games on patch ${patch}, with a ${pct(k1[2] / k1[1])} win rate.` },
    ...(off ? [{ q: `${name(k1[0])} or ${name(off[0])} on ${champ}?`, a: `${name(k1[0])} wins ${pct(k1[2] / k1[1])} over ${n(k1[1])} games; ${name(off[0])} wins ${pct(off[2] / off[1])} over ${n(off[1])} games${off[1] < MIN_RUNE_WR ? ", too few to call" : ""}.` }] : []),
    { q: `Which secondary tree does ${champ} take?`, a: `${name(tree[0])} in ${pct(tree[1] / s.games, 0)} of games (${pct(tree[2] / tree[1])} win rate)${s.trees[1] ? `, then ${name(s.trees[1][0])} in ${pct(s.trees[1][1] / s.games, 0)}` : ""}.` },
    { q: `Which stat shards for ${champ}?`, a: s.shards.map((row) => shard(row[0][0])).join(", ") + "." },
    ...(pros && s.pros ? [{ q: `What runes do pros play on ${champ}?`, a: `Pros took ${name(pros[0])} in ${pros[1]} of their ${proGames} ${champ} ${role} solo queue games on patch ${patch}.` }] : []),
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
      `${pct(p.winRate)} win rate over ${n(p.games)} high-elo games.`, "Shards and summoner spells included."], 155),
    alternates: { canonical: `/runes/${x.c.id}` },
  };
}

export default async function RunesPage(props: Props) {
  const x = await load(props);
  if (!x) notFound();
  const { c, build, roles, role, r, page, lang } = x;
  const { s: stats, duels, pros } = x;
  const patch = riotPatch(build.patch), best = r.runes[0];
  const fr = lang === "fr", f = fmt(lang);
  const nm = (id: number) => rune(id, lang)?.name ?? String(id);
  const faq = stats ? questions(c.name, ROLE_LABEL[role], patch, stats, lang) : [];
  const proGames = stats?.pros?.keystones.reduce((a, k) => a + k[1], 0) ?? 0;
  const wr = (w: number, g: number) => <em className={g < MIN_RUNE_WR ? "is-thin" : w / g >= 0.52 ? "is-good" : w / g < 0.48 ? "is-bad" : ""}>{f.pct(w / g)}</em>;
  /** Rows of one kind (keystones, trees): icon, name, a bar for the share, the share and the win rate. */
  const list = (rows: [number, number, number][], total: number) => (
    <ul className="cr-list">
      {rows.map(([id, g, w]) => (
        <li key={id}>
          <Link href={`/rune/${id}`} title={fr ? `Tout sur ${nm(id)}` : `All about ${nm(id)}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hd(id)} alt="" width={36} height={36} loading="lazy" />
            <span className="cr-list-name">{nm(id)}<small>{f.n(g)} {fr ? "parties" : "games"}</small></span>
            <span className="rn-bar" aria-hidden><i style={{ width: `${Math.max(3, (g / total) * 100)}%` }} /></span>
            <b>{f.pct(g / total, 0)}</b>{wr(w, g)}
          </Link>
        </li>
      ))}
    </ul>
  );
  const switches = stats ? matchupSwitches(stats).slice(0, 10) : [];
  const proSlug = (nm: string, team: string | null) => pros.find((p) => p.name === nm && p.team === team)?.slug;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-8 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Champions", "/build"], [c.name, `/build/${c.id}`], ["Runes", `/runes/${c.id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/runes/${c.id}`, url: `${SITE}/runes/${c.id}`, name: `${c.name} runes`, ...(build.updated && { dateModified: build.updated }), author, isPartOf: { "@id": `${SITE}/#website` } },
          ...(faq.length ? [{ "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : [])]} />
        <ChampionNav id={c.id} name={c.name} tab="runes" title={fr ? `Runes de ${c.name}` : `${c.name} runes`}
          facts={fr ? `${ROLE_LABEL[role]} · Patch ${patch} · ${f.n(r.games)} parties high-elo${build.updated ? ` · Mis à jour le ${new Date(`${build.updated}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}` : ""}`
            : `${ROLE_LABEL[role]} · Patch ${patch} · ${n(r.games)} high-elo games${build.updated ? ` · Updated ${dayLabel(build.updated)}` : ""}`} />
        {!fr && <Byline />}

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


        <RuneSheet pages={r.runes.slice(0, 4)} at={page} lang={lang} stats={stats}
          href={(i) => `/runes/${c.id}${[role !== roles[0] && `role=${role.toLowerCase()}`, i > 0 && `page=${i + 1}`].filter(Boolean).map((q, k) => (k ? "&" : "?") + q).join("")}`} />

        <div className="rn cr-more" style={{ ["--rn" as string]: treeColor(best.primary) }}>
          {stats && (
            <section className="cr-cols">
              <div>
                <h3>{fr ? "Les runes clés comparées" : "Keystones compared"}<small>{fr ? `sur ${f.n(stats.games)} parties high-elo en ${ROLE_LABEL[role]}` : `over ${f.n(stats.games)} high-elo ${ROLE_LABEL[role]} games`}</small></h3>
                <p className="cr-legend"><span>{fr ? "part des parties" : "share of games"}</span><span>{fr ? "victoires" : "wins"}</span></p>
                {list(stats.keystones.filter((k) => k[1] / stats.games >= 0.005), stats.games)}
              </div>
              <div>
                <h3>{fr ? "Arbre secondaire" : "Secondary tree"}<small>{fr ? "avec quel arbre il complète sa page" : "which tree completes the page"}</small></h3>
                <p className="cr-legend"><span>{fr ? "part des parties" : "share of games"}</span><span>{fr ? "victoires" : "wins"}</span></p>
                {list(stats.trees.filter((t) => t[1] / stats.games >= 0.005), stats.games)}
              </div>
            </section>
          )}

          {r.spells.length > 0 && (
            <section>
              <h3>{fr ? "Sorts d'invocateur" : "Summoner spells"}<small>{fr ? "les duos les plus pris" : "the most taken pairs"}</small></h3>
              <ul className="cr-spells">
                {r.spells.slice(0, 3).map((sp, i) => (
                  <li key={i}>
                    <span className="cr-spell-icons">{sp.spells.map((id) => <Icon link key={id} kind="spell" id={spell(id)?.id ?? id} alt={spell(id, lang)?.name ?? ""} size={40} className="!rounded-xl" />)}</span>
                    <span className="cr-list-name">{sp.spells.map((id) => spell(id, lang)?.name).join(" + ")}<small>{f.n(sp.games)} {fr ? "parties" : "games"}</small></span>
                    <span className="cr-spell-num">{wr(sp.winRate * sp.games, sp.games)}<small>{fr ? "victoires" : "wins"}</small></span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {stats && switches.length > 0 && (
            <section>
              <h3>{fr ? "Selon l'adversaire" : "By matchup"}<small>{fr ? `les adversaires de voie contre qui les joueurs de ${c.name} changent de rune clé` : `lane opponents where ${c.name} players change keystone`}</small></h3>
              <ul className="cr-foes">
                {switches.map(({ foe, ks, g }) => {
                  const fo = championById(foe), d = duels[foe];
                  const label = <><Icon kind="champion" id={foe} alt="" size={44} className="!rounded-xl" /><span className="cr-list-name">{fr ? "contre" : "vs"} {fo?.name}<small>{f.n(g)} {fr ? "parties" : "games"}</small></span></>;
                  return (
                    <li key={foe}>
                      {d && d.g >= MIN_DUEL ? <Link href={`/matchup/${pairSlug(c.id, foe)}`} className="cr-foe">{label}</Link> : <span className="cr-foe">{label}</span>}
                      <span className="cr-foe-runes">
                        {ks.map(([id, kg, kw]) => (
                          <Link key={id} href={`/rune/${id}`} title={nm(id)}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={hd(id)} alt={nm(id)} width={32} height={32} loading="lazy" />
                            <span><b>{f.pct(kg / g, 0)}</b>{wr(kw, kg)}</span>
                          </Link>
                        ))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {stats?.pros && stats.pros.players.length > 0 && (
            <section className="cr-cols">
              <div>
                <h3>{fr ? `Ce que jouent les pros` : "What pros run"}<small>{fr ? `${f.n(proGames)} parties classées de joueurs pros` : `${f.n(proGames)} solo queue games by pro players`}</small></h3>
                <p className="cr-legend"><span>{fr ? "part des parties" : "share of games"}</span><span>{fr ? "victoires" : "wins"}</span></p>
                {list(stats.pros.keystones, proGames)}
              </div>
              <div>
                <h3>{fr ? "Les joueurs" : "The players"}<small>{fr ? "et la rune clé qu'ils prennent" : "and the keystone they take"}</small></h3>
                <ul className="cr-pros">
                  {stats.pros.players.map(([pn, team, ks, g]) => {
                    const slug = proSlug(pn, team);
                    const body = <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={hd(ks)} alt={nm(ks)} title={nm(ks)} width={30} height={30} loading="lazy" />
                      <span className="cr-list-name">{pn}{team && <small>{team}</small>}</span>
                      <em>{g} {fr ? (g > 1 ? "parties" : "partie") : g > 1 ? "games" : "game"}</em>
                    </>;
                    return <li key={pn + team}>{slug ? <Link href={`/pro/${slug}`}>{body}</Link> : <span>{body}</span>}</li>;
                  })}
                </ul>
              </div>
            </section>
          )}

          {faq.length > 0 && (
            <section>
              <h3>{fr ? "Questions fréquentes" : "Common questions"}<small>{fr ? "répondues avec les chiffres de cette page" : "answered from the numbers on this page"}</small></h3>
              <dl className="cr-faq">
                {faq.map((q, i) => (
                  <div key={q.q}><i aria-hidden>{String(i + 1).padStart(2, "0")}</i><dt>{q.q}</dt><dd>{q.a}</dd></div>
                ))}
              </dl>
            </section>
          )}

          <p className="cr-next"><Link href={`/build/${c.id}`}>{fr ? `Objets et ordre des compétences de ${c.name}` : `${c.name} items and skill order`} →</Link></p>
        </div>
      </main>
    </>
  );
}

// The five tree emblems are 32 px pictures at Riot: drawn from the client's vector shapes instead (public/rune-trees), sharp at any size.
const hd = (id: number) => (id >= 8000 && id <= 8400 && id % 100 === 0 ? `/rune-trees/${id}.svg` : `/dd/rune-hd/${id}.webp`);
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
                  {stats && <small>{f.pct((k === 0 && rows.length === 4 ? stats.keystones.find((x) => x[0] === id)?.[1] ?? 0 : stats.perks[id]?.[0] ?? 0) / stats.games, 0)}</small>}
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
      <div className="cr-bar">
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
        <dl className="cr-figs">
          <div><dd>{f.pct(p.share, 0)}</dd><dt>{fr ? "des parties" : "of games"}</dt></div>
          <div><dd>{f.n(p.games)}</dd><dt>{fr ? "parties" : "games"}</dt></div>
        </dl>
      </div>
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
              <img src={hd(p.secondary)} alt="" width={112} height={112} />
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
                    <span key={`${id}-${n2}`} title={shard(id, lang)} className={id === p.shards[k] ? "is-on" : ""}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/dd/shard/${id}.png`} alt="" width={26} height={26} />
                      {stats && <small>{f.pct((stats.shards[k]?.find((x) => x[0] === id)?.[1] ?? 0) / stats.games, 0)}</small>}
                    </span>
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
