import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Teams, type Slot } from "@/components/Draft";
import { BuildView, NoBuildData } from "@/components/BuildView";
import { MatchupPicker } from "@/components/MatchupPicker";
import { ChampionStats } from "@/components/ChampionStats";
import { TIERS, tierlist } from "@/lib/tierlist";
import { allChampions, antiHeal, championById, championByKey, loadBuild, offense, profiles, rolePriors } from "@/lib/dd";
import { bestBuild, playstyle, type RealRole } from "@/lib/plan";
import { deduceRoles } from "@/lib/roles";
import { ROLES, pickRole, recommend, type Role } from "@/lib/recommend";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, breadcrumb, buildAnswer, buildFacts } from "@/lib/seo";

const T = dict({
  title: (c: string) => `${c} build against any team comp`,
  description: (c: string) => `${c} runes, starting items, boots, core build and situational items, adapted to the enemy team. Win rate, pick share and game count for every option.`,
  remove: (c: string) => `Remove ${c}`,
  addEnemy: "Add enemy",
  you: "You",
  opponents: (n: number) => (n ? `Opponents · ${n}/5 · click to remove` : "Opponents · 0/5"),
  addAnEnemy: "Add an enemy",
  h1: (c: string) => `${c} build: runes, items and counters`,
  lead: "Add the champions you're facing: the build updates for that comp.",
  against: "Matchup", searchFoe: "Search an opposing champion", noChamp: (q: string) => `No champion matches “${q}”.`, pickFoe: "Pick your opponent", mostAnalysed: "Most analysed matchups", gamesN: (n: string) => `${n} games`, closeList: "Close",
}, {
  fr: {
    title: (c) => `Build ${c} contre n'importe quelle compo`,
    description: (c) => `Runes, objets de départ, bottes, build principal et objets situationnels de ${c}, adaptés à l'équipe adverse. Taux de victoire, taux de choix et nombre de parties pour chaque option.`,
    remove: (c) => `Retirer ${c}`,
    addEnemy: "Ajouter un adversaire",
    you: "Toi",
    opponents: (n) => (n ? `Adversaires · ${n}/5 · clique pour retirer` : "Adversaires · 0/5"),
    addAnEnemy: "Ajoute un adversaire",
    h1: (c) => `${c} contre la compo adverse`,
    lead: "Ajoute les champions que tu affrontes : le build s'adapte à cette compo.",
    against: "Match-up", searchFoe: "Cherche un champion adverse", noChamp: (q) => `Aucun champion ne correspond à « ${q} ».`, pickFoe: "Choisis ton adversaire", mostAnalysed: "Match-ups les plus analysés", gamesN: (n) => `${n} parties`, closeList: "Fermer",
  },
});

