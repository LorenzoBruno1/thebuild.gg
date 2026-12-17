import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Model3D } from "@/components/Model3D";
import { LOCAL_3D, soulModel } from "@/components/models3d";
import { SOULS, SOUL_ART, SOUL_KEYS, SOUL_T, SOUL_TABLE, bestOf, soulsOf, type Soul } from "@/components/DragonSouls";
import { championById } from "@/lib/dd";
import { dict, fmt, type Lang } from "@/lib/i18n";

/**
 * The dragon soul pages' body, in the manner of the summoner spell pages: the six souls on one line (each a link), then a
 * close-up of one: what it does (the game's own tooltip, said simply and without the numbers, which change with patches),
 * its win rate over all champions, its dragon on the right, then the champions for whom it is the best soul (the same rule
 * as the souls block of their page, so the two always agree): the fourteen who win most with it, each with a bar of its win rate. All from our high-elo games (data/souls.json).
 */
const T = dict({
  h1: "Dragon souls",
  intro: (n: number) => `The ${n} souls of Summoner's Rift. Click a soul to see what it does and who it suits best · our high-elo games.`,
  all: "All dragon souls",
  kicker: "Dragon soul",
  name: { cloud: "Cloud Soul", mountain: "Mountain Soul", infernal: "Infernal Soul", ocean: "Ocean Soul", hextech: "Hextech Soul", chemtech: "Chemtech Soul" } as Record<Soul, string>,
  does: {
    cloud: "You move faster, all the time. Right after you cast your ultimate, you get even more speed for a few seconds.",
    mountain: "You get a shield after a few seconds without taking damage. It comes back every time you step out of the fight.",
    infernal: "Your attacks and damaging spells set off an explosion of flames around your target, hurting the enemies next to it. It recharges between two explosions.",
    ocean: "Each time you damage an enemy, you heal and get mana back over a few seconds. It works less on minions and monsters.",
    hextech: "When you hit an enemy, a bolt of lightning strikes it: it takes damage and is slowed. The bolt then jumps to the enemies around it. It recharges between two bolts.",
    chemtech: "When your health drops below a threshold, you take less damage and deal more.",
  } as Record<Soul, string>,
  wins: "Win rate", winsSub: "when your team takes it",
  games: "Games", gamesSub: "in which a team took it",
  bestN: "Best soul", bestNSub: (n: string) => `for champions, out of ${n}`,
  rank: (r: number) => (r === 1 ? "The soul that wins most often, of the six." : `${r}${r === 2 ? "nd" : r === 3 ? "rd" : "th"} of the six souls by win rate.`),
  users: "Best soul for", usersSub: (s: string, n: number) => `the champions who win most with the ${s}, out of the six · ${n}+ games per soul`,
  none: "No champion wins more with this soul than with the others yet.",
  wr: "wins",
  gamesN: (n: string) => `${n} games`,
  open: (c: string) => `${c} build and dragon souls`,
}, {
  fr: {
    h1: "Âmes de dragon",
    intro: (n) => `Les ${n} âmes de la Faille. Clique sur une âme pour voir ce qu'elle fait et à qui elle va le mieux · nos parties high-elo.`,
    all: "Toutes les âmes de dragon",
    kicker: "Âme de dragon",
    name: { cloud: "Âme des nuages", mountain: "Âme des montagnes", infernal: "Âme infernale", ocean: "Âme des océans", hextech: "Âme Hextech", chemtech: "Âme Chemtech" },
    does: {
      cloud: "Tu cours plus vite, tout le temps. Juste après avoir lancé ton ultime, tu gagnes encore plus de vitesse pendant quelques secondes.",
      mountain: "Tu reçois un bouclier après quelques secondes sans prendre de dégâts. Il revient à chaque fois que tu sors du combat.",
      infernal: "Tes attaques et tes sorts font exploser des flammes autour de ta cible, qui blessent les ennemis à côté. L'effet se recharge entre deux explosions.",
      ocean: "Chaque fois que tu blesses un ennemi, tu récupères des PV et du mana pendant quelques secondes. C'est moins fort sur les sbires et les monstres.",
      hextech: "Quand tu touches un ennemi, un éclair le frappe : il prend des dégâts et il est ralenti. L'éclair saute ensuite sur les ennemis autour. L'effet se recharge entre deux éclairs.",
      chemtech: "Quand tes PV passent sous un seuil, tu encaisses moins de dégâts et tu en infliges plus.",
    },
    wins: "Victoires", winsSub: "quand ton équipe la prend",
    games: "Parties", gamesSub: "où une équipe l'a prise",
    bestN: "Meilleure âme", bestNSub: (n) => `de champions, sur ${n}`,
    rank: (r) => (r === 1 ? "L'âme qui fait gagner le plus souvent, sur les six." : `${r}e des six âmes pour le taux de victoire.`),
    users: "Meilleure âme pour", usersSub: (s, n) => `les champions qui gagnent le plus avec l'${s.replace(/^Âme /, "âme ")}, parmi les six · ${n} parties minimum par âme`,
    none: "Aucun champion ne gagne encore plus avec cette âme qu'avec les autres.",
    wr: "vict.",
    gamesN: (n) => `${n} parties`,
    open: (c) => `Build et âmes de dragon de ${c}`,
  },
});
export const SOUL_PAGE_T = T;
/** How many champions the page lists: two full rows, like the rune and spell pages. */
const USERS = 14;

