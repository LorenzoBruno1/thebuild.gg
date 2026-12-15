"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { Mascot } from "@/components/Mascot";

/** One step ticks every STEP ms; once the last one is ticked the screen holds HOLD ms, then gives way to the analysis. */
const STEP = 480, HOLD = 450;
// The loading screen and the page that replaces it are two components: they share the moment the wait began, so the
// steps carry on where they were instead of starting again.
let startedAt = 0, waiting = false;

/** The analysis screen: the mascot in a ring that fills, and four steps ticked one after another. The last step waits for `ready`. */
function Screen({ start, ready, onDone }: { start: number; ready: boolean; onDone?: () => void }) {
  const fr = useLang() === "fr";
  const steps = fr ? ["Lecture de la partie", "Minute par minute", "Comparaison avec ton rang", "Conseils du coach"] : ["Reading the game", "Minute by minute", "Comparing with your rank", "Coach tips"];
  const [n, setN] = useState(0);
  const ring = useRef<SVGCircleElement>(null);
  useEffect(() => {
    // Every frame: the ring follows the clock itself, so it fills in one even sweep while the steps tick along it.
    // Until the analysis is there it stops just short of full.
    let id = 0;
    const frame = () => {
      const x = Number.isFinite(start) ? Math.max(0, (performance.now() - start) / (STEP * steps.length)) : 0;
      if (ring.current) ring.current.style.strokeDashoffset = String(100 - Math.min(ready ? 1 : 0.92, x) * 100);
      setN(Math.min(ready ? steps.length : steps.length - 1, Math.floor(x * steps.length)));
      id = requestAnimationFrame(frame);
    };
    frame();
    return () => cancelAnimationFrame(id);
  }, [start, ready, steps.length]);
  const done = n >= steps.length;
  useEffect(() => {
    if (!done || !onDone) return;
    const id = setTimeout(onDone, HOLD);
    return () => clearTimeout(id);
  }, [done, onDone]);
  return (
    <div className="an-load mx-auto max-w-[1240px] px-3 sm:px-6" role="status">
      <div>
        <div className="an-ring is-live mx-auto">
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" className="bg" /><circle cx="60" cy="60" r="52" pathLength="100" className="fg" ref={ring} /></svg>
          <b><Mascot pose={done ? "saute" : "serviette"} size={72} decorative /></b>
        </div>
        <p className="an-title mt-5">{done ? (fr ? "Analyse prête" : "Analysis ready") : <>{fr ? "Analyse en cours" : "Analysing"}<i>.</i><i>.</i><i>.</i></>}</p>
        <div className="an-steps is-live mt-4">{steps.map((s, i) => <span key={s} className={i < n ? "is-on" : i === n ? "is-now" : ""}>{s}</span>)}</div>
      </div>
    </div>
  );
}

/** Shown while the server is still working on the game. */
export function AnalysisLoading() {
  const [start, setStart] = useState<number | null>(null);
  useEffect(() => { startedAt = performance.now(); waiting = true; setStart(startedAt); }, []);
  return <Screen start={start ?? Infinity} ready={false} />;
}

/**
 * Wraps the finished analysis: keeps the loading screen up until its four steps are ticked, even when the server
 * answered at once, so the reader sees the analysis happen instead of a flash.
 */
export function AnalysisGate({ children }: { children: React.ReactNode }) {
  const [start, setStart] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setOpen(true); return; }
    setStart(waiting ? startedAt : performance.now());
    waiting = false;
  }, []);
  if (open) return <>{children}</>;
  return (
    <>
      <Screen start={start ?? Infinity} ready={start != null} onDone={() => setOpen(true)} />
      {/* Kept in the page, out of sight, so it is ready the moment the screen lifts. */}
      <div aria-hidden style={{ visibility: "hidden", height: 0, overflow: "hidden" }}>{children}</div>
    </>
  );
}
