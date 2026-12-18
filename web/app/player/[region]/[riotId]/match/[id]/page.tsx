import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DiffChart, KillMap, PlayerBars, type BarPlayer, type MapPoint, type Marker } from "@/components/GameAnalysis";
import { GameSummary } from "@/components/GameSummary";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { ButtonLink, StatePanel } from "@/components/StatePanel";
import { Mascot } from "@/components/Mascot";
import { Model3D } from "@/components/Model3D";
import { LOCAL_3D, TARGET_DUMMY } from "@/components/models3d";
import { AnalysisGate } from "@/components/AnalysisLoader";
import { analyze, clock, zoneName, type Badge, type Insight } from "@/lib/coach";
import { championByKey, ddVersion } from "@/lib/dd";
import { fmt, localeOf } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { parseRiotId, regionInfo, riotIdSlug } from "@/lib/regions";
import { RiotError, getAccount, getMatch, getTimeline, getSoloRank } from "@/lib/riot";
import { winChances } from "@/lib/winChance";
import { WinChart } from "@/components/WinChart";
import { buildReview, type BuildReview } from "@/lib/buildReview";
import { itemText } from "@/lib/items";

type Props = { params: Promise<{ region: string; riotId: string; id: string }> };

export const metadata: Metadata = { title: "Game analysis" };

const QUEUES: Record<number, string> = { 420: "Solo/Duo", 440: "Flex", 400: "Normal", 430: "Normal", 490: "Quickplay", 450: "ARAM" };
const RIFT = new Set([400, 420, 430, 440, 490, 700]);
const PANEL = "rounded-lg glass ring-1 ring-white/[0.08]";
const HEAD: React.CSSProperties = { fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--color-label)" };
const ALLY = "#86b9e8", ENEMY = "#e8877c", GOOD = "#8fd07f";
const TONE: Record<Badge["tone"], [string, string]> = { gold: ["rgba(233,196,106,0.16)", "#e9c46a"], good: ["rgba(143,208,127,0.16)", GOOD], info: ["rgba(134,185,232,0.16)", ALLY], bad: ["rgba(232,135,124,0.16)", ENEMY] };

function Card({ title, sub, children, style, big, lead, aside }: {
  title: string; sub?: string; children: React.ReactNode; style?: React.CSSProperties; big?: boolean;
  /** Shown before the title (the mascot, on the coach review). */ lead?: React.ReactNode;
  /** A column on the right, from the title's top to the content's bottom (the training dummy, on the coach review). */ aside?: React.ReactNode;
}) {
  const body = (
    <>
      <h2 style={{ ...(big ? { ...HEAD, fontSize: 18, letterSpacing: "0.06em" } : HEAD), ...(lead ? { display: "flex", alignItems: "center", gap: 10 } : null) }}>{lead}{title}</h2>
      {sub && <p style={{ marginTop: 4, fontSize: 12.5, lineHeight: 1.5, color: "var(--color-mute)", maxWidth: "62rem" }}>{sub}</p>}
      <div style={{ marginTop: 14 }}>{children}</div>
    </>
  );
  return (
    <section className={PANEL} style={{ padding: 20, ...style }}>
      {aside ? (
        <div className="grid items-stretch gap-7 md:grid-cols-[minmax(0,1fr)_170px]">
          <div className="min-w-0">{body}</div>
          <div className="hidden md:block" aria-hidden="true">{aside}</div>
        </div>
      ) : body}
    </section>
  );
}

