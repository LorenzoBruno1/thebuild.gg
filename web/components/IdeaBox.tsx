"use client";

import { useState, type FormEvent } from "react";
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
    thanks: "Thanks, it's noted.",
    again: "Send another",
    failed: "It did not go through.",
    mail: "Write to us instead",
  },
  {
    fr: {
      title: ["Une idée pour thebuild ?", "Un truc qui te gêne ?"],
      sub: "On lit tout, et ce qui revient le plus passe en premier.",
      kind: "C'est quoi ?",
      kinds: { idea: "Une idée", annoy: "Ça me gêne", bug: "Une erreur" },
      label: "Ton message",
      ph: { idea: "Ex. : le récap de mon année", annoy: "Ex. : une page trop lente", bug: "Ex. : un chiffre faux" },
      send: "Envoyer",
      sending: "Envoi…",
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

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setStatus("sending");
    try {
      const r = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, text: text.trim(), page: pageOf(location.pathname), lang, website: trap }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setStatus("sent");
      setText("");
    } catch {
      setStatus("error");
    }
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
              <button type="submit" className="ft-idea-send btn-grad" disabled={!ready}>{status === "sending" ? t.sending : t.send}</button>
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
