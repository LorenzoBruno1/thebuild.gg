"use client";
import { createElement, useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * A League model in 3D (a dragon, a jungle companion, a ward), frozen in one pose or playing one of its animations in a
 * loop, swaying slowly from side to side.
 * Shown only where LOCAL_3D is on (components/models3d.ts): the models come from modelviewer.lol, whose terms keep them
 * inside their own embed, so they stay on the computer that tests them until modelviewer.lol agrees.
 * The picture, when given, shows first; the 3D viewer loads after the page, once the frame is near the screen, and takes
 * its place when the model is ready. Zoom and pan are off, so the page still scrolls over it.
 */
const VIEWER = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";

export type Orbit = { theta: number; phi: number; radius: string };

export function Model3D({ src, poster, posterClass, orbit = { theta: -28, phi: 74, radius: "68%" }, target, animation, still = 0, sway = 14, period = 9000, turn = true, minHeight = 380, fov = 30, exposure = 1, style }: {
  src: string;
  /** The picture shown until the model is ready, and kept for anyone without WebGL. */
  poster?: string; posterClass?: string;
  /** Where the camera starts: angle around, angle from above, distance (a share of the model's size, or metres). */
  orbit?: Orbit;
  /** The point the camera looks at, in metres, when the model's own centre is not the right one (a model that moves). */
  target?: string;
  /** An animation of the model played in a loop; for people who ask for reduced motion, its pose at `still` seconds. */
  animation?: string; still?: number;
  /** The sway: this many degrees to each side, over this many milliseconds for a full swing there and back. */
  sway?: number; period?: number;
  /** The visitor can turn the model with the mouse or a finger. Off when the model sits inside a link. */
  turn?: boolean;
  minHeight?: number; fov?: number;
  /** Brighter than 1 for a model whose paint is dark. */
  exposure?: number;
  style?: CSSProperties;
}) {
  const [viewer, setViewer] = useState(false);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // The 3D viewer loads only once the frame is near the screen, and when the browser has a quiet moment: the page shows
  // and answers clicks first (Core Web Vitals), and a visitor who never scrolls to it never downloads it.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let idle = 0;
    const load = () => {
      if (!document.querySelector(`script[src="${VIEWER}"]`)) {
        const s = document.createElement("script");
        s.type = "module"; s.src = VIEWER; document.head.appendChild(s);
      }
      customElements.whenDefined("model-viewer").then(() => setViewer(true));
    };
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      idle = typeof requestIdleCallback === "function" ? requestIdleCallback(load, { timeout: 1500 }) : window.setTimeout(load, 300);
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => { io.disconnect(); if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle); else clearTimeout(idle); };
  }, []);

  useEffect(() => {
    setReady(false);
    const mv = box.current?.querySelector("model-viewer") as (HTMLElement & { play(): void; pause(): void; currentTime: number }) | null;
    if (!mv) return;
    const done = () => {
      if (animation) {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) { mv.currentTime = still; mv.pause(); } else mv.play();
      }
      setReady(true);
    };
    mv.addEventListener("load", done);
    return () => mv.removeEventListener("load", done);
  }, [src, viewer, animation, still]);

  // A slow sway once the model shows: it turns a little to one side, then the other, so it reads as 3D without a hand on it.
  // It stops for good as soon as the visitor turns it, never runs off screen or in a hidden tab, and stays still for people
  // who ask for reduced motion.
  useEffect(() => {
    const mv = box.current?.querySelector("model-viewer") as (HTMLElement & { cameraOrbit: string }) | null;
    if (!ready || !mv || !sway || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, seen = true, held = false;
    const start = performance.now();
    const tick = (now: number) => {
      if (held) return;
      if (seen && !document.hidden) mv.cameraOrbit = `${orbit.theta + sway * Math.sin(((now - start) / period) * 2 * Math.PI)}deg ${orbit.phi}deg ${orbit.radius}`;
      frame = requestAnimationFrame(tick);
    };
    const hold = (e: Event) => { if ((e as CustomEvent<{ source: string }>).detail?.source === "user-interaction") { held = true; cancelAnimationFrame(frame); } };
    const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; });
    io.observe(mv);
    mv.addEventListener("camera-change", hold);
    frame = requestAnimationFrame(tick);
    return () => { held = true; cancelAnimationFrame(frame); io.disconnect(); mv.removeEventListener("camera-change", hold); };
  }, [ready, src, sway, period, orbit.theta, orbit.phi, orbit.radius]);

  return (
    <div ref={box} style={{ position: "relative", justifySelf: "stretch", alignSelf: "stretch", minHeight, display: "grid", placeItems: "center", ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {poster && <img className={posterClass} src={poster} alt="" style={{ transition: "opacity 0.4s ease-out", opacity: ready ? 0 : 1 }} />}
      {viewer && createElement("model-viewer", {
        style: { position: "absolute", inset: 0, width: "100%", height: "100%", background: "transparent", opacity: ready ? 1 : 0, transition: "opacity 0.4s ease-out", ["--poster-color" as string]: "transparent" },
        key: src, src,
        ...(turn ? { "camera-controls": "", "touch-action": "pan-y" } : {}),
        "disable-zoom": "", "disable-pan": "", "interaction-prompt": "none",
        "shadow-intensity": "0", "camera-orbit": `${orbit.theta}deg ${orbit.phi}deg ${orbit.radius}`, "field-of-view": `${fov}deg`,
        ...(target ? { "camera-target": target } : {}),
        // A distance in metres may be farther than the viewer's own fit, which it would otherwise cap.
        ...(orbit.radius.endsWith("m") ? { "max-camera-orbit": `auto auto ${orbit.radius}` } : {}),
        ...(animation ? { "animation-name": animation } : {}),
        ...(exposure !== 1 ? { exposure: String(exposure) } : {}),
      })}
    </div>
  );
}
