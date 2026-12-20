"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Hold to confirm, for what cannot be undone: a fill sweeps across while the button is held (mouse, finger, or Space /
 * Enter), and the action runs only when it is full. Let go too early and it drains back. (globals.css .hold-*)
 */
export function HoldButton({ label, holding, busy, ms = 1600, onConfirm, describedBy }: {
  label: string;
  /** Shown while held: "Keep holding…". */
  holding: string;
  /** Shown once confirmed, while the action runs. */
  busy: string;
  ms?: number;
  onConfirm: () => void;
  describedBy?: string;
}) {
  const [state, setState] = useState<"idle" | "holding" | "done">("idle");
  const now = useRef(state);
  now.current = state;
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const start = () => {
    if (now.current !== "idle") return;
    setState("holding");
    timer.current = window.setTimeout(() => { setState("done"); onConfirm(); }, ms);
  };
  const stop = () => {
    if (now.current !== "holding") return;
    window.clearTimeout(timer.current);
    setState("idle");
  };

  return (
    <button type="button" className="hold-btn" data-state={state} aria-describedby={describedBy} aria-disabled={state === "done" || undefined}
      style={{ "--hold": `${ms}ms` } as React.CSSProperties}
      onPointerDown={(e) => { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); start(); } }}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") stop(); }}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}>
      <span className="hold-fill" aria-hidden />
      <span className="hold-label" aria-live="polite">{state === "holding" ? holding : state === "done" ? busy : label}</span>
    </button>
  );
}
