import { Icon } from "@/components/Icon";
import { StatCards, type CardIn, type Unit } from "@/components/StatCards";
import { championByKey } from "@/lib/dd";
import { rune } from "@/lib/dd";
import type { Badge } from "@/lib/coach";
import type { Lang } from "@/lib/i18n";
import type { MatchPlayer } from "@/lib/riot";
import EOG from "@/data/perks-eog.json";
import IRON from "@/data/benchmarks/IRON.json";
import BRONZE from "@/data/benchmarks/BRONZE.json";
import SILVER from "@/data/benchmarks/SILVER.json";
import GOLD from "@/data/benchmarks/GOLD.json";
import PLATINUM from "@/data/benchmarks/PLATINUM.json";
import EMERALD from "@/data/benchmarks/EMERALD.json";
import DIAMOND from "@/data/benchmarks/DIAMOND.json";

const WIN = "#86b9e8", LOSS = "#e8877c";
/** Per-rank benchmarks (scripts/benchmarks.py): for each position, the 5th to 95th percentiles of each stat. */
type Bench = { rank: string; games: number; steps: number[]; roles: Record<string, Record<string, number[] | number>> };
const BENCH: Record<string, Bench> = { IRON, BRONZE, SILVER, GOLD, PLATINUM, EMERALD, DIAMOND } as Record<string, Bench>;
const BENCH_ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
/**
 * The top of a game's analysis: the result with a large KDA and the game's badges, then three scored cards
 * (combat, vision, economy) measured against the other nine players, and what the rune page brought in.
 * The rank selector compares with the average player of a rank once those averages exist (README, data needs).
 */
