import Link from "next/link";
import { Fragment } from "react";
import SOUL_DATA from "@/data/souls.json";
import { dict, fmt, type Lang } from "@/lib/i18n";

/**
 * Its own section of the champion page, under the statistics: the win rate when the champion's team takes each dragon soul,
 * best first, from our high-elo games (data/souls.json, written by souls.py, all roles together). Each soul has its dragon's
 * colour and portrait (public/objectives/souls/dragon-*.png); the best one, or those tied with it, keeps that colour on its
 * win rate and is named under the title. All six souls are always there (Emma, 2026-12-30): one with fewer games than
 * SOUL_MIN is shown dimmed, its win rate in grey, and never counts as the best. Each soul opens its own page (/dragon-soul/…).
 */
export const SOULS = { cloud: "#a9d4f5", mountain: "#c9a184", infernal: "#f0843c", ocean: "#72d3c2", hextech: "#74bfe6", chemtech: "#a6d14b" } as const;
export type Soul = keyof typeof SOULS;
export const SOUL_KEYS = Object.keys(SOULS) as Soul[];
/** Bump when a portrait changes, so browsers drop the old picture. */
export const SOUL_ART = 3;
/** A soul is shown only with this many games, so its win rate means something. */
const SOUL_MIN = 30;

type SoulRow = { k: Soul; games: number; winRate: number };
export const SOUL_TABLE = SOUL_DATA as { games: number; champions: Record<string, Partial<Record<Soul, { games: number; winRate: number }>>> };
/** A champion's souls with enough games, best first; empty when fewer than three qualify (the block is then hidden). */
export function soulsOf(championId: string): SoulRow[] {
  const data = SOUL_TABLE.champions[championId] ?? {};
  const souls = SOUL_KEYS.flatMap((k) => { const x = data[k]; return x && x.games >= SOUL_MIN ? [{ k, ...x }] : []; }).sort((a, b) => b.winRate - a.winRate);
  return souls.length < 3 ? [] : souls;
}
/** The best soul, or every soul tied with it once rounded to the tenth of a percent shown. */
export const bestOf = (souls: SoulRow[]) => souls.filter((x) => Math.round(x.winRate * 1000) === Math.round(souls[0].winRate * 1000));

export const SOUL_T = dict({
  title: "Dragon souls", sub: "Win rate when your team takes the soul",
  soul: { cloud: "Cloud", mountain: "Mountain", infernal: "Infernal", ocean: "Ocean", hextech: "Hextech", chemtech: "Chemtech" } as Record<Soul, string>,
  best: (c: string, many: boolean) => `Best soul${many ? "s" : ""} for ${c}:`,
  and: " and ",
  gamesN: (n: string) => `${n} games`,
  few: "Few games: a rough figure",
  none: "no games",
  open: (s: string) => `What the ${s} soul does, and who it suits best`,
}, {
  fr: {
    title: "Âmes de dragon", sub: "Taux de victoire quand ton équipe prend l'âme",
    soul: { cloud: "Nuage", mountain: "Montagne", infernal: "Infernal", ocean: "Océan", hextech: "Hextech", chemtech: "Chemtech" },
    best: (c, many) => `${many ? "Meilleures âmes" : "Meilleure âme"} pour ${c} :`,
    and: " et ",
    gamesN: (n) => `${n} parties`,
    few: "Peu de parties : chiffre indicatif",
    none: "aucune partie",
    open: (s) => `Ce que fait l'âme ${s}, et à qui elle va le mieux`,
  },
});

export function DragonSouls({ championId, championName, lang }: { championId: string; championName: string; lang: Lang }) {
  const t = SOUL_T[lang], f = fmt(lang);
  const data = SOUL_TABLE.champions[championId] ?? {};
  const rows = SOUL_KEYS.map((k) => ({ k, games: data[k]?.games ?? 0, winRate: data[k]?.winRate ?? 0 }));
  if (!rows.some((x) => x.games)) return null;
  // Souls with enough games first, best first; then the dimmed ones, the same way.
  const sure = rows.filter((x) => x.games >= SOUL_MIN).sort((a, b) => b.winRate - a.winRate);
  const souls = [...sure, ...rows.filter((x) => x.games < SOUL_MIN).sort((a, b) => b.games && a.games ? b.winRate - a.winRate : b.games - a.games)];
  const best = sure.length ? bestOf(sure) : [];

  return (
    <section id="souls" className="card cs scroll-mt-20 p-4 sm:p-6">
      <h2 className="hud"><span className="hud-n auto" />{t.title}<span className="text-xs font-normal text-mute">{t.sub}</span></h2>
      {best.length > 0 && (
        <p className="sl-best">
          {t.best(championName, best.length > 1)}{" "}
          {best.map((x, i) => <Fragment key={x.k}>{i > 0 && (i === best.length - 1 ? t.and : ", ")}<b style={{ color: SOULS[x.k] }}>{t.soul[x.k]}</b></Fragment>)}
        </p>
      )}
      <ul className="cs-souls">
        {souls.map((x) => (
          <li key={x.k} className={best.includes(x) ? "is-best" : x.games < SOUL_MIN ? "is-few" : undefined} style={{ "--s": SOULS[x.k] } as React.CSSProperties}>
            <Link href={`/dragon-soul/${x.k}`} title={x.games < SOUL_MIN ? `${t.open(t.soul[x.k])}. ${t.few}.` : t.open(t.soul[x.k])}>
              <img src={`/objectives/souls/dragon-${x.k}.png?v=${SOUL_ART}`} alt="" width={64} height={64} />
              <span className="cs-soul-name">{t.soul[x.k]}</span>
              <b>{x.games ? f.pct(x.winRate) : "–"}</b>
              <small>{x.games ? t.gamesN(f.n(x.games)) : t.none}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