function Tile({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "good" | "bad" }) {
  return (
    <div style={{ padding: "12px 14px", borderRadius: 10, background: "linear-gradient(180deg, rgba(181,214,167,0.10), rgba(255,255,255,0.05))", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.10)" }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: "var(--color-mute)" }}>{label}</p>
      <p style={{ marginTop: 2, fontSize: 22, fontWeight: 800, lineHeight: 1.15, fontVariantNumeric: "tabular-nums", display: "flex", alignItems: "center", gap: 7 }}>
        {tone && <span aria-hidden style={{ width: 8, height: 8, borderRadius: 8, background: tone === "good" ? GOOD : ENEMY }} />}{value}
      </p>
      {note && <p style={{ marginTop: 2, fontSize: 11, color: "var(--color-mute)" }}>{note}</p>}
    </div>
  );
}

/** The theme of a coach point, from its title: picks the icon. */
function themeOf(title: string) {
  const x = title.toLowerCase();
  if (/mort|death|seul|alone|caught/.test(x)) return "death";
  if (/vision|balise|ward/.test(x)) return "vision";
  if (/objecti|tour|tower/.test(x)) return "obj";
  if (/combat|fight|dégât|damage|sang|blood/.test(x)) return "fight";
  return "gold";
}
function CoachIcon({ theme }: { theme: string }) {
  // Objectives use the dragon's own art; the rest are drawn.
  // eslint-disable-next-line @next/next/no-img-element
  if (theme === "obj") return <img src="/map/dragon.webp" alt="" />;
  const d: Record<string, React.ReactNode> = {
    death: <><path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.3 4.3 3 5.2V18a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.8c1.7-.9 3-2.6 3-5.2a7 7 0 0 0-7-7Z" /><circle cx="9.3" cy="10.5" r="1.6" className="cut" /><circle cx="14.7" cy="10.5" r="1.6" className="cut" /><path d="M10.5 19v2M13.5 19v2" className="line" /></>,
    vision: <><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3.4" className="cut" /><circle cx="12" cy="12" r="1.5" /></>,
    fight: <><path d="M4 4l9.5 9.5M20 4l-9.5 9.5" className="line" /><path d="M6.5 15.5l2 2M17.5 15.5l-2 2M5 19l2.5-2.5M19 19l-2.5-2.5" className="line" /></>,
    gold: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v9M9.5 10c0-1.2 1.1-1.8 2.5-1.8s2.5.6 2.5 1.6c0 2.6-5 1.4-5 4.2 0 1 1.1 1.8 2.5 1.8s2.5-.6 2.5-1.8" className="line cut-s" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden>{d[theme]}</svg>;
}
/** The sentence, with every figure in it lit so the eye lands on the numbers first. */
function Lit({ text }: { text: string }) {
  const parts = text.split(/([+−-]?\d(?:[\d,.:]|[   ](?=\d))*(?:[   ]?(?:k|%|min|s)(?![\p{L}\d]))?)/u);
  return <>{parts.map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p))}</>;
}

