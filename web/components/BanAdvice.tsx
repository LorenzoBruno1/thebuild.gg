import { championByKey } from "@/lib/dd";
import type { Lang } from "@/lib/i18n";
import { loadMatchups, type Elo } from "@/lib/matchups";
import type { Role } from "@/lib/recommend";

/** One ranked solo game, as "What to ban" reads it: my champion and position, and the enemy lane opponents (both bot laners for a bot laner). */
export type BanGame = { end: number; win: boolean; champ: number; role: string; foes: { champ: number; role: string }[] };

/** The enemy players a position plays its lane against: the other bot laners for a bot laner, the same position otherwise. */
export const laneFoes = (role: string, enemies: { championId: number; teamPosition: string }[]) =>
  enemies.filter((p) => p.teamPosition && (role === "BOTTOM" || role === "UTILITY" ? p.teamPosition === "BOTTOM" || p.teamPosition === "UTILITY" : p.teamPosition === role))
    .map((p) => ({ champ: p.championId, role: p.teamPosition }));

/** A champion played this many times at one position is read alone (with the duel numbers of all players); below, the whole position is read. */
const MAIN_GAMES = 8;
/** How many games the general duel numbers weigh against the player's own: with 2 to 5 games per opponent, chance alone moves a lot. */
const PRIOR = 4;
/** A general duel is used from this many games. */
const MIN_DUEL = 30;
const ELO_OF: Record<string, Elo> = { PLATINUM: "platinum", EMERALD: "emerald", DIAMOND: "diamond", MASTER: "master", GRANDMASTER: "master", CHALLENGER: "master" };

const POS = { fr: { TOP: "top", JUNGLE: "jungle", MIDDLE: "mid", BOTTOM: "ADC", UTILITY: "support" }, en: { TOP: "top", JUNGLE: "jungle", MIDDLE: "mid", BOTTOM: "ADC", UTILITY: "support" } } as Record<Lang, Record<string, string>>;
const TXT = {
  en: {
    title: "What to ban",
    sub: (who: string, n: number) => `${who}, over your last ${n} ranked solo games: the lane opponents you lose to most.`,
    with: (champ: string, pos: string) => `With ${champ} ${pos}`, as: (pos: string) => `As ${pos}`,
    foePos: (role: string) => (role === "UTILITY" ? "Enemy support" : role === "BOTTOM" ? "Enemy ADC" : "Lane opponent"),
    wins: (foe: string) => `wins against ${foe}`,
    record: (w: number, n: number) => `${w} win${w === 1 ? "" : "s"} out of ${n} games`,
    why: "Why this ban",
    often: (foe: string, every: number) => (every <= 1 ? `You meet ${foe} almost every game.` : `You meet ${foe} about one game in ${every}.`),
    duel: (me: string, pct: string, foe: string, where: string) => `${me} wins ${pct} of duels against ${foe} in general (${where}).`,
    duelOk: "The duel itself is fine: what goes wrong is in your games.",
    noDuel: (foe: string) => `${foe} does not play your position: only your games count.`,
    all: "Every lane opponent met twice or more",
    once: (n: number) => `and ${n} met once`,
    note: "Few games against each one, so chance weighs a lot: the order also uses the general duel numbers when we have them.",
    none: "No lane opponent beats you more than usual: ban whatever you least like to face.",
    where: { master: "Master+", diamond: "Diamond+", emerald: "Emerald+", platinum: "Platinum+", all: "all ranks" } as Record<Elo, string>,
  },
  fr: {
    title: "Quoi bannir",
    sub: (who: string, n: number) => `${who}, sur tes ${n} dernières parties classées : les adversaires de lane contre qui tu perds le plus.`,
    with: (champ: string, pos: string) => `Avec ${champ} ${pos}`, as: (pos: string) => `En ${pos}`,
    foePos: (role: string) => (role === "UTILITY" ? "Support adverse" : role === "BOTTOM" ? "ADC adverse" : "En face"),
    wins: (foe: string) => `de victoires contre ${foe}`,
    record: (w: number, n: number) => `${w} victoire${w > 1 ? "s" : ""} sur ${n} parties`,
    why: "Pourquoi ce ban",
    often: (foe: string, every: number) => (every <= 1 ? `Tu tombes contre ${foe} presque à chaque partie.` : `Tu tombes contre ${foe} environ une partie sur ${every}.`),
    duel: (me: string, pct: string, foe: string, where: string) => `${me} gagne ${pct} de ses duels contre ${foe} en général (${where}).`,
    duelOk: "Le duel est jouable : ce qui coince est dans tes parties.",
    noDuel: (foe: string) => `${foe} ne joue pas à ton poste : seules tes parties comptent.`,
    all: "Tous tes adversaires de lane, croisés 2 fois ou plus",
    once: (n: number) => `et ${n} croisés une seule fois`,
    note: "Peu de parties contre chacun, donc le hasard pèse : le classement tient aussi compte des stats générales du duel quand on les a.",
    none: "Aucun adversaire de lane ne te fait perdre plus que d'habitude : bannis ce que tu aimes le moins affronter.",
    where: { master: "Master+", diamond: "Diamant+", emerald: "Émeraude+", platinum: "Platine+", all: "tous rangs" } as Record<Elo, string>,
  },
};

const pct = (x: number, lang: Lang) => `${Math.round(x * 100)}${lang === "fr" ? " %" : "%"}`;

type Foe = { champ: number; role: string; n: number; w: number; results: boolean[]; prior: number | null; adj: number; harm: number };