export function GameSummary({ me, all, minutes, lang, badges, champ, champName, title, queue, when, splash, rank, children }: {
  /** The player's solo rank (tier), what the cards compare with first. */
  rank?: string | null;
  me: MatchPlayer; all: MatchPlayer[]; minutes: number; lang: Lang; badges: Badge[]; champ?: string; champName?: string; title?: React.ReactNode; queue: string; when: string; splash?: string;
  /** The coach's sentence, under the header. */
  children?: React.ReactNode;
}) {
  const fr = lang === "fr";
  const t = (en: string, f: string) => (fr ? f : en);
  const nf = new Intl.NumberFormat(fr ? "fr-FR" : "en-US");
  const d1 = (x: number) => x.toFixed(1).replace(".", fr ? "," : ".");
  const per = (x: number) => x / Math.max(1, minutes);
  const team = all.filter((p) => p.teamId === me.teamId);
  const teamKills = Math.max(1, team.reduce((n, p) => n + p.kills, 0));
  const kp = (p: MatchPlayer) => (p.kills + p.assists) / Math.max(1, all.filter((q) => q.teamId === p.teamId).reduce((n, q) => n + q.kills, 0));
  const support = me.teamPosition === "UTILITY";
  const cs = (p: MatchPlayer) => p.totalMinionsKilled + p.neutralMinionsKilled;
  const heal = (p: MatchPlayer) => (p.totalHealsOnTeammates ?? 0) + (p.totalDamageShieldedOnTeammates ?? 0);
  // Each stat: its label, its value as shown, how to read it on any player, its key in the rank benchmarks (those
  // are per minute except kill participation) and whether lower is better.
  type Def = { label: string; value: string; f: (p: MatchPlayer) => number; key: string; perMin: boolean; low?: boolean; unit?: Unit; shownPerMin?: boolean };
  const defs: { title: string; stats: Def[] }[] = [
    { title: t("Combat", "Combat"), stats: [
      { label: t("Damage to champions", "Dégâts aux champions"), value: nf.format(me.totalDamageDealtToChampions), f: (p) => p.totalDamageDealtToChampions, key: "dmg", perMin: true },
      { label: t("Kill participation", "Participation aux kills"), value: `${Math.round(((me.kills + me.assists) / teamKills) * 100)} %`, f: kp, key: "kp", perMin: false, unit: "pct" },
      { label: t("Deaths", "Morts"), value: String(me.deaths), f: (p) => p.deaths, key: "deaths", perMin: true, low: true },
    ] },
    { title: t("Vision", "Vision"), stats: [
      { label: t("Vision score", "Score de vision"), value: String(me.visionScore), f: (p) => p.visionScore, key: "vision", perMin: true },
      { label: t("Wards placed", "Balises posées"), value: String(me.wardsPlaced ?? 0), f: (p) => p.wardsPlaced ?? 0, key: "wards", perMin: true },
      { label: t("Control wards bought", "Balises de contrôle"), value: String(me.visionWardsBoughtInGame ?? 0), f: (p) => p.visionWardsBoughtInGame ?? 0, key: "control", perMin: true },
    ] },
    support ? { title: t("Utility", "Utilité"), stats: [
      { label: t("Healing and shields on allies", "Soins et boucliers alliés"), value: nf.format(heal(me)), f: heal, key: "heal", perMin: true },
      { label: t("Crowd control", "Contrôles"), value: `${Math.round(me.timeCCingOthers ?? 0)} s`, f: (p) => p.timeCCingOthers ?? 0, key: "cc", perMin: true, unit: "sec" },
      { label: t("Gold per minute", "Or par minute"), value: String(Math.round(per(me.goldEarned))), f: (p) => p.goldEarned, key: "gold", perMin: true, shownPerMin: true },
    ] } : { title: t("Economy", "Économie"), stats: [
      { label: me.teamPosition === "JUNGLE" ? t("CS per minute (camps and minions)", "CS par minute (monstres et sbires)") : t("CS per minute", "CS par minute"), value: d1(per(cs(me))), f: cs, key: "cs", perMin: true, shownPerMin: true, unit: "dec1" },
      { label: t("Gold per minute", "Or par minute"), value: String(Math.round(per(me.goldEarned))), f: (p) => p.goldEarned, key: "gold", perMin: true, shownPerMin: true },
      { label: t("Damage to buildings", "Dégâts aux bâtiments"), value: nf.format(me.damageDealtToTurrets ?? 0), f: (p) => p.damageDealtToTurrets ?? 0, key: "towers", perMin: true },
    ] },
  ];
  // The picture behind each card, blurred. Vision: a control ward for a support (their item), otherwise the trinket the
  // player ended the game with (blue Farsight, red Oracle Lens, yellow ward). Farming: a caster minion, Baron Nashor for
  // a jungler (whose farm is the camps). The champion's splash otherwise.
  const ward = support ? "control" : me.item6 === 3363 ? "farsight" : me.item6 === 3364 ? "oracle" : "trinket";
  const ART: (string | undefined)[] = [undefined, `/dd/ui/${ward}.png`, support ? undefined : me.teamPosition === "JUNGLE" ? "/dd/ui/baron.png" : "/dd/ui/caster.png"];
  const role = BENCH_ROLES.includes(me.teamPosition) ? me.teamPosition : null;
  // The cards for the client: each stat with the player's value as the benchmarks measure it, every rank's percentiles
  // at this position, and the ten players of the game.
  // Everything in the units the stat is shown in: totals for the game (the rank's per-minute figures times this game's
  // length), per minute for gold and CS, kill participation as a share.
  const cardsIn: CardIn[] = defs.map((g, i) => ({
    title: g.title, art: ART[i],
    stats: g.stats.map((d) => {
      const shown = (p: MatchPlayer) => (d.shownPerMin ? per(d.f(p)) : d.f(p));
      const k = d.perMin && !d.shownPerMin ? minutes : 1;
      return {
        label: d.label, value: d.value, low: d.low, unit: d.unit ?? "int", mine: shown(me),
        qs: role ? Object.fromEntries(Object.entries(BENCH).flatMap(([r, b]) => { const q = b.roles[role]?.[d.key]; return Array.isArray(q) ? [[r, q.map((x) => x * k)]] : []; })) : {},
        game: all.map((p) => ({ v: shown(p), champ: championByKey(p.championId)?.id ?? "", me: p.puuid === me.puuid, ally: p.teamId === me.teamId })),
      };
    }),
  }));
  // Master and above compare with Diamond, the highest rank with averages.
  const startCmp = rank ? (["MASTER", "GRANDMASTER", "CHALLENGER"].includes(rank) ? "DIAMOND" : rank) : "game";
  const RANK_NAMES: Record<string, string> = fr
    ? { IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant" }
    : { IRON: "Iron", BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", PLATINUM: "Platinum", EMERALD: "Emerald", DIAMOND: "Diamond" };

  // What the rune page brought in: Riot's end-of-game values, with the client's own wording; damage also as a share of yours.
  const runes = (me.perks?.styles ?? []).flatMap((s) => s.selections).flatMap((sel) => {
    const lines = (EOG as Record<string, { en: string[]; fr: string[] }>)[sel.perk]?.[fr ? "fr" : "en"];
    if (!lines || sel.var1 == null) return [];
    const vars = [sel.var1, sel.var2, sel.var3];
    const rows = lines.map((line, i) => {
      const v = vars[i] ?? 0;
      const label = line.replace(/\s*:?\s*@eogvar\d@\.?\s*$/, "").replace(/\s*@eogvar\d@\s*/g, " ").replace(/[\s ]+$/g, "").replace(/ /g, " ");
      const dmg = /damage|dégâts/i.test(label) && !/block|bloqu|absorb|prevent|évit|reçu|taken|réduit|reduc/i.test(label);
      return { label, value: line.includes("%") ? `${v} %` : nf.format(Math.round(v)), share: dmg && me.totalDamageDealtToChampions ? v / me.totalDamageDealtToChampions : null, v };
    }).filter((r) => r.v > 0);
    return rows.length ? [{ id: sel.perk, name: rune(sel.perk, lang)?.name ?? "", rows }] : [];
  });
  const key = runes[0];
  const keyShare = key?.rows.find((r) => r.share != null)?.share ?? null;
  const ROLES: Record<string, [string, string]> = { TOP: ["Top", "Top"], JUNGLE: ["Jungle", "Jungle"], MIDDLE: ["Mid", "Mid"], BOTTOM: ["ADC", "ADC"], UTILITY: ["Support", "Support"] };
  const roleName = ROLES[me.teamPosition]?.[fr ? 1 : 0] ?? "";
  const ratio = me.deaths ? (me.kills + me.assists) / me.deaths : null;

  return (
    <section data-cmp="game" className={`gs ${me.win ? "is-win" : "is-loss"}`} style={{ "--res": me.win ? WIN : LOSS, ...(splash ? { "--splash": `url(${splash})` } : {}) } as React.CSSProperties}>
      {splash && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={splash} alt="" className="gs-splash" />
      )}
      <div className="gs-top">
        {champ && <span className="gs-portrait"><Icon link kind="champion" id={champ} alt="" size={84} /></span>}
        <div style={{ minWidth: 0 }}>
          <p className="gs-meta"><b className="gs-result">{me.win ? t("Victory", "Victoire") : t("Defeat", "Défaite")}</b> · {queue} · {when}</p>
          {title && <h1 className="gs-title">{title}</h1>}
        </div>
        <div className="gs-kda">
          <p><b>{me.kills}</b><i>/</i><b className="is-d">{me.deaths}</b><i>/</i><b>{me.assists}</b></p>
          <span>{ratio == null ? t("Perfect KDA", "KDA parfait") : `${d1(ratio)} KDA`}</span>
        </div>
        {badges.length > 0 && (
          <ul className="gs-badges">
            {badges.slice(0, 4).map((b) => <li key={b.id} className={`is-${b.tone}`} title={b.help}>{b.label}</li>)}
            {badges.length > 4 && <li className="is-more">+{badges.length - 4}</li>}
          </ul>
        )}
      </div>

      {children && <div className="gs-coach">{children}</div>}

      <StatCards peek cards={cardsIn} start={startCmp} L={{ fr, role: roleName, vs: t("Compared with", "Comparé aux"), game: t("Players of this game", "Joueurs de la partie"), ranks: RANK_NAMES,
        noteGame: t("Each card scores you against the nine other players of this game (100: best of the ten).", "Chaque carte te note par rapport aux neuf autres joueurs de la partie (100 : le meilleur des dix)."),
        noteRank: t("Each card scores you against the players of that rank at your position, per minute of game (50: the average player; about 11,000 games per rank).", "Chaque carte te note par rapport aux joueurs de ce rang à ton poste, par minute de jeu (50 : le joueur moyen ; environ 11 000 parties par rang).") }}>
        <article className={`gs-card gs-runes ${keyShare != null && keyShare >= 0.08 ? "is-paid" : ""}`}>
          <h3>{t("Your runes", "Tes runes")}</h3>
          {keyShare != null && keyShare >= 0.08 && <p className="gs-paid">{t("Keystone paid off", "Rune principale rentabilisée")}</p>}
          {runes.length === 0 ? <p className="gs-verdict">{t("Riot gives no rune values for this game.", "Riot ne donne pas les valeurs des runes pour cette partie.")}</p> : (
            <ul className="gs-rlist">
              {runes.map((r, i) => (
                <li key={r.id} className={i === 0 ? "is-key" : ""}>
                  <p className="gs-rname"><Icon link kind="rune" id={r.id} alt={r.name} size={i === 0 ? 30 : 22} className="!rounded-full !bg-transparent" />{r.name}</p>
                  {r.rows.map((row) => (
                    <p key={row.label} className="gs-rrow"><span>{row.label}</span>{row.share != null && <em>{d1(row.share * 100)} % {t("of your damage", "de tes dégâts")}</em>}<b>{row.value}</b></p>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </article>
      </StatCards>
    </section>
  );
}