/** One side of the coach review: what to work on (the most important first) or what went well. */
function Advice({ list, kind, title, empty }: { list: Insight[]; kind: "good" | "bad"; title: string; empty: string }) {
  return (
    <div className={`cb-col is-${kind}`}>
      <h3 className="cb-head"><b>{list.length}</b>{title}</h3>
      {list.length === 0 && <p className="cb-empty">{empty}</p>}
      <ol className="cb-list">
        {list.map((x, i) => (
          <li key={x.title} className={`cb-item${kind === "bad" && i === 0 ? " is-first" : ""}`}>
            <span className={`cb-ico t-${themeOf(x.title)}`}><CoachIcon theme={themeOf(x.title)} /></span>
            <div>
              <p className="cb-title">{x.title}</p>
              <p className="cb-text"><Lit text={x.text} /></p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Ton build, objet par objet: a minute line (your items above, your lane opponent's below, our average pace on the axis), the items judged, then what weighed on the score. */
function BuildCard({ r, fr, foeName, champ }: { r: BuildReview; fr: boolean; foeName: string; champ?: string }) {
  const t = (en: string, f: string) => (fr ? f : en);
  const lang = fr ? "fr" : "en";
  const name = (id: number) => itemText(id, lang)?.name ?? "";
  const TONES = ["#7fd6a0", "#9fc3ee", "#e6c98a", "#e8877c", "#8b938f"];
  const k = (v: number) => (v < 0 ? 4 : v >= 1 ? 0 : v >= 0.9 ? 1 : v >= 0.5 ? 2 : 3);
  const verdict = [t("Recommended", "Conseillé"), t("Good alternative", "Alternative"), t("Common pick", "Choix courant"), t("Not suited", "Pas adapté"), t("New item", "Nouvel objet")];
  const span = Math.max(r.minutes, 1);
  const x = (ms: number) => `${Math.max(0, Math.min(100, (ms / 60000 / span) * 100))}%`;
  const mm = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
  const ticks = Array.from({ length: Math.floor(span / 5) + 1 }, (_, i) => i * 5);
  // Every item opens its own page.
  const ico = (id: number, size: number, ring?: string) => (
    <Link href={`/item/${id}`} className="item-link" style={{ display: "block", borderRadius: Math.round(size / 4.5) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/dd/item/${id}.webp`} alt={name(id)} title={name(id)} width={size} height={size} style={{ display: "block", width: size, height: size, borderRadius: Math.round(size / 4.5), boxShadow: ring ? `0 0 0 2px ${ring}` : "0 0 0 1px rgb(255 255 255 / 0.15)" }} />
    </Link>
  );
  const minus = r.itemsPct != null && r.pct != null ? r.itemsPct - r.pct : 0;
  const scoreTone = r.pct == null ? "var(--color-mute)" : r.pct >= 90 ? GOOD : r.pct >= 70 ? "#e6c98a" : ENEMY;
  return (
    <section id="build" className={PANEL} style={{ padding: "20px 22px 22px", scrollMarginTop: 80 }}>
      <div className="brv-head">
        <div>
          <h2 style={HEAD}>{t("Your build", "Ton build")}</h2>
          <p style={{ marginTop: 4, fontSize: 12.5, color: "var(--color-mute)" }}>{t("Each item at the minute it was finished, against ", "Chaque objet à la minute où il a été fini, face à ")}{r.foeName ?? foeName}.</p>
        </div>
        {r.pct != null && (
          <div className="brv-score">
            <b style={{ color: scoreTone }}>{r.pct}<small>%</small></b>
            <span className="brv-bar" aria-hidden><i style={{ width: `${r.pct}%`, background: scoreTone }} />{minus > 0 && <i className="is-minus" style={{ width: `${minus}%` }} />}</span>
            <em>{minus > 0 ? t(`items ${r.itemsPct} % · penalties −${minus} %`, `objets ${r.itemsPct} % · pénalités −${minus} %`) : t("items only", "objets seuls")}</em>
          </div>
        )}
      </div>

      {/* The minute line: one axis; your items above it, theirs below, the control wards as small marks, our average pace as notches. */}
      <div className="brv-line">
        <span className="brv-tag is-me">{champ && <Icon link kind="champion" id={champ} alt="" size={20} className="rounded-md" />}{t("You", "Toi")}</span>
        {r.foeChamp && <span className="brv-tag is-foe"><Icon link kind="champion" id={r.foeChamp} alt="" size={20} className="rounded-md" />{r.foeName}</span>}
        <div className="brv-field">
          <div className="brv-axis" />
          {ticks.map((m) => <span key={m} className="brv-tick" style={{ left: x(m * 60000) }}>{m}</span>)}
          {r.pace.slice(0, Math.max(r.mine.length, 1)).filter((p) => p <= span).map((p, i) => <span key={i} className="brv-pace" style={{ left: x(p * 60000) }} title={t(`Item ${i + 1}: ${Math.round(p)} min on average`, `Objet ${i + 1} : ${Math.round(p)} min en moyenne`)}>{i + 1}</span>)}
          {r.mine.filter((d) => d.t != null).map((d, i) => (
            <span key={i} className="brv-pin is-me" style={{ left: x(d.t!) }}>{ico(d.item, 30, TONES[k(d.v)])}<em>{mm(d.t!)}</em></span>
          ))}
          {r.wards.map((w, i) => <span key={`w${i}`} className="brv-ward" style={{ left: x(w.t) }}>{ico(w.item, 16)}</span>)}
          {r.foe.filter((d) => d.t != null).map((d, i) => (
            <span key={`f${i}`} className="brv-pin is-foe" style={{ left: x(d.t!) }}>{ico(d.item, 26)}<em>{mm(d.t!)}</em></span>
          ))}
        </div>
      </div>
      <p className="brv-legend"><span className="brv-pace is-static">1</span>{t("our average minute for the 1st, 2nd… item", "minute moyenne du 1er, 2e… objet dans nos parties")}{r.wards.length > 0 && <><span style={{ width: 8, height: 8, borderRadius: 2, background: "#e66cc0", display: "inline-block", marginLeft: 14 }} />{t("control wards and sweeper", "balises de contrôle et lentille")}</>}</p>

      <div className="brv-cols">
        <div>
          <h3 className="brv-h3">{t("Item by item", "Objet par objet")}</h3>
          <ol className="brv-items">
            {r.mine.map((it, i) => (
              <li key={i}>
                {ico(it.item, 36, TONES[k(it.v)])}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p className="brv-it-top"><b>{name(it.item)}</b>{it.t != null && <span>{mm(it.t)}</span>}<i style={{ color: TONES[k(it.v)], background: `color-mix(in oklab, ${TONES[k(it.v)]} 14%, transparent)` }}>{verdict[k(it.v)]}</i></p>
                  {it.v < 1 && <p className="brv-it-why">{it.why}</p>}
                  {it.instead && <p className="brv-instead"><span>{t("Better here", "Mieux ici")}</span>{ico(it.instead.item, 20)}<b>{name(it.instead.item)}</b>{it.instead.why && <em>{it.instead.why}</em>}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3 className="brv-h3">{t("What weighed on the score", "Ce qui a pesé sur la note")}</h3>
          {r.points.length === 0 ? <p style={{ marginTop: 8, fontSize: 13, color: "var(--color-mute)" }}>{t("Nothing stands out: a clean build.", "Rien ne ressort : un build propre.")}</p> : (
            <ul className="brv-points">
              {r.points.map((p, i) => (
                <li key={i} className={`is-${p.tone}`}>
                  {p.items && <span className="brv-pi">{ico(p.items[0], 28)}</span>}
                  <div style={{ flex: 1, minWidth: 0 }}><b>{p.title}</b><p>{p.text}</p></div>
                  {!!p.minus && <span className="brv-minus">−{p.minus} %</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p style={{ marginTop: 14, fontSize: 11.5, color: "var(--color-mute)", lineHeight: 1.45 }}>{t("Judged against the build thebuild.gg recommends for this champion, this role and this enemy comp, from our high-elo games.", "Jugé par rapport au build que thebuild.gg conseille pour ce champion, ce rôle et cette compo ennemie, d'après nos parties high-elo.")}</p>
    </section>
  );
}

export default async function MatchPage({ params }: Props) {
  const { region, riotId, id: matchId } = await params;
  const lang = await getLang(), fr = lang === "fr";
  const t = (en: string, f: string) => (fr ? f : en);
  const f = fmt(lang);
  const reg = regionInfo(region);
  const rid = parseRiotId(decodeURIComponent(riotId));
  if (!reg || !rid || !/^[A-Z0-9]+_\d+$/.test(matchId)) notFound();
  const back = `/player/${region}/${riotId}`;
  const shell = (body: React.ReactNode) => (<><Header riotId={`${rid.name}#${rid.tag}`} region={region} />{body}</>);

  let account, m, tl;
  try {
    account = await getAccount(reg.cluster, rid.name, rid.tag);
    if (!account) notFound();
    [m, tl] = await Promise.all([getMatch(reg.cluster, matchId), getTimeline(reg.cluster, matchId)]);
  } catch (e) {
    if (!(e instanceof RiotError)) throw e;
    return shell(
      <StatePanel title={t("Riot's servers are busy", "Les serveurs de Riot sont occupés")} tone="error">
        <p>{t("The game could not be loaded. Try again in a few seconds.", "La partie n'a pas pu être chargée. Réessaie dans quelques secondes.")}</p>
        <ButtonLink href={`${back}/match/${matchId}`} primary>{t("Try again", "Réessayer")}</ButtonLink>
      </StatePanel>,
    );
  }
  const a = m && tl && tl.frames.length >= 4 ? analyze(m, tl, account.puuid, lang) : null;
  if (!m || !a) {
    return shell(
      <StatePanel title={t("No analysis for this game", "Pas d'analyse pour cette partie")}>
        <p>{t("Riot gives no minute-by-minute data for it (too short, too old, or this player was not in it).", "Riot ne fournit pas de données minute par minute pour elle (trop courte, trop ancienne, ou ce joueur n'y était pas).")}</p>
        <ButtonLink href={back} primary>{t("Back to the profile", "Retour au profil")}</ButtonLink>
      </StatePanel>,
    );
  }

  const review = RIFT.has(m.info.queueId) ? await buildReview(m, tl!, account.puuid, lang).catch(() => null) : null;
  const { me, foe } = a;
  // The player's solo rank today: the score cards compare with it first.
  const solo = await getSoloRank(reg.platform, account.puuid).catch(() => null);
  const ch = championByKey(me.championId), foeCh = foe && championByKey(foe.championId);
  const foeName = foeCh?.name ?? t("your lane opponent", "ton adversaire direct");
  const fill = (s: string) => s.replaceAll("{foe}", foeName);
  const good = a.good.map((x) => ({ ...x, text: fill(x.text) })), bad = a.bad.map((x) => ({ ...x, text: fill(x.text) }));
  const dec = (x: number, d = 1) => x.toFixed(d).replace(".", fr ? "," : ".");
  const k = (n: number) => (Math.abs(n) >= 1000 ? `${dec(n / 1000)}k` : String(Math.round(n)));
  const sg = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${k(Math.abs(n))}`;
  const cs = me.totalMinionsKilled + me.neutralMinionsKilled;
  const rift = RIFT.has(m.info.queueId);
  const end = m.info.gameEndTimestamp ?? m.info.gameCreation + m.info.gameDuration * 1000;
  const support = me.teamPosition === "UTILITY", jungle = me.teamPosition === "JUNGLE";

  const GLYPH: Record<string, string> = { DRAGON: "D", BARON_NASHOR: "B", RIFTHERALD: "H", HORDE: fr ? "L" : "G", ATAKHAN: "A", TOWER: "T", INHIB: "I" };
  const markers: Marker[] = [
    ...a.events.map((e): Marker => ({ t: e.t, kind: "obj", mine: e.mine, glyph: GLYPH[e.kind] ?? "•", label: `${e.label} · ${e.mine ? t("your team", "ton équipe") : t("enemy team", "équipe adverse")}` })),
    ...a.kills.map((x): Marker => ({ t: x.t, kind: "kill", mine: true, label: t(`You got a kill in ${zoneName(x.zone, lang)}`, `Tu fais un kill dans ${zoneName(x.zone, lang)}`) })),
    ...a.deaths.map((x): Marker => ({ t: x.t, kind: "death", mine: false, label: t(`You died in ${zoneName(x.zone, lang)}`, `Tu meurs dans ${zoneName(x.zone, lang)}`) })),
  ];
  const points: MapPoint[] = [
    ...a.assists.map((x): MapPoint => ({ ...x, kind: "assist", text: t("Assist", "Assistance") })),
    ...a.kills.map((x): MapPoint => ({ t: x.t, x: x.x, y: x.y, kind: "kill", text: t(`Kill in ${zoneName(x.zone, lang)}`, `Kill dans ${zoneName(x.zone, lang)}`) })),
    ...a.deaths.map((x, i): MapPoint => ({ t: x.t, x: x.x, y: x.y, kind: "death", n: i + 1, text: t(`Death in ${zoneName(x.zone, lang)}`, `Mort dans ${zoneName(x.zone, lang)}`) })),
  ];
  const ORDER = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
  const players: BarPlayer[] = [...m.info.participants].sort((x, y) => ORDER.indexOf(x.teamPosition) - ORDER.indexOf(y.teamPosition)).map((p) => {
    const c = championByKey(p.championId);
    return {
      href: p.riotIdGameName && p.riotIdTagline ? `/player/${region}/${riotIdSlug(p.riotIdGameName, p.riotIdTagline)}` : undefined,
      name: p.riotIdGameName || c?.name || "?", champ: c?.id ?? "", champName: c?.name ?? "", ally: p.teamId === a.team, me: p.puuid === account.puuid, kda: `${p.kills}/${p.deaths}/${p.assists}`,
      values: { dmg: p.totalDamageDealtToChampions, gold: p.goldEarned, cs: p.totalMinionsKilled + p.neutralMinionsKilled, vision: p.visionScore, taken: p.totalDamageTaken ?? 0, towers: p.damageDealtToTurrets ?? 0 },
    };
  });
  const maxLead = Math.max(...a.teamDiff), minLead = Math.min(...a.teamDiff);
  const cspm = cs / Math.max(1, a.minutes);
  const deadShare = (me.totalTimeSpentDead ?? 0) / Math.max(1, m.info.gameDuration);
  const d15 = a.duel ? a.duel.gold[Math.min(15, a.duel.gold.length - 1)] : null;
  const duelCharts = a.duel ? ([[t("Gold", "Or"), a.duel.gold, "gold"], ["CS", a.duel.cs, "n"], [t("Experience", "Expérience"), a.duel.xp, "gold"]] as const) : [];

  return shell(<AnalysisGate>
    <main className="mr mx-auto max-w-[1240px] px-3 pb-16 pt-5 sm:px-6" style={{ display: "grid", gap: 12 }}>
      <Link href={back} style={{ fontSize: 12.5, fontWeight: 700, color: "var(--color-mute)" }} className="hover:text-ink">← {t("Back to", "Retour au profil de")} {rid.name}</Link>

      {/* The game in one glance: the result, the KDA, three scored cards and what the runes brought in. */}
      <GameSummary rank={solo?.tier ?? null} me={me} all={m.info.participants} minutes={a.minutes} lang={lang} badges={a.badges} champ={ch?.id} champName={ch?.name}
        title={<>{ch?.name}{foeCh && <span> {t("vs", "contre")} {foeCh.name}</span>}</>}
        queue={QUEUES[m.info.queueId] ?? t("Other", "Autre")}
        when={`${clock(m.info.gameDuration * 1000)} · ${new Date(end).toLocaleDateString(localeOf(lang), { day: "numeric", month: "long", year: "numeric" })}`}
        splash={ch ? `/dd/splash/${ch.id}.webp` : undefined}>
        <span>{t("The coach's read", "L'avis du coach")}</span>{a.verdict}
      </GameSummary>

      <Card big title={t("Coach review", "Bilan du coach")}
        lead={LOCAL_3D ? undefined : <Mascot pose={me.win ? "saute" : "brosse"} size={46} motion="breathe" decorative />}
        aside={LOCAL_3D ? <Model3D src={TARGET_DUMMY.src} target={TARGET_DUMMY.target} orbit={TARGET_DUMMY.orbit} exposure={TARGET_DUMMY.exposure} sway={TARGET_DUMMY.sway} turn={false} minHeight={0} style={{ height: "100%" }} /> : undefined}>
        <div className="cb">
          <Advice kind="bad" list={bad} title={t("To work on", "À travailler")} empty={t("Nothing stands out: a clean game.", "Rien ne ressort : une partie propre.")} />
          <Advice kind="good" list={good} title={t("Done well", "Bien joué")} empty={t("No clear strength in this game's numbers.", "Aucun point fort net dans les chiffres de cette partie.")} />
        </div>
      </Card>

      <section style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        {!support && <Tile label={t("CS per minute", "CS par minute")} value={dec(cspm)} note={a.cs10 != null && !jungle ? t(`${a.cs10} CS at 10 min`, `${a.cs10} CS à 10 min`) : `${cs} CS`} tone={cspm >= (jungle ? 5.8 : 7) ? "good" : cspm < (jungle ? 4.5 : 5.5) ? "bad" : undefined} />}
        {d15 != null && <Tile label={t(`Gold vs ${foeName} at 15 min`, `Or face à ${foeName} à 15 min`)} value={sg(d15)} tone={d15 >= 800 ? "good" : d15 <= -800 ? "bad" : undefined} />}
        <Tile label={t("Kill participation", "Participation aux kills")} value={f.pct(a.shares.kp, 0)} note={`${me.kills + me.assists} ${t("kills and assists", "kills et assistances")}`} tone={a.shares.kp >= 0.65 ? "good" : a.shares.kp < 0.35 ? "bad" : undefined} />
        <Tile label={t("Share of team damage", "Part des dégâts de l'équipe")} value={f.pct(a.shares.dmg, 0)} note={t(`for ${f.pct(a.shares.gold, 0)} of its gold`, `pour ${f.pct(a.shares.gold, 0)} de son or`)} />
        <Tile label={t("Vision score", "Score de vision")} value={String(a.vision.score)} note={t(`${dec(a.vision.perMin)} per min · rank ${a.vision.rank} of 10`, `${dec(a.vision.perMin)} par min · ${a.vision.rank}${a.vision.rank === 1 ? "er" : "e"} sur 10`)} tone={a.vision.perMin >= (support ? 2 : 1.1) ? "good" : a.vision.perMin < (support ? 1.3 : 0.6) ? "bad" : undefined} />
        <Tile label={t("Time spent dead", "Temps passé mort")} value={clock((me.totalTimeSpentDead ?? 0) * 1000)} note={t(`${f.pct(deadShare, 0)} of the game`, `${f.pct(deadShare, 0)} de la partie`)} tone={deadShare > 0.14 ? "bad" : deadShare < 0.05 ? "good" : undefined} />
      </section>

      {rift && tl && tl.frames.length >= 6 && (
        <Card big title={t("Win chances, minute by minute", "Chances de victoire, minute par minute")}>
          <WinChart data={winChances(m, tl, me.teamId)} lang={lang} />
        </Card>
      )}

      <Card title={t("Team gold lead, minute by minute", "Avance en or de l'équipe, minute par minute")}
        sub={t(`Your team's total gold minus the enemy's. Biggest lead ${sg(maxLead)}, biggest deficit ${sg(minLead)}. Under the curve: who took each objective, and when you got a kill or died.`, `L'or total de ton équipe moins celui de l'adversaire. Plus grosse avance ${sg(maxLead)}, plus gros retard ${sg(minLead)}. Sous la courbe : qui a pris chaque objectif, et quand tu as fait un kill ou es mort.`)}>
        <DiffChart values={a.teamDiff} height={300} unit="gold" fr={fr} up={t("for your team", "pour ton équipe")} down={t("for the enemy", "pour l'adversaire")} markers={markers} rows={[t("Objectives", "Objectifs"), t("You", "Toi")]} />
        <ul style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: "6px 18px", fontSize: 11.5, color: "var(--color-mute)" }}>
          <li style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: ALLY }} />{t("Your team", "Ton équipe")}</li>
          <li style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: ENEMY }} />{t("Enemy team", "Équipe adverse")}</li>
          <li>{t("D dragon · B Baron · H herald · G grubs · A Atakhan · T tower · I inhibitor", "D dragon · B Baron · H héraut · L larves · A Atakhan · T tour · I inhibiteur")}</li>
          <li style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 8, background: ALLY }} />{t("your kill", "ton kill")}</li>
          <li style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ color: ENEMY, fontWeight: 900 }}>✕</span>{t("your death", "ta mort")}</li>
        </ul>
      </Card>

      {review && <BuildCard r={review} fr={fr} foeName={foeName} champ={ch?.id} />}

      {a.duel && (
        <Card title={t(`Your lane against ${foeName}`, `Ta lane face à ${foeName}`)}
          sub={t("You minus your direct opponent, minute by minute. Above zero you are ahead.", "Toi moins ton adversaire direct, minute par minute. Au-dessus de zéro, tu es devant.") + (a.worst ? " " + t(`The shaded band is your weakest five minutes (${k(-a.worst.swing)} gold lost).`, `La bande colorée est ton passage le plus faible (${k(-a.worst.swing)} or perdus en cinq minutes).`) : "")}>
          <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
            {duelCharts.map(([label, values, unit], i) => (
              <div key={label} style={{ minWidth: 0 }}>
                <p style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 4 }}>{label} <span style={{ fontWeight: 600, color: "var(--color-mute)" }}>· {t("at the end", "à la fin")} {sg(values[values.length - 1])}</span></p>
                <DiffChart values={values} height={190} unit={unit} fr={fr} up={t("ahead", "d'avance")} down={t("behind", "de retard")} band={i === 0 && a.worst ? { from: a.worst.from, to: a.worst.to, label: t("weakest", "à revoir") } : undefined} />
              </div>
            ))}
          </div>
          <div style={{ marginTop: 18, overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 520, fontSize: 13, borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
              <thead>
                <tr style={{ textAlign: "left", fontSize: 11, color: "var(--color-mute)" }}>
                  {[t("Phase", "Phase"), t("Your gold", "Ton or"), foeName, t("Your CS", "Tes CS"), foeName, "K / D / A"].map((h, i) => <th key={i} style={{ padding: "6px 10px", fontWeight: 700 }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {a.phases.map((p) => {
                  const cell = (mine: number, theirs: number, isMine: boolean) => (
                    <td style={{ padding: "8px 10px", fontWeight: isMine ? 800 : 500, color: isMine ? "var(--color-ink)" : "var(--color-mute)" }}>
                      {isMine && <span aria-hidden style={{ display: "inline-block", width: 7, height: 7, borderRadius: 7, marginRight: 7, background: mine >= theirs ? ALLY : ENEMY }} />}{k(isMine ? mine : theirs)}
                    </td>
                  );
                  return (
                    <tr key={p.label} style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                      <td style={{ padding: "8px 10px", fontWeight: 700 }}>{p.label}</td>
                      {cell(p.gold[0], p.gold[1], true)}{cell(p.gold[0], p.gold[1], false)}
                      {cell(p.cs[0], p.cs[1], true)}{cell(p.cs[0], p.cs[1], false)}
                      <td style={{ padding: "8px 10px", fontWeight: 700 }}>{p.k} / <span style={{ color: p.d ? ENEMY : undefined }}>{p.d}</span> / {p.a}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {rift && points.length > 0 && (
        <Card title={t("Where your fights happened", "Où se sont passés tes combats")} sub={t("Each death is numbered on the map and explained beside it: where, with whom, and how the game stood.", "Chaque mort est numérotée sur la carte et détaillée à côté : où, avec qui, et où en était la partie.")}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start" }}>
            <div style={{ flex: "0 1 340px", minWidth: 240 }}>
              <KillMap src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/map/map11.png`} points={points} />
              <ul style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: "6px 16px", fontSize: 11.5, color: "var(--color-mute)" }}>
                <li style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 12, background: ENEMY }} />{t("Death", "Mort")} ({a.deaths.length})</li>
                <li style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 10, background: ALLY }} />Kill ({a.kills.length})</li>
                <li style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 8, border: `2px solid ${ALLY}` }} />{t("Assist", "Assistance")} ({a.assists.length})</li>
              </ul>
            </div>
            <div style={{ flex: "1 1 380px", minWidth: 0 }}>
              {a.deaths.length === 0 ? (
                <p style={{ fontSize: 14, fontWeight: 700 }}>{t("No death in this game.", "Aucune mort dans cette partie.")}</p>
              ) : (
                <ol style={{ display: "grid", gap: 6 }}>
                  {a.deaths.map((d, i) => (
                    <li key={i} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px", padding: "8px 12px", borderRadius: 9, background: "rgba(255,255,255,0.035)", fontSize: 13 }}>
                      <span style={{ display: "grid", placeItems: "center", width: 20, height: 20, borderRadius: 20, background: ENEMY, color: "#0e1210", fontSize: 10.5, fontWeight: 800 }}>{i + 1}</span>
                      <span style={{ fontWeight: 800, fontVariantNumeric: "tabular-nums", width: 40 }}>{clock(d.t)}</span>
                      <span style={{ flex: "1 1 130px" }}>{t("in", "dans")} {zoneName(d.zone, lang)}</span>
                      {d.foes >= 2 && <span style={{ padding: "1px 8px", borderRadius: 99, background: "rgba(255,255,255,0.07)", fontSize: 11, fontWeight: 700 }}>{t(`against ${d.foes}`, `face à ${d.foes}`)}</span>}
                      {(d.near === 0 || (d.near == null && d.alone)) && <span style={{ padding: "1px 8px", borderRadius: 99, background: "rgba(232,135,124,0.16)", fontSize: 11, fontWeight: 700 }}>{t("no ally in reach", "aucun allié à portée")}</span>}
                      {d.near != null && d.near > 0 && <span style={{ padding: "1px 8px", borderRadius: 99, background: "rgba(255,255,255,0.07)", fontSize: 11, fontWeight: 700 }}>{t(`${d.near} ${d.near > 1 ? "allies" : "ally"} in reach`, `${d.near} allié${d.near > 1 ? "s" : ""} à portée`)}</span>}
                      {(d.zone === "enemyJungle" || d.zone === "enemyBase") && <span style={{ padding: "1px 8px", borderRadius: 99, background: "rgba(232,135,124,0.16)", fontSize: 11, fontWeight: 700 }}>{t("too deep", "trop avancé")}</span>}
                      <span style={{ fontSize: 11.5, color: "var(--color-mute)", fontVariantNumeric: "tabular-nums" }}>{t("team", "équipe")} {sg(d.lead)}</span>
                    </li>
                  ))}
                </ol>
              )}
              <div style={{ marginTop: 14, display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
                <Tile label={t("Wards placed", "Balises posées")} value={String(a.vision.placed)} />
                <Tile label={t("Wards removed", "Balises détruites")} value={String(a.vision.killed)} />
                <Tile label={t("Control wards", "Balises de contrôle")} value={String(a.vision.control)} tone={a.vision.control === 0 && a.minutes > 20 ? "bad" : undefined} />
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card title={t("You among the ten players", "Toi parmi les dix joueurs")} sub={t("Your row is outlined. Change the measure with the buttons.", "Ta ligne est encadrée. Change de mesure avec les boutons.")}>
        <PlayerBars players={players} fr={fr} teams={[t("Your team", "Ton équipe"), t("Enemy team", "Équipe adverse")]}
          metrics={[{ id: "dmg", label: t("Damage to champions", "Dégâts aux champions") }, { id: "gold", label: t("Gold", "Or") }, { id: "cs", label: "CS" }, { id: "vision", label: t("Vision", "Vision") }, { id: "taken", label: t("Damage taken", "Dégâts subis") }, { id: "towers", label: t("Damage to towers", "Dégâts aux tours") }]} />
      </Card>

      <p style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--color-mute)" }}>
        {t("Built from Riot's end-of-game numbers and one snapshot per minute. It sees gold, CS, kills, wards and objectives, not what was on your screen: use it to pick which part of the replay to watch.", "Construit à partir des chiffres de fin de partie de Riot et d'un relevé par minute. Il voit l'or, les CS, les kills, les balises et les objectifs, pas ce qui était à ton écran : sers-t'en pour choisir quel passage du replay revoir.")}
      </p>
    </main></AnalysisGate>,
  );
}
