import type { Lang } from "@/lib/i18n";

/** Team logos we keep in public/teams (taken from lolesports.com): any other team shows its short name only. */
const LOGOS = new Set(["BLG", "DK", "FNC", "G2", "GEN", "GX", "HLE", "IG", "KC", "LYON", "MKOI", "NAVI", "SHFT", "SK", "T1", "TES", "TH", "VIT"]);
export function TeamLogo({ code, size = 20, className = "" }: { code: string; size?: number; className?: string }) {
  return LOGOS.has(code)
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={`/teams/${code}.webp`} alt="" width={size} height={size} className={`team-logo ${className}`} style={{ width: size, height: size }} />
    : <span aria-hidden className={`team-logo is-blank ${className}`} style={{ width: size, height: size, fontSize: size * 0.34 }}>{code.slice(0, 3)}</span>;
}

/** What data/esports.json holds: sourced facts only (see its "note"). */
type Text = { fr: string; en: string };
export type Series = { stage: "QF" | "SF" | "F"; date: string; a: string; b: string; score: [number, number]; source?: string };
export type Esports = {
  updated: string;
  featured?: { event: string; winner: string; winnerName: string; runnerUp: string; runnerUpName: string; score: [number, number]; mvp: string; date: string; place: Text; line: Text; source: string };
  facts?: (Text & { value: Text; source: string })[];
  bracket?: Series[];
  events?: { name: string; league: string; start: string | null; end?: string; when?: Text; source: string }[];
  rosters?: (Text & { team: string; date: string; source: string })[];
  /** Official schedule (lolesports.com), times in UTC. */
  schedule?: { league: string; date: string; a: string; b: string; bo: number; week?: string }[];
  scheduleSource?: string;
};

const day = (iso: string, lang: Lang, year = false) =>
  new Date(iso).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });

