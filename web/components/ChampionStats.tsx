import OTP from "@/data/otp.json";
import SCALING from "@/data/scaling.json";
import { TierMark } from "@/components/TierMark";
import { championById } from "@/lib/dd";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import type { Role } from "@/lib/recommend";

/**
 * A champion's figures at the bottom of its page (the headline numbers are already at the top of the page, so they are not
 * repeated here): how it does in short and long games, from our own high-elo games, and beside it the champion's best one-trick
 * players, copied from DPM's OTP leaderboard (with their agreement, and credited under the list) until we compute it ourselves.
 * The character ratings are left out (the top of the page already says early or late game). The buying pace is left out (the build at the top already gives each item's minute); dragon souls have their own section (DragonSouls.tsx).
 * Lane matchups, roles and most bought items are left out: the champion's own pages (counters, role bar) already show them.
 * No boxes inside the card: blocks sit under hairlines. Colours: above 50% blue, below 50% rose (dataviz palette, checked on
 * the dark surface), the champion's own marks in the accent green; the numbers are always written next to the marks.
 */
const UP = "#86b9e8", DOWN = "#e8877c";

type Otp = { region: string; name: string; tag: string; tier: string; lp: number; games: number; winRate: number };
const OTPS = OTP as unknown as { url: string; updated: string; champions: Record<string, Otp[]> };
/** How many one-tricks the block lists. */
const OTP_ROWS = 5;

const LENGTH = SCALING as unknown as { short: number; long: number; champions: Record<string, { short: number | null; long: number | null; shortGames: number; longGames: number }> };

const T = dict({
  title: "Statistics", sub: (r: string) => `${r} · high elo`,
  length: "By game length", lengthSub: "Win rate when the game ends early, and when it drags on",
  short: (m: number) => `Short games`, shortSub: (m: number) => `under ${m} min`, long: (m: number) => `Long games`, longSub: (m: number) => `over ${m} min`,
  late: (c: string, d: string) => `${c} wins ${d} more when the game goes long.`, early: (c: string, d: string) => `${c} wins ${d} more when the game ends early.`, flat: (c: string) => `${c} wins about as often whatever the length.`,
  noLength: "Not enough short and long games yet.",
  gamesN: (n: string) => `${n} games`,
  otp: "Best one-tricks", otpSub: (c: string) => `Players who pick ${c} in over half their games`,
  otpGames: "games", source: "Source:", updated: (d: string) => `list of ${d}`,
}, {
  fr: {
    title: "Statistiques", sub: (r) => `${r} · high elo`,
    length: "Selon la durée de la partie", lengthSub: "Taux de victoire quand la partie finit tôt, et quand elle s'éternise",
    short: () => "Parties courtes", shortSub: (m) => `moins de ${m} min`, long: () => "Parties longues", longSub: (m) => `plus de ${m} min`,
    late: (c, d) => `${c} gagne ${d} de plus quand la partie dure.`, early: (c, d) => `${c} gagne ${d} de plus quand la partie finit tôt.`, flat: (c) => `${c} gagne à peu près autant quelle que soit la durée.`,
    noLength: "Pas encore assez de parties courtes et longues.",
    gamesN: (n) => `${n} parties`,
    otp: "Meilleurs OTP", otpSub: (c) => `Joueurs qui jouent ${c} dans plus d'une partie sur deux`,
    otpGames: "parties", source: "Source :", updated: (d) => `liste du ${d}`,
  },
});

/** One block: a small-capitals title with its explanation on the same line, then the chart. */
function Block({ title, sub, children, className = "" }: { title: string; sub: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`cs-block ${className}`}>
      <h3>{title}<small>{sub}</small></h3>
      {children}
    </div>
  );
}

export function ChampionStats({ championId, role, lang }: { championId: string; role: Role; lang: Lang }) {
  const t = T[lang], f = fmt(lang), ROLE = COMMON[lang].roles;
  const champ = championById(championId);

  // Short against long games (all roles together): shown only with 100 games on each side.
  const len = champ ? LENGTH.champions[champ.key] : undefined;
  const length = len && len.short != null && len.long != null && len.shortGames >= 100 && len.longGames >= 100 ? { short: len.short, long: len.long, sg: len.shortGames, lg: len.longGames } : null;
  const gap = length ? length.long - length.short : 0;
  const lenScale = length ? Math.max(0.06, Math.abs(length.short - 0.5), Math.abs(length.long - 0.5)) : 0.06;

  // The one-tricks: shown only for the champions whose list we have.
  const otps = (OTPS.champions[championId] ?? []).slice(0, OTP_ROWS);
  const day = new Date(`${OTPS.updated}T12:00:00Z`).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long" });


  return (
    <section id="stats" className="card cs scroll-mt-20 p-4 sm:p-6">
      <h2 className="hud"><span className="hud-n auto" />{t.title}<span className="text-xs font-normal text-mute">{t.sub(ROLE[role])}</span></h2>

      <div className="cs-duo">
        <Block title={t.length} sub={t.lengthSub}>
          {!length ? <p className="cs-none">{t.noLength}</p> : (
            <>
              <ul className="cs-length">
                {([[t.short(0), t.shortSub(LENGTH.short), length.short, length.sg], [t.long(0), t.longSub(LENGTH.long), length.long, length.lg]] as const).map(([name, sub, wr, g]) => (
                  <li key={name} title={t.gamesN(f.n(g))}>
                    <span className="cs-length-name">{name}<small>{sub}</small></span>
                    <span aria-hidden className="cs-div"><i style={wr >= 0.5 ? { left: "calc(50% + 1px)", width: `${Math.min(50, (Math.abs(wr - 0.5) / lenScale) * 50)}%`, background: UP } : { right: "calc(50% + 1px)", width: `${Math.min(50, (Math.abs(wr - 0.5) / lenScale) * 50)}%`, background: DOWN }} /></span>
                    <b style={{ color: wr >= 0.5 ? UP : DOWN }}>{f.pct(wr)}</b>
                  </li>
                ))}
              </ul>
              <p className="cs-say">{Math.abs(gap) < 0.01 ? t.flat(champ?.name ?? "") : gap > 0 ? t.late(champ?.name ?? "", `${f.n(Math.round(gap * 1000) / 10)} pt`) : t.early(champ?.name ?? "", `${f.n(Math.round(-gap * 1000) / 10)} pt`)}</p>
            </>
          )}
        </Block>

        {otps.length > 0 && (
          <Block title={t.otp} sub={t.otpSub(champ?.name ?? championId)}>
            <ol className="cs-otp">
              {otps.map((p, i) => (
                <li key={`${p.region}-${p.name}-${p.tag}`}>
                  <span className="cs-otp-n">{i + 1}</span>
                  <span className="cs-otp-reg">{p.region}</span>
                  <span className="cs-otp-who" title={`${p.name}#${p.tag}`}>{p.name}<small>#{p.tag}</small></span>
                  <span className="cs-otp-lp"><TierMark tier={p.tier} size={14} />{f.n(p.lp)} LP</span>
                  <span className="cs-otp-games">{f.n(p.games)}<small>{t.otpGames}</small></span>
                  <b style={{ color: p.winRate >= 0.5 ? UP : DOWN }}>{f.pct(p.winRate, 0)}</b>
                </li>
              ))}
            </ol>
            <p className="cs-src">{t.source} <a href={OTPS.url} target="_blank" rel="noopener">DPM</a>, {t.updated(day)}</p>
          </Block>
        )}
      </div>

    </section>
  );
}