/**
 * What to ban: the player's own results against each lane opponent over their last ranked solo games, worst first.
 * Each opponent's win rate is pulled toward a prior (the general duel numbers of the player's champion when the
 * opponent plays the same position, else the player's own win rate) by PRIOR games, so two unlucky games cannot top the
 * list. A ban is worth it when the opponent is met often and beaten less than usual: games met × (usual win rate − pulled win rate).
 */
export async function BanAdvice({ games, tier, lang }: { games: BanGame[]; tier: string | null; lang: Lang }) {
  const t = TXT[lang];
  if (games.length < 10) return null;
  // The scope: the most played champion at its position, or the whole position when no champion has enough games.
  const pairs = new Map<string, number>();
  for (const g of games) pairs.set(`${g.champ}:${g.role}`, (pairs.get(`${g.champ}:${g.role}`) ?? 0) + 1);
  const [mainKey, mainN] = [...pairs].sort((a, b) => b[1] - a[1])[0];
  const [mainChamp, mainRole] = mainKey.split(":");
  const byChamp = mainN >= MAIN_GAMES;
  const roleN = games.filter((g) => g.role === mainRole).length;
  const scope = games.filter((g) => g.role === mainRole && (!byChamp || g.champ === Number(mainChamp))).sort((a, b) => a.end - b.end);
  const me = byChamp ? championByKey(mainChamp) : null;
  if (scope.length < 10 && roleN < 10) return null;
  const usual = scope.filter((g) => g.win).length / scope.length;

  const elo = ELO_OF[tier ?? ""] ?? "all";
  const duels = me ? (await loadMatchups(me.id, elo))?.roles[mainRole as Role] ?? {} : {};
  const seen = new Map<number, { roles: string[]; results: boolean[] }>();
  for (const g of scope) for (const f of g.foes) {
    const e = seen.get(f.champ) ?? { roles: [], results: [] };
    e.roles.push(f.role); e.results.push(g.win); seen.set(f.champ, e);
  }
  const foes: Foe[] = [...seen].flatMap(([champ, e]) => {
    const c = championByKey(champ);
    if (!c) return [];
    const role = e.roles.sort((a, b) => e.roles.filter((r) => r === b).length - e.roles.filter((r) => r === a).length)[0];
    const n = e.results.length, w = e.results.filter(Boolean).length;
    const d = role === mainRole ? duels[c.id] : undefined;
    const prior = d && d.g >= MIN_DUEL ? d.w / d.g : null;
    const adj = (w + PRIOR * (prior ?? usual)) / (n + PRIOR);
    return [{ champ, role, n, w, results: e.results, prior, adj, harm: n * (usual - adj) }];
  });
  const met = foes.filter((f) => f.n >= 2).sort((a, b) => a.adj - b.adj || b.n - a.n);
  const picks = met.filter((f) => f.harm > 0).sort((a, b) => b.harm - a.harm).slice(0, 3);
  const once = foes.length - met.length;
  const pos = POS[lang][mainRole] ?? mainRole.toLowerCase();
  const who = me ? t.with(me.name, pos) : t.as(pos);

  return (
    <section className="rounded-lg glass ring-1 ring-white/[0.08] ct bn">
      <header className="ct-head">
        <h2 className="aa-title">{t.title}</h2>
        <p className="aa-sub">{t.sub(who, scope.length)}</p>
      </header>
      {picks.length ? (
        <ul className="ct-grid">
          {picks.map((f) => {
            const c = championByKey(f.champ)!;
            // The general duel when we have it; a bot laner of the other bot position has none, so only the player's games count.
            const why = [
              t.often(c.name, Math.round(scope.length / f.n)),
              f.prior != null && me ? t.duel(me.name, pct(f.prior, lang), c.name, t.where[elo]) : me && f.role !== mainRole ? t.noDuel(c.name) : null,
              f.prior != null && f.prior >= 0.5 ? t.duelOk : null,
            ].filter(Boolean) as string[];
            return (
              <li key={f.champ} className="bn-card">
                <span className="ct-top">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/dd/champion/${c.id}.webp`} alt="" width={48} height={48} />
                  <b className="ct-name">{c.name}</b>
                  <span className="bn-pos">{t.foePos(f.role)}</span>
                </span>
                <span className="ct-wr"><b>{pct(f.w / f.n, lang)}</b>{t.wins(c.name)} · {t.record(f.w, f.n)}</span>
                <Dots results={f.results} />
                <span className="ct-why">
                  <em>{t.why}</em>
                  {why.map((w) => <span key={w}>{w}</span>)}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="bn-none">{t.none}</p>
      )}
      {met.length > 0 && (
        <div className="bn-all">
          <p className="bn-all-title">{t.all}{once > 0 && <span> · {t.once(once)}</span>}</p>
          <ul>
            {met.map((f) => {
              const c = championByKey(f.champ)!;
              return (
                <li key={f.champ} title={`${c.name} · ${t.record(f.w, f.n)}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/dd/champion/${c.id}.webp`} alt="" width={26} height={26} loading="lazy" />
                  <span className="bn-all-name">{c.name}</span>
                  <Dots results={f.results} />
                  <b>{f.w}/{f.n}</b>
                </li>
              );
            })}
          </ul>
          <p className="bn-note">{t.note}</p>
        </div>
      )}
    </section>
  );
}

/** Each game against the opponent, oldest first: blue a win, red a loss. */
function Dots({ results }: { results: boolean[] }) {
  return <span className="bn-dots" aria-hidden>{results.map((w, i) => <i key={i} className={w ? "is-w" : ""} />)}</span>;
}
