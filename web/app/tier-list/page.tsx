import type { Metadata } from "next";
import { TierBadge } from "@/components/TierBadge";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { championById, championByKey } from "@/lib/dd";
import { TIERS, TIER_RANKS, TIER_ROLES, moved, prevPatch, rankBySlug, roleBySlug, tierlistFor, type Tier, type TierRow } from "@/lib/tierlist";
import { RankSelect } from "@/components/RankSelect";
import { COMMON, dict, fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, breadcrumb, riotPatch } from "@/lib/seo";

const T = dict(
  {
    metaTitle: "LoL tier list by role",
    metaDescription: "Every League of Legends champion ranked from S+ to D in each role, from high-elo games: win rate, pick rate, sample size and worst matchups.",
    title: "Tier list",
    sub: (patch: string, games: string, min: number) => `Patch ${patch} · ${games} high-elo games · ranked inside each role, ${min}+ games per champion`,
    filterTier: "Filter by tier", role: "Role", allRoles: "All roles", rank: "Rank",
    subRank: (patch: string, games: string, rank: string, min: number) => `Patch ${patch} · ${games} ${rank} games · ranked inside each role, ${min}+ games per champion`,
    champion: "Champion", tier: "Tier", winRate: "Win rate", pickRate: "Pick rate", games: "Games", weakAgainst: "Weak against",
    counterTitle: (enemy: string, me: string, wr: string, g: number) => `${enemy}: ${me} wins ${wr} over ${g} games`,
    empty: "No champion in this tier for this role.",
    how: "How tiers work: each champion gets a score from its win rate, pulled toward 50% when the sample is small, plus a small bonus for being picked often. Champions are then ranked inside their role: top 4% S+, next 10% S, then A, B, C and D. A role only counts when it is at least 10% of the champion's games. “Weak against” shows the three enemy champions against whom this champion has its lowest win rate (30+ games each).",
  },
  {
    fr: {
      metaTitle: "Tier list LoL par rôle",
      metaDescription: "Tous les champions de League of Legends classés de S+ à D dans chaque rôle, à partir de parties high-elo : taux de victoire, taux de pick, nombre de parties et pires matchups.",
      title: "Tier list",
      sub: (patch: string, games: string, min: number) => `Patch ${patch} · ${games} parties high-elo · classement par rôle, ${min} parties minimum par champion`,
      filterTier: "Filtrer par tier", role: "Rôle", allRoles: "Tous les rôles", rank: "Rang",
      subRank: (patch: string, games: string, rank: string, min: number) => `Patch ${patch} · ${games} parties en ${rank} · classement par rôle, ${min} parties minimum par champion`,
      champion: "Champion", tier: "Tier", winRate: "Victoires", pickRate: "Pick rate", games: "Parties", weakAgainst: "Faible contre",
      counterTitle: (enemy: string, me: string, wr: string, g: number) => `${enemy} : ${me} gagne ${wr} sur ${g} parties`,
      empty: "Aucun champion dans ce tier pour ce rôle.",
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
  // The rank the table is read from; none (or Master+) is the main high-elo table.
  const rank = rankBySlug(sp.rank) ?? "MASTER";
  const tierlist = tierlistFor(rank);

  const href = (p: { role?: string | null; sort?: Sort; tier?: Tier | null; rank?: string }) => {
    const q = new URLSearchParams();
    const rk = p.rank ?? rank;
    if (rk !== "MASTER") q.set("rank", rk.toLowerCase());
    const r = p.role === undefined ? role?.slug : p.role;
    const s = p.sort ?? sort;
    const t = p.tier === undefined ? tier : p.tier;
    if (r) q.set("role", r);
    if (s !== "tier") q.set("sort", s);
    if (t) q.set("tier", t);
    const qs = q.toString();
    return `/tier-list${qs ? `?${qs}` : ""}`;
  };

  let rows: TierRow[] = tierlist.rows.filter((r) => (!role || r.role === role.id) && (!tier || r.tier === tier));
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
        <JsonLd data={breadcrumb([["Home", "/"], ["Tier list", "/tier-list"]])} />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{tx.title}{role ? ` · ${roleName[role.id]}` : ""}</h1>
            <p className="mt-1.5 text-sm text-mute">{rank === "MASTER" ? tx.sub(tierlist.patch, n(tierlist.games), tierlist.minGames) : tx.subRank(tierlist.patch, n(tierlist.games), RANK_NAMES[lang][rank], tierlist.minGames)}</p>
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label={tx.filterTier}>
            {TIERS.map((t) => (
              <Link key={t} href={href({ tier: tier === t ? null : t })} aria-pressed={tier === t}
                className={`grid place-items-center rounded-full transition hover:scale-110 ${tier === t ? "ring-2 ring-ink/70 ring-offset-2 ring-offset-deep" : ""} ${tier && tier !== t ? "opacity-35 hover:opacity-80" : ""}`}>
                <TierBadge tier={t} size={30} />
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-end border-b border-line">
        <nav aria-label={tx.role} className="no-bar flex min-w-0 flex-1 gap-1 overflow-x-auto overflow-y-hidden">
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
        </nav>
          <span className="flex shrink-0 items-center pb-1.5 pl-3">
            <RankSelect value={rank} label={tx.rank} options={TIER_RANKS.map((r) => ({ id: r, label: RANK_NAMES[lang][r], href: href({ rank: r }) }))} />
          </span>
        </div>

        <div className="mt-4 overflow-x-auto bg-night ring-1 ring-line">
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
                // Against the patch before (Master+ only, the list we keep): a small green or red arrow on the portrait; nothing when the tier is the same.
                const mv = rank && rank !== "MASTER" ? null : moved(r);
                const mvText = mv && (lang === "fr" ? `${mv.up ? "Monté" : "Descendu"} depuis le patch ${riotPatch(prevPatch)} : ${mv.was} → ${r.tier}` : `${mv.up ? "Up" : "Down"} since patch ${riotPatch(prevPatch)}: ${mv.was} → ${r.tier}`);
                return (
                  <tr key={`${r.id}-${r.role}`} className="group border-b border-line/60 last:border-0 hover:bg-white/[0.04]">
                    <td className="px-3 py-2 text-center text-mute">{i + 1}</td>
                    <td className="px-3 py-2">
                      <Link href={`/build/${c.id}?role=${r.role}`} className="flex items-center gap-3">
                        <span className="tl-face">
                          <Icon kind="champion" id={c.id} alt="" size={36} className="ring-1 ring-white/10 group-hover:ring-label" />
                          {mv && <span className={`tl-move ${mv.up ? "is-up" : "is-down"}`} title={mvText!} aria-label={mvText!} role="img"><svg aria-hidden viewBox="0 0 10 10" width="8" height="8"><path d={mv.up ? "M5 1.500 9 8H1z" : "M5 8.500 1 2h8z"} fill="currentColor" /></svg></span>}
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

        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-mute">{tx.how}</p>
      </main>
    </>
  );
}
