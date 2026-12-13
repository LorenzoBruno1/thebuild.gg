"use client";
import Link from "next/link";
import { useRef, useState } from "react";

type It = { id: number; name: string };
type Props = {
  pct: number; perfect: boolean;
  /** The game's analysis page, open at its build review. */
  href?: string; more?: string;
  mine: (It & { v: number })[]; best: (It & { have: boolean })[];
  labels: { perfect: string; perfectTip: string; score: string; scoreTip: string; why: string; yours: string; ours: string; close: string; cap: string; perfectShort: string; verdict: [string, string, string, string, string]; note: string };
};

const icon = (id: number, name: string, size: number) => (
  <Link href={`/item/${id}`} className="item-link" style={{ display: "block", flex: "none", borderRadius: 6 }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/dd/item/${id}.webp`} alt={name} width={size} height={size} style={{ display: "block", borderRadius: 6 }} />
  </Link>
);
/** 0 recommended, 1 offered swap, 2 common pick, 3 neither. */
const rank = (v: number) => (v < 0 ? 4 : v >= 1 ? 0 : v >= 0.9 ? 1 : v >= 0.5 ? 2 : 3);
const TONE = ["#7fd6a0", "#9fc3ee", "#e6c98a", "#e2a6a0", "#8b938f"];

/**
 * The build verdict of a game, beside its items: a slim vertical meter, gold and full for a perfect build, otherwise
 * filled to the score with the percentage. Hover says what it is; a click opens the reasons, item by item. It lives inside the row's
 * <summary>, so its clicks are kept from toggling the row.
 */
export function BuildCell({ pct, perfect, mine, best, labels, href, more }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const show = () => { setOpen(true); dlg.current?.showModal(); };
  const tone = perfect ? "#f0d9a4" : `hsl(205 ${Math.round(15 + 70 * (pct / 100) ** 2)}% ${Math.round(45 + 25 * (pct / 100))}%)`;
  return (
    <span className="bcell-wrap" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
      {/* The same slim meter as before, for the build: gold and full when perfect, otherwise filled to the score. */}
      <button type="button" onClick={() => (href ? window.location.assign(href) : show())} aria-label={perfect ? labels.perfect : `${labels.score} ${pct} %`} className={`bcell ${perfect ? "is-perfect" : ""}`} style={{ "--c": tone } as React.CSSProperties}>
        <span className="bcell-meter" aria-hidden><span style={{ height: `${Math.max(6, pct)}%` }} /></span>
        <span className="bcell-text">
          <span className="bcell-cap">{labels.cap}</span>
          <b>{perfect ? labels.perfectShort : <>{pct}<small>%</small></>}</b>
        </span>
      </button>
      <span role="tooltip" className="bcell-tip">
        <b>{perfect ? labels.perfect : `${labels.score} ${pct} %`}</b>
        <span>{perfect ? labels.perfectTip : labels.scoreTip}</span>
        {!perfect && <em>{labels.why}</em>}
      </span>
      <dialog ref={dlg} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }} className="bcell-dialog">
        {open && (
          <div style={{ padding: 22 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <h2 style={{ fontSize: 19, fontWeight: 800 }}>{perfect ? labels.perfect : <>{labels.score} <span style={{ color: tone }}>{pct} %</span></>}</h2>
              <button type="button" onClick={() => dlg.current?.close()} aria-label={labels.close} className="text-mute hover:text-ink" style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 8, cursor: "pointer" }}>
                <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m3.5 3.5 9 9M12.5 3.5l-9 9" /></svg>
              </button>
            </div>
            <p className="text-mute" style={{ marginTop: 6, fontSize: 13, lineHeight: 1.45 }}>{perfect ? labels.perfectTip : labels.scoreTip}</p>

            <h3 className="cap text-label" style={{ marginTop: 18, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em" }}>{labels.yours}</h3>
            <ul style={{ marginTop: 8, display: "grid", gap: 6 }}>
              {mine.map((it, i) => { const k = rank(it.v); return (
                <li key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 10px", borderRadius: 10, background: "rgb(255 255 255 / 0.04)", fontSize: 13.5 }}>
                  {icon(it.id, it.name, 30)}
                  <span style={{ fontWeight: 700, minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name}</span>
                  <span style={{ color: TONE[k], fontSize: 12, fontWeight: 700, textAlign: "right" }}>{k === 0 ? "✓ " : k === 3 ? "✕ " : ""}{labels.verdict[k]}</span>
                </li>
              ); })}
            </ul>

            <h3 className="cap text-label" style={{ marginTop: 18, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em" }}>{labels.ours}</h3>
            <ul style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 8 }}>
              {best.map((it, i) => (
                <li key={i} title={it.name} style={{ position: "relative", opacity: it.have ? 1 : 0.92 }}>
                  {icon(it.id, it.name, 38)}
                  {it.have && <span aria-hidden style={{ position: "absolute", right: -4, bottom: -4, display: "grid", placeItems: "center", width: 16, height: 16, borderRadius: 16, background: TONE[0], color: "#0e1210", fontSize: 10, fontWeight: 900 }}>✓</span>}
                </li>
              ))}
            </ul>
            <p className="text-mute" style={{ marginTop: 14, fontSize: 12, lineHeight: 1.45 }}>{labels.note}</p>
            {href && <a href={href} className="bcell-more">{more}<svg aria-hidden viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg></a>}
          </div>
        )}
      </dialog>
    </span>
  );
}
