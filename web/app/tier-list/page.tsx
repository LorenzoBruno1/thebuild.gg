import type { Metadata } from "next";
import { TierBadge } from "@/components/TierBadge";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { championById, championByKey, loadBuild } from "@/lib/dd";
import { TIERS, TIER_RANKS, TIER_ROLES, partner, partnerPicks, partnerRows, rankBySlug, roleBySlug, tierlist as master, tierlistFor, type Tier, type TierRole, type TierRow } from "@/lib/tierlist";
import { RankSelect } from "@/components/RankSelect";
import { ModeTabs } from "@/components/ModeTabs";
import { SlidePill } from "@/components/SlidePill";
import { COMMON, dict, fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, author, breadcrumb, riotPatch, type QA } from "@/lib/seo";

const T = dict(
  {
    metaTitle: "LoL tier list by role",
    metaDescription: "Every League of Legends champion ranked from S+ to D in each role, from high-elo games: win rate, pick rate, sample size and worst matchups.",
    title: "Tier list",
    sub: (patch: string, games: string, min: number) => `Patch ${patch} · ${games} high-elo games · ranked inside each role, ${min}+ games per champion`,
    filterTier: "Filter by tier", role: "Role", allRoles: "All roles", rank: "Rank", source: "List shown", ownByRank: "By rank", general: "General",
    subRank: (patch: string, games: string, rank: string, min: number) => `Patch ${patch} · ${games} ${rank} games · ranked inside each role, ${min}+ games per champion`,
    champion: "Champion", tier: "Tier", winRate: "Win rate", pickRate: "Pick rate", games: "Games", weakAgainst: "Weak against",
    counterTitle: (enemy: string, me: string, wr: string, g: number) => `${enemy}: ${me} wins ${wr} over ${g} games`,
    empty: "No champion in this tier for this role.",
    subPartner: (patch: string, source: string, games: string) => `Patch ${patch} · tiers by ${source} · figures from our ${games} high-elo games`,
    op: "Overpowered", low: "Low elo", bans: "Bans",
    opTip: "The strongest picks of the patch in this role", lowTip: "Easy picks that win in low elo", bansTip: "The three to ban first",
    up: "Up since the patch before", down: "Down since the patch before", noData: "Too few games on our side",
    howPartner: (source: string) => `Tiers, their order, the arrows and the “Overpowered”, “Low elo” and “Bans” picks come from ${source}'s tier list for this patch, used with their agreement. OP is shown as S+. Win rate, pick rate, games and “Weak against” are measured on our own high-elo games; a dash means we have too few games for that champion in that role.`,
    watch: "Watch their video",
    how: "How tiers work: each champion gets a score from its win rate, pulled toward 50% when the sample is small, plus a small bonus for being picked often. Champions are then ranked inside their role: top 4% S+, next 10% S, then A, B, C and D. A role only counts when it is at least 10% of the champion's games. “Weak against” shows the three enemy champions against whom this champion has its lowest win rate (30+ games each).",
  },
  {
    fr: {
      metaTitle: "Tier list LoL par rôle",
      metaDescription: "Tous les champions de League of Legends classés de S+ à D dans chaque rôle, à partir de parties high-elo : taux de victoire, taux de pick, nombre de parties et pires matchups.",
      title: "Tier list",
      sub: (patch: string, games: string, min: number) => `Patch ${patch} · ${games} parties high-elo · classement par rôle, ${min} parties minimum par champion`,
      filterTier: "Filtrer par tier", role: "Rôle", allRoles: "Tous les rôles", rank: "Rang", source: "Liste affichée", ownByRank: "Par rang", general: "Générale",
      subRank: (patch: string, games: string, rank: string, min: number) => `Patch ${patch} · ${games} parties en ${rank} · classement par rôle, ${min} parties minimum par champion`,
      champion: "Champion", tier: "Tier", winRate: "Victoires", pickRate: "Pick rate", games: "Parties", weakAgainst: "Faible contre",
      counterTitle: (enemy: string, me: string, wr: string, g: number) => `${enemy} : ${me} gagne ${wr} sur ${g} parties`,
      empty: "Aucun champion dans ce tier pour ce rôle.",
      subPartner: (patch: string, source: string, games: string) => `Patch ${patch} · tiers par ${source} · chiffres tirés de nos ${games} parties high-elo`,
      op: "Trop forts", low: "Bas elo", bans: "Bans",
      opTip: "Les picks les plus forts du patch à ce rôle", lowTip: "Des picks simples qui gagnent en low elo", bansTip: "Les trois à bannir en premier",
      up: "Monté depuis le patch d'avant", down: "Descendu depuis le patch d'avant", noData: "Trop peu de parties chez nous",
      howPartner: (source: string) => `Les tiers, leur ordre, les flèches et les picks « Trop forts », « Bas elo » et « Bans » viennent de la tier list de ${source} pour ce patch, reprise avec leur accord. Leur rang OP est affiché en S+. Le taux de victoire, le pick rate, les parties et « Faible contre » sont mesurés sur nos propres parties high-elo ; un tiret veut dire que nous avons trop peu de parties pour ce champion à ce rôle.`,
      watch: "Voir leur vidéo",
      how: "Comment on classe : chaque champion reçoit un score tiré de son taux de victoire, ramené vers 50 % quand il a peu de parties, plus un petit bonus s'il est souvent pické. Les champions sont ensuite classés dans leur rôle : les 4 % du haut en S+, les 10 % suivants en S, puis A, B, C et D. Un rôle ne compte que s'il représente au moins 10 % des parties du champion. « Faible contre » montre les trois champions adverses contre lesquels ce champion a son plus bas taux de victoire (30 parties minimum chacun).",
    },
  },
);

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang(), t = T[lang], p = riotPatch(tierlistFor().patch);
  // English title carries both patch numbers: players search "26.24", OP.GG and LoLalytics print "16.24".
  const title = lang === "en" ? { absolute: `LoL Tier List ${p} (${tierlistFor().patch.split(".").slice(0, 2).join(".")}): Best Champions by Role` } : t.metaTitle;
  return { title, description: t.metaDescription, alternates: { canonical: "/tier-list" } };
}

