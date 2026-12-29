"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CONTACT } from "@/lib/brand";
import { dict, type Lang } from "@/lib/i18n";
import { Mascot } from "./Mascot";

type Kind = "idea" | "annoy" | "bug";
const KINDS: Kind[] = ["idea", "annoy", "bug"];

const T = dict(
  {
    title: ["An idea for thebuild?", "Something that bugs you?"],
    sub: "We read everything, and what comes up most goes first.",
    kind: "What is it?",
    kinds: { idea: "An idea", annoy: "Something bugs me", bug: "A mistake" },
    label: "Your message",
    ph: { idea: "E.g. a recap of my year", annoy: "E.g. a page that is too slow", bug: "E.g. a wrong number" },
    send: "Send",
    sending: "Sending…",
    sent: "Sent",
    thanks: "Thanks, it's noted.",
    again: "Send another",
    failed: "It did not go through.",
    mail: "Write to us instead",
  },
  {
    fr: {
      title: ["Une idée pour thebuild\u00a0?", "Un truc qui te gêne\u00a0?"], // no-break space: the "?" never sits alone on a phone line
      sub: "On lit tout, et ce qui revient le plus passe en premier.",
      kind: "C'est quoi\u00a0?",
      kinds: { idea: "Une idée", annoy: "Ça me gêne", bug: "Une erreur" },
      label: "Ton message",
      ph: { idea: "Ex. : le récap de mon année", annoy: "Ex. : une page trop lente", bug: "Ex. : un chiffre faux" },
      send: "Envoyer",
      sending: "Envoi…",
      sent: "Envoyé",
      thanks: "Merci, c'est noté.",
      again: "En envoyer une autre",
      failed: "Ça n'est pas parti.",
      mail: "Écris-nous plutôt",
    },
  },
);

/** The page the message was sent from, without the Riot ID a profile or live game address carries: the region is enough to find a bug. */
const pageOf = (path: string) => path.replace(/^\/(player|game)\/([^/]+)\/[^/]+/, "/$1/$2/…");

/**
 * The idea box at the top of the footer, on every page: a visitor picks what it is (an idea, something that bugs them,
 * a mistake), writes one line and sends it. POST /api/ideas with { kind, text, page, lang, website }; `website` is a field
 * people never see, so only robots fill it. If the send fails, the visitor can still mail the same words.
 */
export function IdeaBox({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [kind, setKind] = useState<Kind>("idea");
  const [text, setText] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const ready = text.trim().length >= 3 && status !== "sending";
  // "Send" turns into a progress bar while the message travels, then comes back as a green "Sent" pill
  // (the same gesture as the profile's Update). phase drives the CSS; size pins the button so it can be animated.
  const btn = useRef<HTMLButtonElement>(null);
  const pill = useRef({ w: 0, h: 0 });
  const [phase, setPhase] = useState<"idle" | "bar" | "fill" | "done" | "fail">("idle");
  const [p, setP] = useState(0);
  const [size, setSize] = useState<{ width?: number; height?: number }>({});

  useEffect(() => {
    if (phase !== "bar") return;
    const t0 = performance.now();
    const id = window.setInterval(() => setP(0.9 * (1 - Math.exp(-(performance.now() - t0) / 900))), 100);
    return () => window.clearInterval(id);
  }, [phase]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setStatus("sending");
    const b = btn.current;
    if (b) {
      pill.current = { w: b.offsetWidth, h: b.offsetHeight };
      b.style.width = `${b.offsetWidth}px`; // from "auto" nothing animates: pin the size first, then stretch it
      b.style.height = `${b.offsetHeight}px`;
      void b.offsetWidth;
    }
    setSize({ width: Math.round(pill.current.w * 1.7), height: 6 });
    setP(0.04);
    setPhase("bar");
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    try {
      const r = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, text: text.trim(), page: pageOf(location.pathname), lang, website: trap }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setP(1);
      setPhase("fill");
      await wait(340);
      setPhase("done");
      setSize({ width: pill.current.w, height: pill.current.h });
      await wait(1100);
      setStatus("sent");
      setText("");
    } catch {
      setPhase("fail");
      await wait(380);
      setSize({ width: pill.current.w, height: pill.current.h });
      setStatus("error");
    }
    setPhase("idle");
    setP(0);
    await wait(300);
    setSize({});
  }

  const mailto = `mailto:${CONTACT}?subject=${encodeURIComponent(`thebuild · ${t.kinds[kind]}`)}&body=${encodeURIComponent(text)}`;
  return (
    <section className="ft-idea" aria-labelledby="ft-idea-title">
      <div className="ft-idea-head">
        <h2 id="ft-idea-title">{t.title.map((line) => <span key={line}>{line}</span>)}</h2>
        <p>{t.sub}</p>
      </div>
      <form className="ft-idea-form" onSubmit={send}>
        {status === "sent" ? (
          <p className="ft-idea-done" role="status">
            {t.thanks}
            <button type="button" onClick={() => setStatus("idle")}>{t.again}</button>
          </p>
        ) : (
          <>
            <div className="ft-idea-field">
              <input name="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={t.ph[kind]} aria-label={t.label} autoComplete="off" />
              <input name="website" value={trap} onChange={(e) => setTrap(e.target.value)} className="ft-idea-trap" tabIndex={-1} autoComplete="off" aria-hidden />
              <button ref={btn} type="submit" className="ft-idea-send btn-grad" disabled={!ready} data-phase={phase} aria-busy={phase === "bar" || undefined}
                aria-label={phase === "bar" || phase === "fill" ? t.sending : undefined} style={{ ...size, "--p": p } as React.CSSProperties}>
                <span>
                  {phase === "done" && <svg aria-hidden viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5l3 3 7-7" /></svg>}
                  {phase === "done" ? t.sent : t.send}
                </span>
                <i className="ft-idea-fill" aria-hidden />
              </button>
            </div>
            <fieldset className="ft-idea-kinds">
              <legend className="sr-only">{t.kind}</legend>
              {KINDS.map((k) => (
                <label key={k}>
                  <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                  <span>{t.kinds[k]}</span>
                </label>
              ))}
            </fieldset>
            {status === "error" && <p className="ft-idea-error" role="alert">{t.failed} <a href={mailto}>{t.mail}</a></p>}
          </>
        )}
      </form>
      <Mascot pose="saute" size={96} motion={status === "sent" ? "hop" : "breathe"} decorative className="ft-idea-pic" />
    </section>
  );
}
