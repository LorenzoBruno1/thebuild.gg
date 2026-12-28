"use client";
import { useEffect, useRef, useState } from "react";

/** Everything the card prints, already worded and formatted by the server in the reader's language. */
export type RecapData = {
  year: number;
  name: string;
  tag: string;
  /** Where the card points, printed small at its foot (thebuild.gg/player/…). */
  url: string;
  rank: { label: string; color: string } | null;
  stats: { value: string; label: string }[];
  /** "Lux · 482 games · 50 %" */
  main: string | null;
  /** "Seraphine · 2/1/30" */
  best: string | null;
  badges: { title: string; proof: string }[];
  /** The main champion's splash, served by us (a canvas can only export images from its own origin). */
  splash: string | null;
};
type Labels = { recap: string; main: string; best: string; download: string; share: string; shareText: string; ready: string; file: string };

const W = 1080, H = 1350;
const C = { deep: "#0e1210", ink: "#f2f5f1", mute: "#98a39b", label: "#b5d6a7", accent: "#7cbf6e", hi: "#9dd18c" };

/** Writes `text` at (x, y), shrinking the size until it fits `max` px wide. Returns the size used. */
function fit(x: CanvasRenderingContext2D, text: string, px: number, max: number, font: (px: number) => string) {
  let size = px;
  x.font = font(size);
  while (size > 20 && x.measureText(text).width > max) { size -= 2; x.font = font(size); }
  return size;
}

/** Draws the whole card. One drawing serves both the page (scaled down by CSS) and the image people download. */
function draw(c: HTMLCanvasElement, d: RecapData, l: Labels, img: HTMLImageElement | null, fam: string) {
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  if (!x) return;
  const f = (w: number) => (px: number) => `${w} ${px}px ${fam}`;
  x.fillStyle = C.deep;
  x.fillRect(0, 0, W, H);
  // The main champion's splash over the top two thirds, cropped like a cover, then fading into the page colour.
  if (img) {
    const box = { w: W, h: 930 }, s = Math.max(box.w / img.width, box.h / img.height);
    const w = img.width * s, h = img.height * s;
    x.globalAlpha = 0.85;
    x.drawImage(img, (box.w - w) / 2, (box.h - h) * 0.22, w, h);
    x.globalAlpha = 1;
  }
  const fade = x.createLinearGradient(0, 0, 0, H);
  fade.addColorStop(0, "rgba(14,18,16,0.25)");
  fade.addColorStop(0.3, "rgba(14,18,16,0.15)");
  fade.addColorStop(0.55, "rgba(14,18,16,0.9)");
  fade.addColorStop(0.7, C.deep);
  x.fillStyle = fade;
  x.fillRect(0, 0, W, H);
  // A green halo low on the left: the brand's light.
  const glow = x.createRadialGradient(140, 1180, 0, 140, 1180, 620);
  glow.addColorStop(0, "rgba(124,191,110,0.22)");
  glow.addColorStop(1, "rgba(124,191,110,0)");
  x.fillStyle = glow;
  x.fillRect(0, 0, W, H);

  const left = 72;
  x.textBaseline = "alphabetic";
  // Top: the brand on the left, "RECAP 2026" on the right.
  x.font = f(800)(40);
  x.fillStyle = C.ink; x.fillText("the", left, 104);
  let at = left + x.measureText("the").width;
  x.fillStyle = C.accent; x.fillText("build", at, 104);
  at += x.measureText("build").width;
  x.fillStyle = C.mute; x.font = f(700)(32); x.fillText(".gg", at, 104);
  const tagTxt = `${l.recap} ${d.year}`;
  x.font = f(800)(30);
  const tw = x.measureText(tagTxt).width + 48;
  x.fillStyle = "rgba(14,18,16,0.55)";
  x.beginPath(); x.roundRect(W - left - tw, 62, tw, 58, 29); x.fill();
  x.strokeStyle = "rgba(255,255,255,0.22)"; x.lineWidth = 2; x.stroke();
  x.fillStyle = C.ink; x.fillText(tagTxt, W - left - tw + 24, 102);

  // The name, as big as it fits, the tag after it; the rank under it in its colour.
  const nameSize = fit(x, d.name, 112, W - left * 2 - 140, f(800));
  x.fillStyle = C.ink; x.fillText(d.name, left, 640);
  const nw = x.measureText(d.name).width;
  x.font = f(600)(Math.round(nameSize * 0.42));
  x.fillStyle = C.mute; x.fillText(`#${d.tag}`, left + nw + 14, 640);
  if (d.rank) { x.font = f(800)(38); x.fillStyle = d.rank.color; x.fillText(d.rank.label, left, 700); }

  // Three big numbers in a row, a thin rule above them.
  x.fillStyle = "rgba(255,255,255,0.1)"; x.fillRect(left, 748, W - left * 2, 2);
  const col = (W - left * 2) / d.stats.length;
  d.stats.forEach((s, i) => {
    const cx = left + i * col;
    fit(x, s.value, 104, col - 24, f(800));
    x.fillStyle = C.ink; x.fillText(s.value, cx, 862);
    x.font = f(600)(30); x.fillStyle = C.mute; x.fillText(s.label, cx, 906);
  });

  // The main champion and the best game: a small caption, the line in white.
  let y = 978;
  const row = (cap: string, text: string) => {
    x.font = f(700)(24); x.fillStyle = C.label; x.fillText(cap.toUpperCase(), left, y);
    fit(x, text, 38, W - left * 2, f(700)); x.fillStyle = C.ink; x.fillText(text, left, y + 46);
    y += 104;
  };
  if (d.main) row(l.main, d.main);
  if (d.best) row(l.best, d.best);

  // The badges, each with its proof beside it: two at most, so the card stays calm.
  y += 18;
  for (const b of d.badges.slice(0, 2)) {
    x.fillStyle = C.accent; x.beginPath(); x.arc(left + 9, y - 12, 9, 0, Math.PI * 2); x.fill();
    x.font = f(800)(36); x.fillStyle = C.hi; x.fillText(b.title, left + 34, y);
    const bw = x.measureText(b.title).width;
    fit(x, b.proof, 30, W - left * 2 - bw - 60, f(600)); x.fillStyle = "rgba(242,245,241,0.82)"; x.fillText(b.proof, left + 34 + bw + 22, y);
    y += 58;
  }

  // Foot: where the card comes from.
  x.font = f(600)(24); x.fillStyle = C.mute; x.fillText(d.url, left, H - 40);
}