/** One soul over all champions: the games in which a team took it, its win rate, its rank among the six, and the champions whose best soul it is. */
export function soulStats(k: Soul) {
  const sum = (s: Soul) => Object.values(SOUL_TABLE.champions).reduce((a, c) => { const x = c[s]; return x ? [a[0] + x.games, a[1] + x.games * x.winRate] : a; }, [0, 0]);
  // Each game counts once for each of the five champions on the team that took the soul.
  const all = SOUL_KEYS.map((s) => { const [g, w] = sum(s); return { k: s, games: Math.round(g / 5), winRate: g ? w / g : 0 }; }).sort((a, b) => b.winRate - a.winRate);
  const me = all.find((x) => x.k === k)!;
  const ranked = Object.keys(SOUL_TABLE.champions).map((id) => ({ id, souls: soulsOf(id) })).filter((c) => c.souls.length);
  const users = ranked.flatMap(({ id, souls }) => (bestOf(souls).some((x) => x.k === k) ? [{ id, ...souls.find((x) => x.k === k)! }] : [])).sort((a, b) => b.winRate - a.winRate);
  return { ...me, rank: all.indexOf(me) + 1, all, users, champions: ranked.length };
}

export function SoulAtlas({ soul, lang }: { soul: Soul; lang: Lang }) {
  const t = T[lang], short = SOUL_T[lang].soul, { pct, n } = fmt(lang);
  const s = soulStats(soul);

  return (
    <div className="rn sla" style={{ ["--rn" as string]: SOULS[soul] }}>
      <header className="rn-top">
        <h1>{t.h1}</h1>
        <p>{t.intro(SOUL_KEYS.length)}</p>
      </header>

      <nav className="sp-row sla-row" aria-label={t.all}>
        {SOUL_KEYS.map((k) => {
          const x = s.all.find((a) => a.k === k)!;
          return (
            <Link key={k} href={`/dragon-soul/${k}`} scroll={false} aria-current={k === soul ? "page" : undefined} style={{ ["--rn" as string]: SOULS[k] }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/objectives/souls/dragon-${k}.png?v=${SOUL_ART}`} alt="" width={52} height={52} />
              <b>{short[k]}</b>
              <small>{pct(x.winRate)}</small>
            </Link>
          );
        })}
      </nav>

      <article className="sla-focus">
        <div className="sla-hero">
          <div className="sla-text">
            <p className="rn-kicker">{t.kicker}</p>
            <h2>{t.name[soul]}</h2>
            <p className="sla-does">{t.does[soul]}</p>
            <dl className="sla-stats">
              <div><dt>{t.wins}</dt><dd>{pct(s.winRate)}</dd><small>{t.winsSub}</small></div>
              <div><dt>{t.games}</dt><dd>{n(s.games)}</dd><small>{t.gamesSub}</small></div>
              <div><dt>{t.bestN}</dt><dd>{n(s.users.length)}</dd><small>{t.bestNSub(n(s.champions))}</small></div>
            </dl>
            <p className="sla-rank">{t.rank(s.rank)}</p>
          </div>
          {LOCAL_3D
            ? <Model3D src={soulModel(soul)} poster={`/objectives/souls/full-${soul}.webp`} posterClass="sla-dragon" />
            // eslint-disable-next-line @next/next/no-img-element
            : <img className="sla-dragon" src={`/objectives/souls/full-${soul}.webp`} alt="" />}
        </div>

        <section className="rn-users sla-users">
          <h3>{t.users}<small>{t.usersSub(t.name[soul], 30)}</small></h3>
          {s.users.length === 0 ? <p className="rn-none">{t.none}</p> : (
            <ol>
              {s.users.slice(0, USERS).map((u) => {
                const c = championById(u.id);
                return c && (
                  <li key={u.id}>
                    <Link href={`/build/${c.id}#souls`} title={t.open(c.name)}>
                      <Icon kind="champion" id={c.id} alt="" size={52} className="rounded-xl" />
                      <span className="rn-user-name"><b>{c.name}</b><span>{t.gamesN(n(u.games))}</span></span>
                      <span className="rn-user-num"><b>{pct(u.winRate)}</b><em>{t.wr}</em></span>
                      <span className="rn-bar" aria-hidden><i style={{ width: `${u.winRate * 100}%` }} /></span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </article>
    </div>
  );
}
