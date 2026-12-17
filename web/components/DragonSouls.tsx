import { Fragment } from "react";
import SOUL_DATA from "@/data/souls.json";
import { dict, fmt, type Lang } from "@/lib/i18n";

/**
 * Its own section of the champion page, under the statistics: the win rate when the champion's team takes each dragon soul,
 * best first, from our high-elo games (data/souls.json, written by souls.py, all roles together). Each soul has its dragon's
 * colour and portrait (public/objectives/souls/dragon-*.png); the best one, or those tied with it, keeps that colour on its
 * win rate and is named under the title. Hidden until three souls have enough games.
 */
const SOULS = { cloud: "#a9d4f5", mountain: "#c9a184", infernal: "#f0843c", ocean: "#72d3c2", hextech: "#74bfe6", chemtech: "#a6d14b" } as const;
type Soul = keyof typeof SOULS;
/** Bump when a portrait changes, so browsers drop the old picture. */
const SOUL_ART = 3;
/** A soul is shown only with this many games, so its win rate means something. */
const SOUL_MIN = 30;

const T = dict({
  title: "Dragon souls", sub: "Win rate when your team takes the soul",
  soul: { cloud: "Cloud", mountain: "Mountain", infernal: "Infernal", ocean: "Ocean", hextech: "Hextech", chemtech: "Chemtech" } as Record<Soul, string>,
  best: (c: string, many: boolean) => `Best soul${many ? "s" : ""} for ${c}:`,
  and: " and ",
  gamesN: (n: string) => `${n} games`,
}, {
  fr: {
    title: "Âmes de dragon", sub: "Taux de victoire quand ton équipe prend l'âme",
    soul: { cloud: "Nuage", mountain: "Montagne", infernal: "Infernal", ocean: "Océan", hextech: "Hextech", chemtech: "Chemtech" },
    best: (c, many) => `${many ? "Meilleures âmes" : "Meilleure âme"} pour ${c} :`,
    and: " et ",
    gamesN: (n) => `${n} parties`,
  },
});

export function DragonSouls({ championId, championName, lang }: { championId: string; championName: string; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  const data = (SOUL_DATA as { champions: Record<string, Partial<Record<Soul, { games: number; winRate: number }>>> }).champions[championId] ?? {};
  const souls = (Object.keys(SOULS) as Soul[]).flatMap((k) => { const x = data[k]; return x && x.games >= SOUL_MIN ? [{ k, ...x }] : []; }).sort((a, b) => b.winRate - a.winRate);
  if (souls.length < 3) return null;
  // The best soul, or every soul tied with it once rounded to the tenth of a percent shown.
  const best = souls.filter((x) => Math.round(x.winRate * 1000) === Math.round(souls[0].winRate * 1000));

  return (
    <section id="souls" className="card cs scroll-mt-20 p-4 sm:p-6">
      <h2 className="hud"><span className="hud-n auto" />{t.title}<span className="text-xs font-normal text-mute">{t.sub}</span></h2>
      <p className="sl-best">
        {t.best(championName, best.length > 1)}{" "}
        {best.map((x, i) => <Fragment key={x.k}>{i > 0 && (i === best.length - 1 ? t.and : ", ")}<b style={{ color: SOULS[x.k] }}>{t.soul[x.k]}</b></Fragment>)}
      </p>
      <ul className="cs-souls">
        {souls.map((x) => (
          <li key={x.k} className={best.includes(x) ? "is-best" : undefined} style={{ "--s": SOULS[x.k] } as React.CSSProperties} title={t.gamesN(f.n(x.games))}>
            <img src={`/objectives/souls/dragon-${x.k}.png?v=${SOUL_ART}`} alt="" width={64} height={64} />
            <span className="cs-soul-name">{t.soul[x.k]}</span>
            <b>{f.pct(x.winRate)}</b>
            <small>{t.gamesN(f.n(x.games))}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
