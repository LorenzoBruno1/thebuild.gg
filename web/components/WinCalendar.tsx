"use client";

import { useEffect, useRef, useState } from "react";

/** One day of the calendar: its date (YYYY-MM-DD, in the player's server time zone) and its solo games. */
export type CalDay = { k: string; w: number; l: number };

export type CalLabels = {
  lang: "fr" | "en";
  /** "4 derniers mois" / "12 derniers mois". */
  short: string;
  long: string;
  open: string;
  close: string;
  wins: string;
  losses: string;
  /** Shown in the large view while the oldest games are still being read; empty when all are there. */
  pending: string;
};

/** Columns shown in the profile's left column: the current week and the 17 before it, about four months. */
const SHORT_WEEKS = 18;

const dateOf = (k: string) => new Date(`${k}T12:00:00Z`);

/**
 * The days as GitHub draws contributions: one column per week (Monday on top), one square per day, green when the day
 * has more wins than losses, red when it has more losses, stronger the more one side leads. `days` starts on a Monday
 * and ends today; days before `from` are outside the twelve months read, days before `known` are not read yet.
 */
function Grid({ days, from, known, labels, big }: { days: CalDay[]; from: string; known: string; labels: CalLabels; big?: boolean }) {
  const fr = labels.lang === "fr";
  const weeks: CalDay[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  // A month's name sits over the first week that starts in it, if there is room for it before the next one.
  const monthName = (k: string) => dateOf(k).toLocaleDateString(fr ? "fr-FR" : "en-GB", { month: "short", timeZone: "UTC" }).replace(".", "");
  const marks: { col: number; name: string }[] = [];
  weeks.forEach((w, c) => {
    const m = w[0].k.slice(0, 7);
    if (c > 0 && m === weeks[c - 1][0].k.slice(0, 7)) return;
    if (c === 0 && weeks[2] && weeks[2][0].k.slice(0, 7) !== m) return;
    marks.push({ col: c, name: monthName(w[0].k) });
  });
  const dateName = (k: string) => dateOf(k).toLocaleDateString(fr ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
  const today = days[days.length - 1]?.k;
  const dayNames = fr ? ["Lun", "", "Mer", "", "Ven", "", ""] : ["Mon", "", "Wed", "", "Fri", "", ""];
  return (
    <div className={`wc-grid ${big ? "is-big" : ""}`} style={{ "--weeks": weeks.length } as React.CSSProperties}>
      <ol className="wc-months" aria-hidden>
        {marks.map((m) => <li key={m.col} style={{ gridColumn: m.col + 1 }}>{m.name}</li>)}
      </ol>
      <ol className="wc-names" aria-hidden>{dayNames.map((n, i) => <li key={i}>{n}</li>)}</ol>
      <ol className="wc-days">
        {days.map((d) => {
          if (d.k < from) return <li key={d.k} className="is-out" />;
          if (d.k < known) return <li key={d.k} className="is-unread" title={dateName(d.k)} />;
          const n = d.w + d.l;
          const tone = !n ? "" : d.w > d.l ? "is-win" : d.l > d.w ? "is-loss" : "is-tie";
          // Three strengths, as on GitHub: a lead of one game, two, three or more.
          const lead = Math.min(3, Math.abs(d.w - d.l));
          const what = n ? `${plural(d.w, fr ? "victoire" : "win", fr ? "victoires" : "wins")}, ${plural(d.l, fr ? "défaite" : "loss", fr ? "défaites" : "losses")}` : fr ? "aucune partie" : "no game";
          return <li key={d.k} className={`${tone} ${d.k === today ? "is-today" : ""}`} data-lead={lead || undefined} title={`${dateName(d.k)} : ${what}`} aria-label={n ? `${dateName(d.k)}, ${what}` : undefined} />;
        })}
      </ol>
    </div>
  );
}

/** The diverging key: more losses on the left, more wins on the right, a tie in the middle. */
function Key({ labels }: { labels: CalLabels }) {
  return (
    <p className="wc-key">
      <span>{labels.losses}</span>
      <i className="is-loss" data-lead="3" /><i className="is-loss" data-lead="2" /><i className="is-loss" data-lead="1" />
      <i className="is-tie" />
      <i className="is-win" data-lead="1" /><i className="is-win" data-lead="2" /><i className="is-win" data-lead="3" />
      <span>{labels.wins}</span>
    </p>
  );
}

const totals = (days: CalDay[], known: string) => days.reduce((a, d) => (d.k < known ? a : { w: a.w + d.w, l: a.l + d.l }), { w: 0, l: 0 });

export function WinCalendar({ days, from, known, labels }: { days: CalDay[]; from: string; known: string; labels: CalLabels }) {
  const fr = labels.lang === "fr";
  const recent = days.slice(Math.max(0, days.length - (SHORT_WEEKS - 1) * 7 - (days.length % 7 || 7)));
  const dlg = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    // On a narrow screen the year scrolls sideways: it opens on the most recent weeks.
    if (open && scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [open]);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!open) { setShown(false); return; }
    const a = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(a);
  }, [open]);
  const short = totals(recent, known), year = totals(days, known);
  const score = (t: { w: number; l: number }) => (
    <span className="wc-total"><b className="text-accent">{t.w} {fr ? "V" : "W"}</b> · <b className="text-enemy">{t.l} {fr ? "D" : "L"}</b></span>
  );
  const expand = (
    <svg aria-hidden viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" /></svg>
  );
  return (
    <div className="pt-month">
      <div className="pt-month-head">
        <h2 className="cap text-[11px] font-bold tracking-wider text-label">{labels.short}</h2>
        {score(short)}
        <button type="button" className="wc-open" onClick={() => setOpen(true)} aria-label={labels.open} title={labels.open}>{expand}</button>
      </div>
      <div className="wc-zoom" onClick={() => setOpen(true)}>
        <Grid days={recent} from={from} known={known} labels={labels} />
      </div>
      <Key labels={labels} />

      <dialog ref={dlg} className={`wc-dlg ${shown ? "is-in" : ""}`} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === dlg.current) setOpen(false); }}>
        {open && (
          <div>
            <div className="wc-dlg-head">
              <h2 className="cap text-sm font-bold tracking-wider text-label">{labels.long}</h2>
              {score(year)}
              <button type="button" className="wc-close" onClick={() => setOpen(false)} aria-label={labels.close}>
                <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m3.5 3.5 9 9M12.5 3.5l-9 9" /></svg>
              </button>
            </div>
            <div className="wc-scroll" ref={scroller}>
              <Grid days={days} from={from} known={known} labels={labels} big />
            </div>
            <div className="wc-dlg-foot">
              <Key labels={labels} />
              {labels.pending && <p className="wc-pending">{labels.pending}</p>}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