function Cup({ size = 44 }: { size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className="es-cup">
      <defs>
        <linearGradient id="es-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a8" /><stop offset=".55" stopColor="#e2b85a" /><stop offset="1" stopColor="#9c7428" />
        </linearGradient>
      </defs>
      <path d="M14 6h20v9c0 7.2-4.5 12.5-10 12.5S14 22.2 14 15z" fill="url(#es-gold)" />
      <path d="M14 9H7.5c0 6 3 9.5 7.6 10M34 9h6.5c0 6-3 9.5-7.6 10" fill="none" stroke="url(#es-gold)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M21 27h6l1.2 7h-8.4z" fill="url(#es-gold)" />
      <rect x="15" y="34" width="18" height="6" rx="1.6" fill="url(#es-gold)" />
      <path d="M19 10.5c0 5 1.4 8.4 3.6 10.2" fill="none" stroke="#fff6d8" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** The last big title: the winner, big, with the final's score, MVP, date and place. */
export function Champion({ f, lang }: { f: NonNullable<Esports["featured"]>; lang: Lang }) {
  const fr = lang === "fr";
  return (
    <article className="es-champ">
      <span aria-hidden className="es-glow" />
      <span aria-hidden className="es-shine" />
      <p className="es-kicker">{fr ? `Champion du monde · ${f.event.replace(/\D+/g, "")}` : `World champion · ${f.event.replace(/\D+/g, "")}`}</p>
      <div className="es-champ-main">
        <span className="es-champ-logo"><TeamLogo code={f.winner} size={64} /><Cup size={26} /></span>
        <b className="es-champ-tag">{f.winner}</b>
        <span className="es-champ-name">
          <span>{f.winnerName}</span>
          <span className="es-champ-final">{f.score[0]}–{f.score[1]} {fr ? "contre" : "vs"} <TeamLogo code={f.runnerUp} size={16} /> {f.runnerUpName}</span>
        </span>
      </div>
      <dl className="es-champ-meta">
        <div><dt>{fr ? "MVP de la finale" : "Finals MVP"}</dt><dd>{f.mvp}</dd></div>
        <div><dt>{fr ? "Finale" : "Final"}</dt><dd>{day(f.date, lang, true)}</dd></div>
        <div><dt>{fr ? "Lieu" : "Venue"}</dt><dd>{f.place[lang]}</dd></div>
      </dl>
      <p className="es-champ-line">{f.line[lang]}</p>
    </article>
  );
}

/** One series: two lines, the winner bright, the loser dimmed. */
function Box({ s, lang }: { s: Series; lang: Lang }) {
  const w = s.score[0] > s.score[1] ? 0 : 1;
  return (
    <div className="es-box" title={day(s.date, lang)}>
      {[s.a, s.b].map((t, i) => (
        <p key={t} className={i === w ? "is-win" : "is-out"}><TeamLogo code={t} size={18} /><span>{t}</span><b>{s.score[i]}</b></p>
      ))}
    </div>
  );
}

/** The knockout bracket: quarterfinals, semifinals, final, joined by lines. Each round's series in the order that feeds the next. */
export function Bracket({ games, lang }: { games: Series[]; lang: Lang }) {
  const fr = lang === "fr";
  const rounds: [Series["stage"], string][] = [["QF", fr ? "Quarts" : "Quarters"], ["SF", fr ? "Demies" : "Semis"], ["F", fr ? "Finale" : "Final"]];
  return (
    <div className="es-bracket">
      {rounds.map(([st, label]) => (
        <div key={st} className={`es-round is-${st.toLowerCase()}`}>
          <p className="es-round-label">{label}</p>
          <div className="es-round-games">
            {games.filter((g) => g.stage === st).map((g) => <div key={g.a + g.b} className="es-slot"><Box s={g} lang={lang} /></div>)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** What comes next: league, event, and its start date or what is known of it. */
export function Upcoming({ events, lang }: { events: NonNullable<Esports["events"]>; lang: Lang }) {
  return (
    <ul className="es-next">
      {events.map((e) => (
        <li key={e.name}>
          <span className={`es-league is-${e.league.toLowerCase()}`}>{e.league === "INTL" ? (lang === "fr" ? "Mondial" : "Intl") : e.league}</span>
          <b>{e.name}</b>
          <span className="es-next-when">{e.start ? `${day(e.start, lang)}${e.end ? ` → ${day(e.end, lang)}` : ""}` : e.when?.[lang]}</span>
        </li>
      ))}
    </ul>
  );
}

/** Confirmed roster moves for next season, one card per team. */
export function Rosters({ list, lang }: { list: NonNullable<Esports["rosters"]>; lang: Lang }) {
  return (
    <ul className="es-rosters">
      {list.map((r) => (
        <li key={r.team + r.date}>
          <p><span className="es-team"><TeamLogo code={r.team} size={30} />{r.team}</span><span>{day(r.date, lang)}</span></p>
          <p className="es-roster-text">{r[lang]}</p>
          <a href={r.source} target="_blank" rel="noreferrer" className="es-src">{lang === "fr" ? "Source" : "Source"} ↗</a>
        </li>
      ))}
    </ul>
  );
}

/** The next league matches, grouped by day: the two teams with their logos, and the time. */
export function Schedule({ games, lang, max }: { games: NonNullable<Esports["schedule"]>; lang: Lang; max?: number }) {
  const list = max ? games.slice(0, max) : games;
  const loc = lang === "fr" ? "fr-FR" : "en-US";
  const days = new Map<string, typeof list>();
  for (const g of list) { const k = new Date(g.date).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" }); days.set(k, [...(days.get(k) ?? []), g]); }
  return (
    <div className="es-sched">
      {[...days].map(([d, gs]) => (
        <section key={d}>
          <p className="es-sched-day">{d}</p>
          <ul>
            {gs.map((g) => (
              <li key={g.date + g.a}>
                <span className={`es-league is-${g.league.toLowerCase()}`}>{g.league}</span>
                <span className="es-sched-team is-a">{g.a}<TeamLogo code={g.a} size={26} /></span>
                <time className="es-sched-time" dateTime={g.date}>{new Date(g.date).toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}</time>
                <span className="es-sched-team"><TeamLogo code={g.b} size={26} />{g.b}</span>
                <span className="es-sched-bo">Bo{g.bo}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
