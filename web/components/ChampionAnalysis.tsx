import Link from "next/link";
import { Icon } from "./Icon";
import { CountUp } from "./CountUp";
import { bannerSrc } from "@/lib/skins";
import type { Lang } from "@/lib/i18n";

/** One champion over the ranked solo games of the last twelve months, plus what the 20 most recent games add. */
export type ChampStat = {
  key: number; id: string; name: string;
  games: number; wins: number; k: number; d: number; a: number; dur: number;
  role: string; lp: number; last: number; form: boolean[]; blue: [number, number]; red: [number, number];
  rank?: { rank: number; total: number };
  recent?: { n: number; score: number; cs: number; kp: number; build?: number };
};
export type ChampSort = "games" | "wr" | "kda" | "lp";

const ROLE: Record<string, [string, string]> = { TOP: ["Top", "Top"], JUNGLE: ["Jungle", "Jungle"], MIDDLE: ["Mid", "Mid"], BOTTOM: ["Bot", "ADC"], UTILITY: ["Support", "Support"] };
const kda = (c: ChampStat) => (c.k + c.a) / Math.max(1, c.d);
const wr = (c: ChampStat) => c.wins / Math.max(1, c.games);

/** The Champions tab of a profile: three highlights on shared lines, then one card per champion played. */
export function ChampionAnalysis({ champs, sort, href, lang, now, total, reading }: { champs: ChampStat[]; sort: ChampSort; href: (s: ChampSort) => string; lang: Lang; now: number; total: number; reading: boolean }) {
  const tr = (en: string, fr: string) => (lang === "fr" ? fr : en);
  const nf = (v: number, digits = 0) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
  const pct = (v: number) => `${nf(100 * v)}${lang === "fr" ? " %" : "%"}`;
  const W = tr("W", "V"), Lo = tr("L", "D");
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  const ago = (t: number) => {
    const h = (now - t) / 3_600_000;
    if (h < 24) return tr(`${Math.max(1, Math.round(h))} h ago`, `il y a ${Math.max(1, Math.round(h))} h`);
    const dd = Math.round(h / 24);
    return dd < 60 ? tr(`${dd} d ago`, `il y a ${dd} j`) : tr(`${Math.round(dd / 30)} mo ago`, `il y a ${Math.round(dd / 30)} mois`);
  };
  if (!champs.length) {
    return (
      <section className="rounded-lg glass p-6 ring-1 ring-white/[0.08]">
        <h2 className="cap text-[11px] font-bold tracking-wider text-label">Champions</h2>
        <p className="mt-2 text-sm text-mute">{reading
          ? tr("The ranked solo games of the last twelve months are being read. Reload in a minute.", "Les parties classées solo des douze derniers mois sont en cours de lecture. Recharge dans une minute.")
          : tr("No ranked solo game in the last twelve months.", "Aucune partie classée solo sur les douze derniers mois.")}</p>
      </section>
    );
  }
  const by: Record<ChampSort, (c: ChampStat) => number> = { games: (c) => c.games, wr, kda, lp: (c) => c.lp };
  // Rates on a handful of games mean little: for those sorts, champions under five games go last.
  const solid = (c: ChampStat) => (sort === "games" || sort === "lp" || c.games >= 5 ? 1 : 0);
  const list = [...champs].sort((a, b) => solid(b) - solid(a) || by[sort](b) - by[sort](a) || b.games - a.games);
  const most = [...champs].sort((a, b) => b.games - a.games)[0];
  const pool = champs.filter((c) => c.games >= 10).length ? champs.filter((c) => c.games >= 10) : champs.filter((c) => c.games >= 5).length ? champs.filter((c) => c.games >= 5) : champs;
  const best = [...pool].sort((a, b) => wr(b) - wr(a) || b.games - a.games)[0];
  const earner = [...champs].sort((a, b) => b.lp - a.lp)[0];
  const lpText = (v: number) => `${v >= 0 ? "+" : "−"}${nf(Math.abs(v))} LP`;
  const high = (title: string, c: ChampStat, value: React.ReactNode, foot: string, tone = "") => (
    <div className="top-col ca-high" style={{ "--art": `url(${bannerSrc(c.id)})` } as React.CSSProperties}>
      <h2 className="top-title cap text-[11px] font-bold tracking-wider text-label">{title}</h2>
      <div className="mt-2.5 flex items-center gap-3">
        <span className="pt" style={{ width: 48, height: 48, borderRadius: 12 }}><Icon link kind="champion" id={c.id} alt={c.name} size={48} /></span>
        <div className="min-w-0">
          <p className="truncate text-[17px] font-extrabold leading-tight">{c.name}</p>
          <p className={`text-[26px] font-extrabold leading-none tracking-tight tabular-nums ${tone}`} style={{ marginTop: 3 }}>{value}</p>
        </div>
      </div>
      <p className="top-foot text-[11.5px] tabular-nums text-mute" style={{ paddingTop: 0 }}>{foot}</p>
    </div>
  );
  const SORTS: [ChampSort, string][] = [["games", tr("Games", "Parties")], ["wr", tr("Win rate", "Victoires")], ["kda", "KDA"], ["lp", "LP"]];
  const stat = (label: string, value: React.ReactNode, sub: React.ReactNode, tone = "") => (
    <div className="min-w-0">
      <p className="cap truncate text-[10px] font-bold tracking-wider text-mute">{label}</p>
      <p className={`mt-1 truncate text-[21px] font-extrabold leading-none tracking-tight tabular-nums ${tone}`}>{value}</p>
      <p className="mt-1.5 truncate text-[11px] tabular-nums text-mute">{sub}</p>
    </div>
  );
  return (
    <>
      <section className="rounded-lg glass grid ring-1 ring-white/[0.08] md:grid-cols-3">
        {high(tr("Most played", "Le plus joué"), most, <><CountUp to={most.games} /> <span className="text-[13px] font-bold text-mute">{tr("games", "parties")}</span></>, `${pct(wr(most))} ${tr("wins", "de victoires")} · ${most.wins}${W} - ${most.games - most.wins}${Lo}`)}
        {high(tr("Best win rate", "Meilleur taux de victoire"), best, pct(wr(best)), `${best.wins}${W} - ${best.games - best.wins}${Lo} · ${nf(kda(best), 2)} KDA`, "ink-win")}
        {high(tr("Most LP earned", "Le plus rentable"), earner, lpText(earner.lp), tr(`over ${earner.games} games (estimate)`, `sur ${earner.games} parties (estimation)`), earner.lp >= 0 ? "ink-win" : "ink-loss")}
      </section>

      <div className="flex flex-wrap items-center gap-3 px-1">
        <h2 className="text-[17px] font-extrabold">{tr(`${champs.length} champions played`, `${champs.length} champions joués`)}</h2>
        <span className="mr-auto text-[12px] text-mute">{tr(`Ranked solo, last 12 months · ${total} games`, `Classé solo, 12 derniers mois · ${total} parties`)}</span>
        <nav aria-label={tr("Sort", "Trier")} className="flex items-center gap-1 text-[12.5px] font-semibold">
          <span className="mr-1 text-mute">{tr("Sort by", "Trier par")}</span>
          {SORTS.map(([s, label]) => (
            <Link key={s} href={href(s)} scroll={false} aria-current={s === sort ? "true" : undefined} className={`nav-pill ${s === sort ? "is-on" : ""}`} style={{ height: 30, padding: "0 12px" }}>{label}</Link>
          ))}
        </nav>
      </div>

      <ul className="space-y-1.5">
        {list.map((c) => {
          const w = wr(c), few = c.games < 5;
          const side = (x: [number, number]) => (x[0] ? pct(x[1] / x[0]) : "–");
          return (
            <li key={c.key} className="ca-card row-in" style={{ "--art": `url(${bannerSrc(c.id)})` } as React.CSSProperties}>
              <div className="ca-id">
                <span className="pt" style={{ width: 52, height: 52, borderRadius: 12 }}><Icon link kind="champion" id={c.id} alt={c.name} size={52} /></span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2">
                    <span className="truncate text-[17px] font-extrabold leading-tight">{c.name}</span>
                    {c.rank && <span className="champ-rank" title={tr(`Rank ${c.rank.rank} of ${c.rank.total} tracked players on this champion`, `${c.rank.rank}ᵉ sur ${c.rank.total} joueurs suivis sur ce champion`)}>#{c.rank.rank}</span>}
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px] text-mute">{ROLE[c.role]?.[lang === "fr" ? 1 : 0] ?? "–"} · {ago(c.last)}</p>
                </div>
              </div>
              <div className="ca-stats">
                {stat(tr("Games", "Parties"), nf(c.games), `${c.wins}${W} - ${c.games - c.wins}${Lo}`)}
                <div className="min-w-0">
                  <p className="cap truncate text-[10px] font-bold tracking-wider text-mute">{tr("Win rate", "Victoires")}</p>
                  <p className={`mt-1 text-[21px] font-extrabold leading-none tracking-tight tabular-nums ${few ? "text-mute" : w >= 0.5 ? "ink-win" : "ink-loss"}`}>{pct(w)}</p>
                  <span className="wr-bar" style={{ marginTop: 9, maxWidth: 88 }}><span style={{ width: `${100 * w}%` }} /></span>
                </div>
                {stat("KDA", nf(kda(c), 2), <>{nf(c.k / c.games, 1)} / <span className="text-enemy">{nf(c.d / c.games, 1)}</span> / {nf(c.a / c.games, 1)}</>)}
                {stat("LP", lpText(c.lp), tr("estimate", "estimation"), c.lp >= 0 ? "ink-win" : "ink-loss")}
                {stat(tr("Length", "Durée"), mmss(c.dur / c.games), `${tr("blue", "bleu")} ${side(c.blue)} · ${tr("red", "rouge")} ${side(c.red)}`)}
              </div>
              <div className="ca-form">
                <p className="cap text-[10px] font-bold tracking-wider text-mute">{tr("Form", "Forme")}</p>
                <span className="day-tiles" style={{ marginTop: 8 }} role="img" aria-label={c.form.map((x) => (x ? W : Lo)).join(" ")}>{c.form.map((x, i) => <i key={i} className={x ? "is-w" : "is-l"} />)}</span>
                <Link href={`/build/${c.id}`} className="mt-2 block text-[11.5px] font-semibold text-label hover:underline">{tr("See the build", "Voir le build")} →</Link>
              </div>
              {c.recent && (
                <p className="ca-recent">
                  {tr(`Last ${c.recent.n} game${c.recent.n > 1 ? "s" : ""}`, c.recent.n > 1 ? `Sur tes ${c.recent.n} dernières parties` : "Sur ta dernière partie")}
                  <span>{tr("score", "score")} <b>{nf(c.recent.score, 1)}</b></span>
                  <span><b>{nf(c.recent.cs, 1)}</b> CS/m</span>
                  <span><b>{pct(c.recent.kp)}</b> KP</span>
                  {c.recent.build != null && <span>build <b>{nf(c.recent.build)} %</b></span>}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