/** Champions released recently enough to be flagged as new on their page. Remove a name once it has a full patch of games behind it. */
const NEW_CHAMPIONS = new Set(["Locke"]);
type Props = { params: Promise<{ champion: string }>; searchParams: Promise<{ vs?: string; role?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { champion } = await params;
  const c = championById(champion);
  if (!c) return {};
  const build = await loadBuild(c.id);
  const lang = await getLang();
  const t = T[lang];
  // English titles and descriptions carry the patch, the role and the data itself: what searchers and AI answers quote.
  const f = lang === "en" ? buildFacts(build) : null;
  return {
    title: f ? { absolute: `${c.name} Build ${f.patch}: Runes, Items & Counters (${f.role})` } : t.title(c.name),
    description: f ? buildAnswer(c.name, f) : t.description(c.name),
    alternates: { canonical: `/build/${c.id}` },
    // Thin page until the data session ships this champion.
    ...(!build && { robots: { index: false, follow: true } }),
  };
}

export default async function BuildPage({ params, searchParams }: Props) {
  const { champion } = await params;
  const { vs, role: roleParam } = await searchParams;
  const me = championById(champion);
  if (!me) notFound();
  const lang = await getLang();
  const t = T[lang];

  const enemies = [...new Set((vs ?? "").split(",").map((s) => championById(s.trim())).filter((c) => c !== null && c.id !== me.id))].slice(0, 1); // 1v1 only: the full enemy team is analysed on the live game page
  const enemyIds = enemies.map((c) => c!.id);
  const build = await loadBuild(me.id);
  const askedRole = ROLES.find((r) => r === roleParam) ?? null;
  const role = build ? pickRole(build, askedRole) : null;
  const foes = enemies as NonNullable<(typeof enemies)[number]>[];
  const rec = build ? recommend(build, role, foes, lang) : null;
  const data = rec ? (rec.picks.data as RealRole) : null;
  // A 1v1 matchup: the opponent picked is the direct one, so it plays my role whatever its habits are
  // (guessing its role from habits sent a jungler picked against a jungler to another lane, and the VS banner never showed).
  const foeRoles = rec ? foes.map(() => rec.picks.role) : deduceRoles(foes.map((c) => ({ championId: Number(c.key), spell1Id: 0, spell2Id: 0, tags: c.tags })), rolePriors);

  const href = (ids: string[], r: Role | null = role) => {
    const q = new URLSearchParams();
    if (ids.length) q.set("vs", ids.join(","));
    if (r) q.set("role", r);
    const s = q.toString().replace(/%2C/g, ",").replace("%7Bid%7D", "{id}");
    return `/build/${me.id}${s ? `?${s}` : ""}`;
  };

  const allies: Slot[] = [{ champ: { id: me.id, name: me.name }, role: role ?? undefined, me: true }];
  const enemySlots: Slot[] = Array.from({ length: 5 }, (_, i) => {
    const c = enemies[i];
    return c
      ? { champ: { id: c.id, name: c.name }, href: href(enemyIds.filter((x) => x !== c.id)), hrefLabel: t.remove(c.name) }
      : { champ: null, href: "#picker", hrefLabel: t.addEnemy };
  });

  // Where this champion stands among the champions of its role (same order as the tier list: tier, then score).
  const peers = rec ? tierlist.rows.filter((r) => r.role === rec.picks.role).sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || b.score - a.score) : [];
  const at = peers.findIndex((r) => r.id === me.id || r.id === me.key);
  const standing = at >= 0 ? { tier: peers[at].tier, rank: at + 1, of: peers.length, pr: peers[at].pr, prMax: Math.max(...peers.map((r) => r.pr)), gMax: Math.max(...peers.map((r) => r.g)) } : undefined;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 pb-12 pt-5 sm:px-6">
        <h1 className="sr-only">{t.h1(me.name)}</h1>
        <JsonLd data={[breadcrumb([["Home", "/"], ["Champions", "/build"], [me.name, `/build/${me.id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/build/${me.id}`, url: `${SITE}/build/${me.id}`, name: `${me.name} build`, isPartOf: { "@id": `${SITE}/#website` },
            about: { "@type": "VideoGame", name: "League of Legends" } }]} />
        {/* A champion just released: a small "new" tag above the page, never on the splash art. */}
        {NEW_CHAMPIONS.has(me.id) && (
          <p className="new-champ"><span>{lang === "fr" ? "Nouveau champion" : "New champion"}</span></p>
        )}
        {rec && build ? (
          <BuildView championId={me.id} championName={me.name} patch={build.patch} role={rec.picks.role} data={data!} fullArt standing={standing}
            changeFoeHref={enemies.length ? href([]) : undefined} enemies={foes}
            afterHero={enemies.length ? undefined :
              <MatchupPicker me={{ id: me.id, name: me.name }}
                suggestions={Object.entries(data!.vs).sort((a, b) => b[1].games - a[1].games).flatMap(([key, m]) => { const c = championByKey(Number(key)); return c && c.id !== me.id ? [{ id: c.id, name: c.name, games: String(m.games) }] : []; }).slice(0, 5)} champions={allChampions().map((c) => ({ id: c.id, name: c.name }))} hrefTemplate={href([...enemyIds, "{id}"])}
                enemies={enemies.map((c) => ({ id: c!.id, name: c!.name, removeHref: href(enemyIds.filter((x) => x !== c!.id)) }))}
                labels={{ title: t.against, pick: t.pickFoe, search: t.searchFoe, none: t.noChamp("{q}"), remove: t.remove("{c}"), close: t.closeList, vs: "VS", suggest: t.mostAnalysed, games: t.gamesN("{n}") }} />
            }
            roles={Object.keys(build.roles) as Role[]} roleShare={roleShare(build.roles)} roleHref={(r) => href(enemyIds, r)}
            // The champion page shows the global build: what high-elo players build most, whoever is in front. The build fitted to one game belongs to the live view.
            build={bestBuild(data!, [], offense, undefined, antiHeal, lang)}
            style={playstyle({ champ: me, role: rec.picks.role }, [], foes.map((champ, i) => ({ champ, role: foeRoles[i] })), data!.vs, profiles, lang)} />
        ) : (
          <NoBuildData championName={me.name} />
        )}

        {rec && build && data && (
          <ChampionStats championId={me.id} role={rec.picks.role} data={data} lang={lang}
            roles={Object.fromEntries(Object.entries(build.roles).map(([r, v]) => [r, { games: v.games, winRate: v.winRate }]))}
            points={tierlist.rows.filter((r) => r.role === rec.picks.role).flatMap((r) => { const c = championById(r.id); return c ? [{ id: c.id, name: c.name, wr: r.wr, pr: r.pr }] : []; })} />
        )}

      </main>
    </>
  );
}

/** Each role's share of the champion's games. */
function roleShare(roles: Record<string, { games: number } | undefined>) {
  const total = Object.values(roles).reduce((a, r) => a + (r?.games ?? 0), 0) || 1;
  return Object.fromEntries(Object.entries(roles).map(([r, v]) => [r, (v?.games ?? 0) / total])) as Partial<Record<Role, number>>;
}
