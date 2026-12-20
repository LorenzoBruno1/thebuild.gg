"use client";
import { useCallback, useEffect, useRef } from "react";

/**
 * A bubble that follows the pointer leans with its speed, like a sign dragged along: moving right it tips back to the
 * left, and when the pointer slows it swings back upright with a small overshoot (the transition on `rotate`, set where
 * the bubble is drawn). Returns the bubble's ref and a handler to call from the area's onPointerMove / onMouseMove.
 * Mouse only, and nothing under prefers-reduced-motion.
 */
export function useSwing<T extends HTMLElement>(max = 9) {
  const ref = useRef<T>(null);
  const s = useRef({ x: 0, t: 0, v: 0, rest: 0 });

  const move = useCallback((e: React.PointerEvent | React.MouseEvent) => {
    if ("pointerType" in e && e.pointerType !== "mouse") return;
    const st = s.current;
    const dt = e.timeStamp - st.t;
    // Speed in px per ms, smoothed so a jittery mouse doesn't shake it.
    st.v = st.t && dt > 0 && dt < 100 ? 0.6 * st.v + 0.4 * ((e.clientX - st.x) / dt) : 0;
    st.x = e.clientX;
    st.t = e.timeStamp;
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.rotate = `${Math.max(-max, Math.min(max, -st.v * 8)).toFixed(2)}deg`;
    window.clearTimeout(st.rest);
    st.rest = window.setTimeout(() => { st.v = 0; if (ref.current) ref.current.style.rotate = "0deg"; }, 80);
  }, [max]);

  useEffect(() => () => window.clearTimeout(s.current.rest), []);
  return [ref, move] as const;
}

/** The swing back: a short spring that overshoots a little, so the bubble seems to hang from the pointer. */
export const SWING_TRANSITION = "rotate 340ms cubic-bezier(0.34, 1.56, 0.64, 1)";