/** English questions from our own Master+ list (the one the rank filter shows as Master+): the top three of each role, then the method. */
const FAQ_ROLE: Record<TierRole, string> = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "ADC", UTILITY: "Support" };
function tierFaq(): QA[] {
  const { pct, n } = fmt("en"), patch = riotPatch(master.patch);
  const ranked = [...master.rows].sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || b.score - a.score);
  const line = (r: TierRow) => `${championById(r.id)?.name} (${r.tier}, ${pct(r.wr)} win rate over ${n(r.g)} games)`;
  return [
    ...TIER_ROLES.flatMap(({ id }) => {
      const top = ranked.filter((r) => r.role === id && championById(r.id)).slice(0, 3);
      return top.length ? [{ q: `Who is the best ${FAQ_ROLE[id]} champion this patch?`, a: `In our Master+ tier list for patch ${patch}, the best ${FAQ_ROLE[id]} is ${line(top[0])}${top.length > 1 ? `, followed by ${top.slice(1).map(line).join(" and ")}` : ""}.` }] : [];
    }),
    { q: "How is the LoL tier list made?", a: `The default view shows ${partner.source}'s tiers for patch ${partner.patch}, used with their agreement, beside win rates from our own ${n(master.games)} high-elo games. The rank filter switches to our own list: each champion's score comes from its win rate, pulled toward 50% on small samples, ranked inside its role (top 4% S+, next 10% S, then A to D), with ${master.minGames}+ games per champion.` },
  ];
}

