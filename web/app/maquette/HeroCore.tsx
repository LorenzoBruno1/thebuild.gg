"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export type Marble = { id: number; name: string };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
const outBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/**
 * Mock-up D, "Noyau": a real 3D scene behind the search. A glass sphere holds the TB mark in front of the giant
 * wordmark, which it bends like a lens; the shop's items orbit it as glass marbles, passing behind the letters and
 * in front of the sphere. The scene leans with the pointer, the orbit can be grabbed and thrown, a marble under the
 * pointer comes forward with its name, and everything tightens and speeds up while the search has focus.
 * three.js is loaded only here, after the page is interactive. Without WebGL the plain wordmark shows instead.
 */
export function HeroCore({ items, fallback, children }: { items: Marble[]; fallback: React.ReactNode; children: React.ReactNode }) {
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const focus = useRef(false);
  const router = useRouter();

  useEffect(() => {
    const el0 = stage.current, cv0 = canvas.current, tag0 = label.current;
    if (!el0 || !cv0 || !tag0) return;
    const el: HTMLElement = el0, cv: HTMLCanvasElement = cv0, tag: HTMLDivElement = tag0;
    let dead = false, stop = () => {};
    (async () => {
      const THREE = await import("three");
      const family = getComputedStyle(el).fontFamily;
      await document.fonts.load(`700 200px ${family}`, "thebuild").catch(() => {});
      if (dead) return;

      let renderer: import("three").WebGLRenderer;
      try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); }
      catch { el.classList.add("h-nogl"); return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // The studio the glass reflects: a white softbox above, the brand's greens on the sides. Never seen directly.
      const studio = new THREE.Scene();
      studio.background = new THREE.Color("#040705");
      const panel = (color: string, power: number, x: number, y: number, z: number, w: number, h: number) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
      };
      panel("#ffffff", 7, 0, 7, 3, 9, 4);
      panel("#b6dc78", 5, -8, 1, 3, 4, 7);
      panel("#5db35f", 4, 8, -1, -2, 4, 7);
      panel("#ffffff", 1.2, 0, -2, 9, 8, 1);
      panel("#2f8a4f", 3, 0, -7, -3, 10, 4);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(studio, 0.03).texture;
      pmrem.dispose();
      const key = new THREE.DirectionalLight("#ffffff", 2.2); key.position.set(-3, 5, 6); scene.add(key);

      const world = new THREE.Group(); scene.add(world);

      // The wordmark, drawn once with the site's own font and gradient, on a plane the glass can bend.
      const WORD_W = 12, word = (() => {
        const c = document.createElement("canvas"); c.width = 4096; c.height = 1024;
        const g = c.getContext("2d")!;
        const font = (px: number) => { g.font = `700 ${px}px ${family}`; g.letterSpacing = `${-0.045 * px}px`; };
        font(400);
        const size = 400 * (3960 / g.measureText("thebuild").width);
        font(size); g.textBaseline = "alphabetic";
        const wThe = g.measureText("the").width, wAll = g.measureText("thebuild").width, x0 = (4096 - wAll) / 2, y = 512 + size * 0.27;
        g.fillStyle = "#f2f5f1"; g.fillText("the", x0, y);
        const grad = g.createLinearGradient(x0 + wThe, y, x0 + wAll, y - size * 0.6);
        grad.addColorStop(0, "#2f8a4f"); grad.addColorStop(0.55, "#5db35f"); grad.addColorStop(1, "#b6dc78");
        g.fillStyle = grad; g.fillText("build", x0 + wThe, y);
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, alphaToCoverage: true, toneMapped: false });
        return new THREE.Mesh(new THREE.PlaneGeometry(WORD_W, WORD_W / 4), mat);
      })();
      world.add(word);

      // Everything that orbits, and the sphere it orbits around, sits in front of the letters.
      const system = new THREE.Group(); system.position.z = 1.6; world.add(system);
      const glass = (thickness: number, dispersion: number) => new THREE.MeshPhysicalMaterial({
        transmission: 1, thickness, ior: 1.45, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04,
        envMapIntensity: 1.25, attenuationColor: new THREE.Color("#a9e39a"), attenuationDistance: 5, dispersion,
      });
      const core = new THREE.Group(); system.add(core);
      const coreGlass = glass(1.8, 5);
      core.add(new THREE.Mesh(new THREE.SphereGeometry(1.3, 96, 96), coreGlass));

      // The TB mark, extruded from the logo's own shapes (32-unit box, y flipped).
      const mark = new THREE.Group();
      {
        const rect = (x: number, y: number, w: number, h: number, r: number) => {
          const s = new THREE.Shape();
          s.moveTo(x + r, -y); s.lineTo(x + w - r, -y); s.quadraticCurveTo(x + w, -y, x + w, -y - r); s.lineTo(x + w, -y - h + r);
          s.quadraticCurveTo(x + w, -y - h, x + w - r, -y - h); s.lineTo(x + r, -y - h); s.quadraticCurveTo(x, -y - h, x, -y - h + r);
          s.lineTo(x, -y - r); s.quadraticCurveTo(x, -y, x + r, -y); return s;
        };
        const bowl = (x: number, y: number, w: number, r: number) => {
          const s = new THREE.Shape(); s.moveTo(x, -y); s.lineTo(x + w, -y); s.absarc(x + w, -y - r, r, Math.PI / 2, -Math.PI / 2, true); s.lineTo(x, -y - 2 * r); s.closePath(); return s;
        };
        const opts = { depth: 4.5, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.45, bevelSegments: 5, curveSegments: 28 };
        const green = new THREE.MeshStandardMaterial({ color: "#5db35f", metalness: 0.35, roughness: 0.28, emissive: "#2f8a4f", emissiveIntensity: 0.7 });
        const white = new THREE.MeshStandardMaterial({ color: "#f4f6f2", metalness: 0.1, roughness: 0.3, emissive: "#f4f6f2", emissiveIntensity: 0.22 });
        mark.add(new THREE.Mesh(new THREE.ExtrudeGeometry([rect(3, 3, 18, 5, 1.5), rect(8.5, 3, 5, 26, 1.5)], opts), green));
        mark.add(new THREE.Mesh(new THREE.ExtrudeGeometry([bowl(15, 10, 6, 4), bowl(15, 19.5, 8.25, 4.75)], opts), white));
        mark.children.forEach((m) => m.position.set(-15.5, 16, -2.25));
        mark.scale.setScalar(0.8 / 32);
      }
      core.add(mark);

      // Two tilted rings of marbles: a glass shell around the item's icon, which always faces the viewer.
      const outer = Math.ceil(items.length * 0.58);
      const rings = [{ r: 3.5, tx: 0.36, tz: -0.16, dir: 1 }, { r: 2.3, tx: 0.3, tz: 0.24, dir: -1.45 }].map((d) => {
        const g = new THREE.Group(); g.rotation.set(d.tx, 0, d.tz); system.add(g);
        const line = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.006, 6, 220), new THREE.MeshBasicMaterial({ color: "#dff5d6", transparent: true, opacity: 0.16, depthWrite: false }));
        line.rotation.x = Math.PI / 2; g.add(line);
        return { ...d, g, line };
      });
      const loader = new THREE.TextureLoader(), shellGeo = new THREE.SphereGeometry(0.36, 48, 48), discGeo = new THREE.CircleGeometry(0.215, 48), shellMat = glass(0.34, 2.5);
      const marbles = items.map((it, i) => {
        const ring = i < outer ? 0 : 1, n = ring ? items.length - outer : outer, k = ring ? i - outer : i;
        const tex = loader.load(`/items-hd/${it.id}.webp`); tex.colorSpace = THREE.SRGBColorSpace;
        const node = new THREE.Group(), shell = new THREE.Mesh(shellGeo, shellMat), disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        shell.userData.i = i; node.add(disc, shell); rings[ring].g.add(node);
        return { it, ring, a0: (k / n) * Math.PI * 2 + ring * 0.5, node, shell, disc, grow: 1, seed: i * 1.7 };
      });
      const shells = marbles.map((m) => m.shell);

      // Fit: the word spans most of the width, the scene sits in the upper part so the search has the lower one.
      let W = 1, H = 1, lift = 0;
      const fit = () => {
        W = el.clientWidth; H = el.clientHeight;
        renderer.setSize(W, H, false);
        const aspect = W / H, tan = Math.tan((camera.fov * Math.PI) / 360);
        const d = Math.max(WORD_W / 0.86 / (2 * tan * aspect), 12.4);
        camera.aspect = aspect; camera.position.set(0, 0, d); camera.updateProjectionMatrix();
        lift = 2 * d * tan * (aspect < 0.8 ? 0.17 : 0.105);
        world.position.y = lift;
        system.scale.setScalar(clamp(1.15 / aspect, 1, 2.3));
      };
      fit();
      const ro = new ResizeObserver(fit); ro.observe(el);

      // Pointer: lean, hover, grab and throw.
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), v = new THREE.Vector3();
      let tx = 0, ty = 0, px = 0, py = 0, hover = -1, inside = false;
      let drag: { x: number; x0: number; t: number } | null = null, vel = 0, turn = 0, rate = 1, pull = 1, glow = 0;
      const ui = (t: EventTarget | null) => t instanceof Element && !!t.closest(".mq-search, a, button, input, .mq-top");
      const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; ndc.set(tx * 2, -ty * 2); inside = !ui(e.target); };
      const move = (e: PointerEvent) => {
        at(e);
        if (drag) { const now = performance.now(), dx = e.clientX - drag.x; turn += dx * 0.0011; vel = (dx / Math.max(1, now - drag.t)) * 1.1; drag.x = e.clientX; drag.t = now; }
      };
      const down = (e: PointerEvent) => { if (ui(e.target) || e.button !== 0) return; at(e); drag = { x: e.clientX, x0: e.clientX, t: performance.now() }; el.classList.add("h-grab"); };
      const up = (e: PointerEvent) => {
        if (!drag) return;
        const tap = Math.abs(e.clientX - drag.x0) < 5; drag = null; el.classList.remove("h-grab");
        if (tap && hover >= 0) router.push(`/item/${marbles[hover].it.id}`);
      };
      const leave = () => { ndc.set(9, 9); inside = false; tx = 0; ty = 0; };
      el.addEventListener("pointermove", move); el.addEventListener("pointerdown", down); window.addEventListener("pointerup", up); el.addEventListener("pointerleave", leave);

      let raf = 0, last = performance.now(), seen = true;
      const t0 = last;
      const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } });
      io.observe(el);

      function frame(now: number) {
        raf = 0;
        if (dead || !seen) return;
        const dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
        const intro = still ? 9 : t;
        px += (tx - px) * 0.07; py += (ty - py) * 0.07;
        world.rotation.set(py * 0.16, px * 0.3, 0);
        world.position.x = px * -0.25;

        // Hover: the marble under the pointer, unless the pointer is on the interface or dragging.
        if (inside && !drag) { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(shells, false)[0]; hover = hit ? (hit.object.userData.i as number) : -1; }
        else if (!drag) hover = -1;
        el.classList.toggle("h-point", hover >= 0);

        const busy = focus.current;
        rate += ((hover >= 0 ? 0.12 : busy ? 3.4 : 1) - rate) * 0.06;
        pull += ((busy ? 0.84 : 1) - pull) * 0.06;
        glow += ((busy ? 1 : 0) - glow) * 0.06;
        if (!drag) { turn += vel * dt * 16; vel *= Math.exp(-dt * 2.2); }
        if (!still) turn += dt * 0.085 * rate;

        const coreIn = outBack(clamp((intro - 0.15) / 0.9));
        core.scale.setScalar(Math.max(0.001, coreIn) * (1 + glow * 0.05));
        mark.rotation.set(py * 0.35 + Math.sin(t * 0.6) * 0.06, px * 0.9 + Math.sin(t * 0.45) * 0.38 + (1 - clamp(intro / 1.4)) * 3, 0);
        (mark.children[0] as import("three").Mesh<import("three").BufferGeometry, import("three").MeshStandardMaterial>).material.emissiveIntensity = 0.7 + glow * 1.1;
        const wordIn = outExpo(clamp(intro / 1.1));
        word.position.y = (wordIn - 1) * 0.7; word.scale.setScalar(1.08 - 0.08 * wordIn);
        (word.material as import("three").MeshBasicMaterial).color.setScalar(0.06 + 0.94 * wordIn);

        marbles.forEach((m, i) => {
          const d = rings[m.ring], a = m.a0 + turn * d.dir * Math.PI * 2;
          const p = outExpo(clamp((intro - 0.45 - i * 0.07) / 1.2)), r = d.r * pull * (1 + (1 - p) * 2.6);
          m.node.position.set(Math.cos(a + (1 - p) * 2.2) * r, Math.sin(t * 0.9 + m.seed) * 0.07 + (1 - p) * (i % 2 ? 3 : -3), Math.sin(a + (1 - p) * 2.2) * r);
          m.grow += ((hover === i ? 1.42 : 1) - m.grow) * 0.16;
          m.node.scale.setScalar(Math.max(0.001, p) * m.grow);
          // Face the viewer whatever the ring's tilt.
          m.disc.quaternion.copy(camera.quaternion); d.g.getWorldQuaternion(q).invert(); m.disc.quaternion.premultiply(q);
        });
        rings.forEach((d, i) => { d.line.scale.setScalar(pull); (d.line.material as import("three").MeshBasicMaterial).opacity = 0.16 * outExpo(clamp((intro - 0.6 - i * 0.2) / 1.2)) + glow * 0.1; });

        // The hovered marble's name follows it.
        if (hover >= 0) {
          marbles[hover].node.getWorldPosition(v).project(camera);
          tag.textContent = marbles[hover].it.name;
          tag.style.transform = `translate3d(${((v.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v.y) / 2 * H).toFixed(1)}px, 0) translate(-50%, -84px)`;
        }
        tag.classList.toggle("on", hover >= 0);

        renderer.render(scene, camera);
        cv.classList.add("on");
        raf = requestAnimationFrame(frame);
      }
      const q = new THREE.Quaternion();
      raf = requestAnimationFrame(frame);

      stop = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        el.removeEventListener("pointermove", move); el.removeEventListener("pointerdown", down); window.removeEventListener("pointerup", up); el.removeEventListener("pointerleave", leave);
        scene.traverse((o) => { const m = o as import("three").Mesh; m.geometry?.dispose(); const mat = m.material as import("three").Material & { map?: import("three").Texture } | undefined; mat?.map?.dispose(); mat?.dispose?.(); });
        scene.environment?.dispose(); renderer.dispose();
      };
    })();
    return () => { dead = true; stop(); };
  }, [items, router]);

  return (
    <section ref={stage} className="h-stage">
      <div className="h-glow" aria-hidden />
      <canvas ref={canvas} className="h-canvas" aria-hidden />
      <div ref={label} className="h-label" aria-hidden />
      <div className="h-fallback">{fallback}</div>
      <div className="h-ui" onFocus={() => { focus.current = true; }} onBlur={() => { focus.current = false; }}>{children}</div>
    </section>
  );
}
