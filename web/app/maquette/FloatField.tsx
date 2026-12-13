"use client";
import { useEffect, useRef } from "react";

// Where each sphere floats (% of the stage) and how near it is: 0 far and small, 1 close, large and out of focus.
// The first six sit at mid depth, in focus: they are "the build" that lines up now and then.
const SPOTS: [x: number, y: number, z: number][] = [
  [20, 34, 0.5], [80, 30, 0.52], [13, 66, 0.48], [87, 64, 0.5], [30, 82, 0.46], [71, 84, 0.5],
  [5, 24, 1], [95, 86, 0.95], [97, 22, 0.8], [4, 90, 0.78],
  [34, 16, 0.14], [66, 14, 0.1], [50, 92, 0.16], [24, 54, 0.08], [77, 50, 0.12], [58, 6, 0.2], [42, 6, 0.05],  [9, 46, 0.3], [91, 44, 0.28], [16, 12, 0.22], [84, 10, 0.26], [40, 94, 0.3], [62, 96, 0.24], [3, 60, 0.18], [96, 56, 0.2], [22, 96, 0.12],
];
// On a phone the six sharp ones keep clear of the name, the search and the hint.
const PHONE: [x: number, y: number][] = [[16, 17], [84, 15], [10, 75], [90, 73], [30, 94], [72, 95]];
const ease = (m: number) => (m < 0.5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2);

/**
 * Mock-up P: the shop's items float in the dark at different depths, like a photograph with a shallow focus. Those in
 * the middle distance are sharp; the near ones are large and blurred, the far ones small and dim. The whole field
 * shifts with the pointer, nearer spheres more than far ones. Every few seconds the six sharp ones glide into a line
 * under the search, a finished build, then drift apart again. It keeps floating, without lining up, while the search is used.
 */
export function FloatField({ items }: { items: number[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const orbs = [...el.querySelectorAll<HTMLElement>(".p-orb")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    type V = { x: number; y: number; s: number; b: number; o: number };
    const state = orbs.map((_, i) => ({ seed: i * 2.39, from: { x: 0, y: 0, s: 0, b: 0, o: 0 } as V, now: null as V | null }));
    const INNER = Math.min(12, orbs.length), OUTER = orbs.length - INNER;
    let raf = 0, px = 0, py = 0, tx = 0, ty = 0, seen = true, cur = -1, at = 0;
    const t0 = performance.now();
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; };
    const frame = (now: number) => {
      raf = 0;
      const t = (now - t0) / 1000, W = el.clientWidth, H = el.clientHeight, small = W < 700;
      px += (tx - px) * 0.05; py += (ty - py) * 0.05;
      // The figures, in a loop of 17 s: 0 adrift, 1 in orbit around the name, 2 six of them drop into a build under the search.
      // While the search is in use they stay adrift.
      const busy = !!el.parentElement?.querySelector("input:focus"), phase = t % 17;
      const form = still || busy ? 0 : phase < 4 ? 0 : phase < 10.5 ? 1 : phase < 14.5 ? 2 : 0;
      if (form !== cur) {
        // Every sphere leaves from wherever it is now; the very first time, from behind the name.
        state.forEach((st) => { st.from = st.now ? { ...st.now } : { x: W / 2, y: H * 0.42, s: 0, b: 0, o: 0 }; });
        cur = form; at = t;
      }
      el.classList.toggle("lined", form === 2); el.dataset.form = String(form);
      const adrift = (i: number): V => {
        const z = SPOTS[i % SPOTS.length][2], st = state[i];
        const [sx, sy] = small && i < 6 ? PHONE[i] : SPOTS[i % SPOTS.length];
        return {
          x: (sx / 100) * W + Math.sin(t * 0.21 + st.seed) * (10 + z * 26) + px * (z - 0.25) * -120,
          y: (sy / 100) * H + Math.cos(t * 0.17 + st.seed * 1.7) * (8 + z * 20) + py * (z - 0.25) * -90,
          s: (small ? 0.62 : 1) * (38 + z * z * 250 + z * 60), b: Math.abs(z - 0.5) * (z > 0.5 ? 26 : 9), o: z < 0.3 ? 0.38 + z : z > 0.7 ? 0.8 : 1,
        };
      };
      const orbit = (i: number, wide = 1): V => {
        // Two rings around the name and the search: a sharp inner one, a dim outer one turning the other way. Lower on the ring reads as nearer.
        const inner = i < INNER, a = inner ? (i / INNER) * 6.2832 + t * 0.2 : ((i - INNER) / Math.max(1, OUTER)) * 6.2832 - t * 0.11;
        const rx = inner ? (small ? W * 0.58 : Math.min(W * 0.37, 540)) : small ? W * 0.72 : Math.min(W * 0.5, 760);
        const ry = inner ? (small ? H * 0.38 : Math.min(H * 0.37, 330)) : small ? H * 0.49 : Math.min(H * 0.53, 480);
        const near = 1 + 0.22 * Math.sin(a);
        return { x: W / 2 + Math.cos(a) * rx * wide + px * -40, y: H * (small ? 0.47 : 0.45) + Math.sin(a) * ry * wide + py * -30, s: (inner ? (small ? 42 : 64) : small ? 30 : 46) * near, b: inner ? 0 : 3.5, o: inner ? 1 : 0.5 };
      };
      const build = (i: number): V => {
        if (i < 6) return { x: W / 2 + (i - 2.5) * (small ? 54 : 96), y: H * (small ? 0.84 : 0.8), s: small ? 46 : 78, b: 0, o: 1 };
        // The rest step back, wider and out of focus, so nothing crosses the build.
        const v = orbit(i, 1.22); v.o *= 0.45; v.b += 3; return v;
      };
      orbs.forEach((o, i) => {
        const st = state[i], to = form === 1 ? orbit(i) : form === 2 ? build(i) : adrift(i);
        // A glide of fixed length, one sphere after the other, that lands exactly on its seat.
        const delay = form === 2 ? (i < 6 ? i * 0.07 : 0) : ((i * 0.618) % 1) * 0.55, dur = form === 2 ? 0.9 : 1.4;
        const e = still ? 1 : ease(Math.max(0, Math.min(1, (t - at - delay) / dur))), f = st.from;
        const v: V = { x: f.x + (to.x - f.x) * e, y: f.y + (to.y - f.y) * e, s: f.s + (to.s - f.s) * e, b: f.b + (to.b - f.b) * e, o: f.o + (to.o - f.o) * e };
        st.now = v;
        o.style.transform = `translate3d(${(v.x - v.s / 2).toFixed(1)}px, ${(v.y - v.s / 2).toFixed(1)}px, 0)`;
        o.style.width = o.style.height = `${v.s.toFixed(1)}px`;
        o.style.filter = v.b > 0.3 ? `blur(${v.b.toFixed(1)}px)` : "";
        o.style.opacity = v.o.toFixed(2);
        o.style.zIndex = String(Math.round(v.s));
      });
      el.classList.add("on");
      if (seen && !still) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(frame); }); io.observe(el);
    const ro = new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(frame); }); ro.observe(el);
    window.addEventListener("pointermove", move);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener("pointermove", move); };
  }, []);
  return (
    <div ref={ref} className="p-field" aria-hidden>
      {items.map((id) => (
        // eslint-disable-next-line @next/next/no-img-element
        <span key={id} className="p-orb orb"><img src={`/items-hd/${id}.webp`} alt="" width={256} height={256} /></span>
      ))}
      <span className="p-line" />
    </div>
  );
}