type Sort = "tier" | "wr" | "pr" | "games";
const RANK_NAMES: Record<"fr" | "en", Record<string, string>> = {
  fr: { IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant", MASTER: "Master+" },
  en: { IRON: "Iron", BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", PLATINUM: "Platinum", EMERALD: "Emerald", DIAMOND: "Diamond", MASTER: "Master+" },
};
type Props = { searchParams: Promise<{ role?: string; sort?: string; tier?: string; rank?: string }> };

export default async function TierListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const lang = await getLang();
  const tx = T[lang];
  const { pct, n } = fmt(lang);
  const roleName = COMMON[lang].roles;
  const role = roleBySlug(sp.role);
  const sort: Sort = (["wr", "pr", "games"] as const).find((s) => s === sp.sort) ?? "tier";
  const tier = TIERS.find((t) => t === sp.tier);
  // Which list is shown. With no rank asked for, it is the partner's list (Skill Capped), the page's main proposal;
  // with a rank, it is our own list measured on the games of that rank (Master+ being our high-elo table).
  const asked = rankBySlug(sp.rank);
  const rank = asked ?? "MASTER";
  const tierlist = tierlistFor(rank);
  // The tier list is built from the builds: their date is the data's date.
  const updated = (await loadBuild(master.rows[0]?.id ?? ""))?.updated;

  const href = (p: { role?: string | null; sort?: Sort; tier?: Tier | null; rank?: string }) => {
    const q = new URLSearchParams();
    const rk = p.rank ?? (asked ?? "PARTNER");
    if (rk !== "PARTNER") q.set("rank", rk.toLowerCase());
    const r = p.role === undefined ? role?.slug : p.role;
    const s = p.sort ?? sort;
    const t = p.tier === undefined ? tier : p.tier;
    if (r) q.set("role", r);
    if (s !== "tier") q.set("sort", s);
    if (t) q.set("tier", t);
    const qs = q.toString();
    return `/tier-list${qs ? `?${qs}` : ""}`;
  };

  // The default view is Skill Capped's list with our figures beside it; every rank, Master+ included, is our own list.
  const sc = !asked;
  const tiers = sc ? TIERS.filter((t) => t !== "D") : TIERS;
  let rows: TierRow[] = (sc ? partnerRows : tierlist.rows).filter((r) => (!role || r.role === role.id) && (!tier || r.tier === tier));
  const by: Record<Sort, (a: TierRow, b: TierRow) => number> = {
    tier: (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || b.score - a.score,
    wr: (a, b) => b.wr - a.wr,
    pr: (a, b) => b.pr - a.pr,
    games: (a, b) => b.g - a.g,
  };
  rows = [...rows].sort(by[sort]);
  const maxPr = Math.max(...rows.map((r) => r.pr), 0.01);

  const Th = ({ s, children, className = "" }: { s: Sort; children: React.ReactNode; className?: string }) => (
    <th scope="col" aria-sort={sort === s ? "descending" : undefined} className={`px-3 py-2.5 font-semibold ${className}`}>
      <Link href={href({ sort: s })} className={`inline-flex items-center gap-1 hover:text-ink ${sort === s ? "text-ink" : ""}`}>
        {children}
        <span aria-hidden className={sort === s ? "text-accent" : "opacity-0"}>▾</span>
      </Link>
    </th>
  );

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <ModeTabs mode="ranked" lang={lang} />
        <JsonLd data={[breadcrumb([["Home", "/"], ["Tier list", "/tier-list"]]),
          { "@type": "WebPage", "@id": `${SITE}/tier-list`, url: `${SITE}/tier-list`, name: "LoL tier list", ...(updated && { dateModified: updated }), author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{tx.title}{role ? ` · ${roleName[role.id]}` : ""}</h1>
            <p className="mt-1.5 text-sm text-mute">{sc ? tx.subPartner(partner.patch, partner.source, n(tierlist.games)) : tx.subRank(tierlist.patch, n(tierlist.games), RANK_NAMES[lang][rank], tierlist.minGames)}</p>
            {lang === "en" && <div className="mt-1"><Byline updated={updated} /></div>}
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label={tx.filterTier}>
            {tiers.map((t) => (
              <Link key={t} href={href({ tier: tier === t ? null : t })} aria-pressed={tier === t}
                className={`grid place-items-center rounded-full transition hover:scale-110 ${tier === t ? "ring-2 ring-ink/70 ring-offset-2 ring-offset-deep" : ""} ${tier && tier !== t ? "opacity-35 hover:opacity-80" : ""}`}>
                <TierBadge tier={t} size={30} />
              </Link>
            ))}
          </div>
        </div>

        {/* Skill Capped's picks, no boxes: per role, a cluster of overlapping round portraits for the strongest picks over a soft glow, and two small stacks under it (low elo, bans). */}
        {sc && (() => {
          const cols: TierRole[] = role ? [role.id] : TIER_ROLES.map((r) => r.id);
          const kinds = [["op", tx.op, tx.opTip], ["low", tx.low, tx.lowTip], ["bans", tx.bans, tx.bansTip]] as const;
          return (
            <div className={`tlr ${role ? "is-one" : ""}`}>
              {cols.map((id) => {
                const picks = partnerPicks(id);
                return (
                  <article key={id} className="tlr-card">
                    <Link href={href({ role: TIER_ROLES.find((r) => r.id === id)!.slug })} className="tlr-role">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/dd/position/${id}.svg`} alt="" width={18} height={18} />
                      {roleName[id]}
                    </Link>
                    {kinds.map(([k, label, tip]) => (
                      <div key={k} className={`tlr-band is-${k}`} title={tip}>
                        <b>{label}</b>
                        <span className="tlr-faces">
                          {picks[k].map((cid) => {
                            const c = championById(cid);
                            return c && (
                              <Link key={cid} href={`/build/${c.id}?role=${id}`} title={c.name}>
                                <Icon kind="champion" id={c.id} alt={c.name} size={k === "op" ? 60 : 32} />
                                {role && <span>{c.name}</span>}
                              </Link>
                            );
                          })}
                        </span>
                      </div>
                    ))}
                  </article>
                );
              })}
            </div>
          );
        })()}

        <div className="mt-5 flex items-end border-b border-line">
        <nav aria-label={tx.role} className="no-bar relative flex min-w-0 flex-1 gap-1 overflow-x-auto overflow-y-hidden">
          {[{ slug: null, label: tx.allRoles, id: null }, ...TIER_ROLES.map((r) => ({ ...r, label: roleName[r.id] }))].map((r) => {
            const on = (role?.slug ?? null) === r.slug;
            return (
              <Link key={r.label} href={href({ role: r.slug })} aria-current={on ? "page" : undefined}
                className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition ${on ? "border-accent text-ink" : "border-transparent text-mute hover:text-ink"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.id && <img src={`/dd/position/${r.id}.svg`} alt="" width={16} height={16} className={`size-4 ${on ? "" : "opacity-60"}`} />}
                {r.label}
              </Link>
            );
          })}
          <SlidePill kind="line" memo="tier-roles" />
        </nav>
          <span className="flex shrink-0 items-center pb-1.5 pl-3">
            <RankSelect value={sc ? "PARTNER" : rank} label={tx.source} options={[
              { id: "PARTNER", label: tx.general, href: href({ rank: "PARTNER" }), star: true },
              ...TIER_RANKS.map((r, i) => ({ id: r as string, label: RANK_NAMES[lang][r], href: href({ rank: r }), ...(i === 0 ? { group: tx.ownByRank } : null) })),
            ]} />
          </span>
        </div>

        <div className="relative mt-4 overflow-x-auto bg-night ring-1 ring-line">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead className="text-left text-xs text-mute">
              <tr className="border-b border-line">
                <th scope="col" className="w-12 px-3 py-2.5 text-center font-semibold">#</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">{tx.champion}</th>
                <Th s="tier" className="w-20">{tx.tier}</Th>
                <Th s="wr" className="w-36">{tx.winRate}</Th>
                <Th s="pr" className="w-36">{tx.pickRate}</Th>
                <Th s="games" className="w-24">{tx.games}</Th>
                <th scope="col" className="w-36 px-3 py-2.5 font-semibold">{tx.weakAgainst}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const c = championById(r.id);
                if (!c) return null;
                const roleLabel = roleName[r.role];
                // Skill Capped's arrows: a small green or red badge on the portrait; nothing when the champion did not move.
                const mvText = r.move ? (r.move === "+" ? tx.up : tx.down) : null;
                return (
                  <tr key={`${r.id}-${r.role}`} className="group border-b border-line/60 last:border-0 hover:bg-white/[0.04]">
                    <td className="px-3 py-2 text-center text-mute">{i + 1}</td>
                    <td className="px-3 py-2">
                      <Link href={`/build/${c.id}?role=${r.role}`} className="flex items-center gap-3">
                        <span className="tl-face">
                          <Icon kind="champion" id={c.id} alt="" size={36} className="ring-1 ring-white/10 group-hover:ring-label" />
                          {mvText && <span className={`tl-move ${r.move === "+" ? "is-up" : "is-down"}`} title={mvText} aria-label={mvText} role="img"><svg aria-hidden viewBox="0 0 10 10" width="8" height="8"><path d={r.move === "+" ? "M5 1.500 9 8H1z" : "M5 8.500 1 2h8z"} fill="currentColor" /></svg></span>}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-ink group-hover:text-label">{c.name}</span>
                          <span className="flex items-center gap-1 text-xs text-mute">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`/dd/position/${r.role}.svg`} alt="" width={12} height={12} className="size-3 opacity-70" />
                            {roleLabel}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <TierBadge tier={r.tier} size={33} />
                    </td>
                    {r.bare ? <td colSpan={3} className="px-3 py-2 text-mute" title={tx.noData}>–</td> : <>
                    <td className="px-3 py-2">
                      <span className={`font-semibold ${r.wr >= 0.52 ? "text-accent" : r.wr < 0.48 ? "text-enemy" : "text-ink"}`}>{pct(r.wr)}</span>
                      <span aria-hidden className="mt-1 block h-1 w-24 bg-white/[0.06]">
                        <span className={`block h-full ${r.wr >= 0.5 ? "bg-accent/70" : "bg-enemy/70"}`} style={{ width: `${Math.min(100, Math.max(4, (r.wr - 0.4) / 0.2 * 100))}%` }} />
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-ink">{pct(r.pr)}</span>
                      <span aria-hidden className="mt-1 block h-1 w-24 bg-white/[0.06]">
                        <span className="block h-full bg-label/70" style={{ width: `${Math.max(4, (r.pr / maxPr) * 100)}%` }} />
                      </span>
                    </td>
                    <td className="px-3 py-2 text-mute">{n(r.g)}</td>
                    </>}
                    <td className="px-3 py-2">
                      <span className="flex gap-1">
                        {r.counters.map((k) => {
                          const e = championByKey(k.key);
                          return e && (
                            <Link key={k.key} href={`/build/${e.id}`} title={tx.counterTitle(e.name, c.name, pct(k.wr, 0), k.g)}>
                              <Icon kind="champion" id={e.id} alt={`${e.name}, ${pct(k.wr, 0)}`} size={26} tip className="ring-1 ring-enemy/40 hover:ring-enemy" />
                            </Link>
                          );
                        })}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-6 text-center text-mute">{tx.empty}</p>}
        </div>

        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-mute">
          {sc ? <>{tx.howPartner(partner.source)} <a href={partner.url} target="_blank" rel="noopener" className="text-label hover:underline">{tx.watch}</a></> : tx.how}
        </p>
        {lang === "en" && <div className="mt-10"><Faq title="LoL tier list: questions" items={tierFaq()} /></div>}
      </main>
    </>
  );
}
