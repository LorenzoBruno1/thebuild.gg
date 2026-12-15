"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Form = boolean[] | null;
// One request per player for the page's life; a failure is forgotten so the next hover asks again.
const asked = new Map<string, Promise<Form>>();
const load = (region: string, puuid: string) => {
  const k = `${region}:${puuid}`;
  if (!asked.has(k)) {
    asked.set(k, fetch(`/api/form?region=${encodeURIComponent(region)}&p=${encodeURIComponent(puuid)}`)
      .then((r) => (r.ok ? r.json().then((j: { form: boolean[] }) => j.form) : Promise.reject()))
      .catch(() => { asked.delete(k); return null; }));
  }
  return asked.get(k)!;
};

/**
 * Wraps a player's name in a game's 10-player table: while the pointer rests on it, a small card above the name shows
 * their last five results (V / D, most recent first). It goes as soon as the pointer leaves. Nothing is asked until the
 * pointer has stayed a moment, so sweeping across the table costs nothing.
 */
export function PlayerForm({ region, puuid, lang, children }: { region: string; puuid: string; lang: string; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [form, setForm] = useState<Form | undefined>(undefined);

  const hide = () => { window.clearTimeout(timer.current); setAt(null); };
  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const b = ref.current?.getBoundingClientRect();
      if (!b) return;
      setAt({ x: b.left, y: b.top });
      load(region, puuid).then(setForm);
    }, 160);
  };
  // The card is placed once, from where the name was: a scroll would leave it behind, so it goes.
  useEffect(() => {
    if (!at) return;
    window.addEventListener("scroll", hide, { passive: true, once: true });
    return () => window.removeEventListener("scroll", hide);
  }, [at]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const fr = lang === "fr";
  return (
    <span ref={ref} onPointerEnter={show} onPointerLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {at && form !== null && createPortal(
        <span role="tooltip" className="pf-tip" style={{ left: at.x, top: at.y }}>
          {form === undefined
            ? [0, 1, 2, 3, 4].map((i) => <i key={i} className="pf-wait" />)
            : form.length
              ? form.map((w, i) => <b key={i} className={w ? "is-win" : "is-loss"}>{w ? (fr ? "V" : "W") : (fr ? "D" : "L")}</b>)
              : <span className="pf-none">{fr ? "Aucune partie" : "No games"}</span>}
        </span>,
        document.body,
      )}
    </span>
  );
}
