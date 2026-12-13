import { championByKey, loadBuild } from "@/lib/dd";
import { getMastery, getSoloRank, type Participant } from "@/lib/riot";
import { odds, rankFromScore, type OddsFactor, type OddsPlayer } from "@/lib/odds";
import type { Role } from "@/lib/recommend";
import { fmt, type Lang } from "@/lib/i18n";

const T = {
  en: {
    title: "Chances of winning", sub: "before the first minion, from the draft and the ten players",
    you: "Your team", them: "Enemy team", even: "Even", ahead: "for you", behind: "for them",
    factor: { champions: "Champions", lanes: "Lane matchups", ranks: "Ranks", form: "Season win rates", mastery: "Champion mastery", side: "Map side" } as Record<OddsFactor, string>,
    short: { champions: "Picks", lanes: "Lanes", ranks: "Ranks", form: "Season", mastery: "Mastery", side: "Side" } as Record<OddsFactor, string>, estimate: "estimate",
    champions: (a: string, b: string) => `Average win rate of the picks: ${a} against ${b}`,
    lane: (a: string, b: string, wr: string, g: string) => `${a} against ${b}: ${wr} over ${g} games`,
    noLane: "No matchup with enough games",
    ranks: (a: string, b: string) => `Average rank: ${a} against ${b}`,
    noRanks: "Too few known ranks to compare",
    form: (a: string, b: string) => `Average win rate this season: ${a} against ${b}`,
    newTo: (names: string) => `New to the champion: ${names}`, noNew: "Nobody is new to their champion", theirs: "enemy", yours: "ally",
    blue: "You are on the blue side, which wins slightly more often", red: "You are on the red side, which wins slightly less often",
    note: (n: number) => `An estimate, not a prediction: the weights are set by hand and ${n} of 10 ranks are known. The game itself decides.`,
    tier: (t: string) => t[0] + t.slice(1).toLowerCase(), pts: "pts", pt: "pt",
  },
  fr: {
    title: "Chances de victoire", sub: "avant le premier sbire, d'après la draft et les dix joueurs",
    you: "Ton équipe", them: "Équipe adverse", even: "Égal", ahead: "pour toi", behind: "pour eux",
    factor: { champions: "Champions", lanes: "Duels de lane", ranks: "Rangs", form: "Victoires cette saison", mastery: "Maîtrise du champion", side: "Côté de la carte" } as Record<OddsFactor, string>,
    short: { champions: "Picks", lanes: "Duels", ranks: "Rangs", form: "Saison", mastery: "Maîtrise", side: "Côté" } as Record<OddsFactor, string>, estimate: "estimation",
    champions: (a: string, b: string) => `Taux de victoire moyen des champions : ${a} contre ${b}`,
    lane: (a: string, b: string, wr: string, g: string) => `${a} contre ${b} : ${wr} sur ${g} parties`,
    noLane: "Aucun duel avec assez de parties",
    ranks: (a: string, b: string) => `Rang moyen : ${a} contre ${b}`,
    noRanks: "Trop peu de rangs connus pour comparer",
    form: (a: string, b: string) => `Taux de victoire moyen cette saison : ${a} contre ${b}`,
    newTo: (names: string) => `Découvre son champion : ${names}`, noNew: "Personne ne découvre son champion", theirs: "en face", yours: "chez toi",
    blue: "Tu es côté bleu, qui gagne un peu plus souvent", red: "Tu es côté rouge, qui gagne un peu moins souvent",
    note: (n: number) => `Une estimation, pas une prédiction : les poids sont réglés à la main et ${n} rangs sur 10 sont connus. C'est la partie qui décide.`,
    tier: (t: string) => ({ IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant", MASTER: "Maître" } as Record<string, string>)[t] ?? t, pts: "pts", pt: "pt",
  },
};
const FACTORS: OddsFactor[] = ["champions", "lanes", "ranks", "form", "mastery", "side"];

/** The pre-game win estimate of the live-game page. Looks up ranks and mastery itself: wrap it in <Suspense>. */
export async function WinOdds({ allies, enemies, roles, platform, blueSide, lang }: {
  /** Both teams in the same role order, so that index i faces index i. */
  allies: Participant[]; enemies: Participant[]; roles: (Role | undefined)[]; platform: string; blueSide: boolean; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  const player = async (p: Participant, i: number, foe?: Participant): Promise<OddsPlayer | null> => {
    const c = championByKey(p.championId);
    if (!c) return null;
    const known = !p.bot && !!p.puuid; // streamer mode: never looked up
    const [build, rank, mastery] = await Promise.all([
      loadBuild(c.id).catch(() => null),
      known ? getSoloRank(platform, p.puuid!).catch(() => null) : null,
      known ? getMastery(platform, p.puuid!, p.championId).catch(() => undefined) : undefined,
    ]);
    const role = roles[i] && build?.roles[roles[i]!];
    const vs = foe && role ? role.vs[String(foe.championId)] : undefined;
    return {
      name: c.name,
      champ: role ? { winRate: role.winRate, games: role.games } : undefined,
      lane: vs && foe ? { winRate: vs.winRate, games: vs.games, foe: championByKey(foe.championId)?.name ?? "" } : undefined,
      rank, mastery,
    };
  };
  const [mine, theirs] = await Promise.all([Promise.all(allies.map((p, i) => player(p, i, enemies[i]))), Promise.all(enemies.map((p, i) => player(p, i)))]);
  if (mine.some((p) => !p) || theirs.some((p) => !p) || mine.length !== 5 || theirs.length !== 5) return null;
  const o = odds(mine as OddsPlayer[], theirs as OddsPlayer[], blueSide);

  const pct = (x: number | null) => (x === null ? "?" : f.pct(x, 1));
  const rankName = (s: number | null) => { if (s === null) return "?"; const r = rankFromScore(s); return `${t.tier(r.tier)}${r.rank ? ` ${r.rank}` : ""}`; };
  const top = o.lanes.length ? (Math.abs(o.lanes[0].z) >= Math.abs(o.lanes.at(-1)!.z) ? o.lanes[0] : o.lanes.at(-1)!) : null;
  const fresh = [...o.newTo.ally.map((n) => `${n} (${t.yours})`), ...o.newTo.enemy.map((n) => `${n} (${t.theirs})`)];
  const why: Record<OddsFactor, string> = {
    champions: t.champions(pct(o.avgChamp.ally), pct(o.avgChamp.enemy)),
    lanes: top ? t.lane(top.name, top.foe, f.pct(top.winRate, 0), f.n(top.games)) : t.noLane,
    ranks: o.parts.ranks !== 0 || (o.avgRank.ally !== null && o.avgRank.enemy !== null && o.ranked >= 6) ? t.ranks(rankName(o.avgRank.ally), rankName(o.avgRank.enemy)) : t.noRanks,
    form: o.avgForm.ally !== null && o.avgForm.enemy !== null ? t.form(pct(o.avgForm.ally), pct(o.avgForm.enemy)) : t.noRanks,
    mastery: fresh.length ? t.newTo(fresh.join(", ")) : t.noNew,
    side: blueSide ? t.blue : t.red,
  };
  const you = Math.round(o.chance * 100);
  return (
    <section className="wo" aria-label={t.title}>
      <p className="wo-head"><span>{t.title}</span><em title={t.note(o.ranked)}>{t.estimate}</em></p>
      <div className="wo-main" role="img" aria-label={`${t.you} ${you} %, ${t.them} ${100 - you} %`}>
        <b className="is-ally">{you} %</b>
        <span className="wo-bar"><i style={{ width: `${you}%` }} /></span>
        <b className="is-enemy">{100 - you} %</b>
      </div>
      {/* One dot per factor: its colour says which team it favours, its size how much. The sentence is in the tooltip. */}
      <ul className="wo-dots">
        {FACTORS.map((k) => {
          const pts = o.parts[k] * 25, n = Math.abs(Math.round(pts));
          const tone = Math.abs(pts) < 0.5 ? "even" : pts > 0 ? "ally" : "enemy";
          const verdict = tone === "even" ? t.even : `${f.n(n)} ${n > 1 ? t.pts : t.pt} ${pts > 0 ? t.ahead : t.behind}`;
          return (
            <li key={k} className={`is-${tone}`} title={`${t.factor[k]} · ${verdict}\n${why[k]}`}>
              <i style={{ "--s": `${Math.min(14, 6 + 2 * Math.abs(pts))}px` } as React.CSSProperties} />
              <span>{t.short[k]}</span>
              <span className="sr-only">{verdict}. {why[k]}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