/**
 * The year recap as one picture: drawn on a canvas (shown scaled down on the page), downloaded as a PNG or sent
 * straight to an app with the phone's share sheet when it can take files.
 */
export function RecapCard({ data, labels }: { data: RecapData; labels: Labels }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    let gone = false;
    (async () => {
      await document.fonts.ready;
      const fam = getComputedStyle(document.body).fontFamily;
      let img: HTMLImageElement | null = null;
      if (data.splash) {
        img = new Image();
        img.src = data.splash;
        await img.decode().catch(() => { img = null; });
      }
      if (gone || !ref.current) return;
      draw(ref.current, data, labels, img, fam);
      setReady(true);
      const probe = new File([new Blob()], "x.png", { type: "image/png" });
      setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
    })();
    return () => { gone = true; };
  }, [data, labels]);

  const blob = () => new Promise<Blob | null>((r) => ref.current?.toBlob(r, "image/png") ?? r(null));
  const download = async () => {
    const b = await blob();
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = labels.file;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const share = async () => {
    const b = await blob();
    if (!b) return;
    await navigator.share({ files: [new File([b], labels.file, { type: "image/png" })], text: labels.shareText }).catch(() => {});
  };

  return (
    <div className="recap">
      <canvas ref={ref} width={W} height={H} className={`recap-card ${ready ? "is-ready" : ""}`} role="img" aria-label={labels.ready} />
      <div className="recap-actions">
        <button type="button" className="btn-grad recap-btn" onClick={download} disabled={!ready}>{labels.download}</button>
        {canShare && <button type="button" className="recap-btn is-ghost" onClick={share} disabled={!ready}>{labels.share}</button>}
      </div>
    </div>
  );
}
