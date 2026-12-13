"use client";
import { useEffect, useRef } from "react";

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uPtr;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*noise(p); p = p*2.02 + vec2(17.3, 9.1); a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec2 p = (gl_FragCoord.xy - 0.5*uRes) / uRes.y;
  float t = uTime * 0.05;
  vec2 m = (uPtr - 0.5) * vec2(uRes.x/uRes.y, 1.0);
  float push = exp(-dot(p-m, p-m) * 2.5);
  // The sheet rises from the lower left to the right.
  float ca = cos(-0.2), sa = sin(-0.2); vec2 r = vec2(ca*p.x - sa*p.y, sa*p.x + ca*p.y);
  vec3 night = vec3(0.055, 0.071, 0.063), deep = vec3(0.05, 0.22, 0.13), green = vec3(0.365, 0.70, 0.373), lime = vec3(0.714, 0.863, 0.47), teal = vec3(0.13, 0.52, 0.47);
  vec3 col = night;
  // Six ribbons of light, each a bright edge with a veil hanging under it, like the folds of a curtain.
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float w = fbm(vec2(r.x*0.9 + fi*3.1, t*1.6 + fi*0.7));
    float y = -0.2 + (fi - 2.5)*0.085 + 0.17*sin(r.x*(0.9 + fi*0.32) + t*(1.6 + fi*0.35) + fi*1.9) + (w - 0.5)*0.3 + push*0.07;
    float d = r.y - y;
    float edge = 0.00028 / (d*d + 0.00028);
    float veil = exp(-max(-d, 0.0) * (7.0 + fi)) * step(d, 0.0) + exp(-d*d*260.0) * step(0.0, d);
    vec3 c = mix(mix(teal, green, fi/5.0), lime, pow(w, 2.0));
    float life = 0.55 + 0.45*sin(t*3.0 + fi*2.1 + r.x*0.8);
    col += c * (edge*0.62 + veil*0.11) * life;
    col += deep * veil * 0.1;
  }
  // The light lives across the lower two thirds; the top and the far corners stay night.
  float band = smoothstep(1.0, 0.25, uv.y) * smoothstep(-0.1, 0.2, uv.y);
  col = mix(night, col, band);
  // A pool of night behind the name and the search, so they stay easy to read.
  col = mix(col, night, 0.5 * exp(-(p.x*p.x*1.3 + (p.y-0.03)*(p.y-0.03)*5.0) * 2.4));
  col = 1.0 - exp(-col * 1.35);
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.022;
  gl_FragColor = vec4(col, 1.0);
}`;
const VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }";

/**
 * Mock-up Q: a sheet of green light folding slowly behind the page, drawn by a small shader (no library). It leans
 * towards the pointer. Half resolution, paused off-screen; with reduced motion it draws one still frame. Without
 * WebGL the canvas stays empty and the page's own background shows.
 */
export function Silk() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }); if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes"), uTime = gl.getUniformLocation(prog, "uTime"), uPtr = gl.getUniformLocation(prog, "uPtr");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, seen = true, px = 0.5, py = 0.4, tx = 0.5, ty = 0.4;
    const size = () => { const k = Math.min(devicePixelRatio, 2) * 0.5; cv.width = Math.max(2, Math.round(cv.clientWidth * k)); cv.height = Math.max(2, Math.round(cv.clientHeight * k)); gl.viewport(0, 0, cv.width, cv.height); };
    const draw = (now: number) => {
      raf = 0;
      px += (tx - px) * 0.04; py += (ty - py) * 0.04;
      gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uTime, still ? 40 : 40 + now / 1000); gl.uniform2f(uPtr, px, py);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      cv.classList.add("on");
      if (!still && seen) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height; };
    const ro = new ResizeObserver(() => { size(); if (!raf) raf = requestAnimationFrame(draw); }); ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(draw); }); io.observe(cv);
    window.addEventListener("pointermove", move);
    size(); raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", move); };
  }, []);
  return <canvas ref={ref} className="q-silk" aria-hidden />;
}
