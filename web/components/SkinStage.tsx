"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { splashSrc } from "@/lib/skins";

export type Skin = { num: number; name: string };
const CDN = "https://ddragon.leagueoflegends.com/cdn/img/champion";
const Ctx = createContext<{ id: string; num: number; pick: (n: number) => void; all: Skin[] } | null>(null);

/**
 * Champion banner skins. The provider wraps the banner and holds the chosen skin (remembered per champion);
 * <SkinArt> is the art side, <SkinPicker> the strip of thumbnails a vertical rail on the left edge of the banner on wide screens, never over or under the art; <SkinName> names the one on show.
 * Skin art comes straight from Riot's Data Dragon; the base splash is our local copy.
 */
export function SkinProvider({ id, skins, base, children, value, onPick }: {
  id: string; skins: Skin[]; base: string; children: React.ReactNode;
  /** Controlled mode (the /account banner form): the parent holds the skin, nothing is remembered in the browser. */
  value?: number; onPick?: (n: number) => void;
}) {
  const [own, setNum] = useState(0);
  const key = `tb-skin-${id}`;
  useEffect(() => {
    if (onPick) return;
    // A link can ask for a skin (?skin=50, from the patch page): it wins over the remembered one, and is remembered in turn.
    const asked = Number(new URLSearchParams(location.search).get("skin") ?? 0);
    if (asked && skins.some((s) => s.num === asked)) {
      setNum(asked);
      try { localStorage.setItem(key, String(asked)); } catch { /* private mode */ }
      return;
    }
    const saved = Number(localStorage.getItem(key) ?? 0);
    if (saved && skins.some((s) => s.num === saved)) setNum(saved);
  }, [key, skins, onPick]);
  const num = onPick ? value ?? 0 : own;
  const pick = onPick ?? ((n: number) => { setNum(n); try { localStorage.setItem(key, String(n)); } catch { /* private mode */ } });
  return <Ctx.Provider value={{ id, num, pick, all: [{ num: 0, name: base }, ...skins] }}>{children}</Ctx.Provider>;
}


/**
 * The whole splash, feathered over two blurred copies of itself laid exactly under it (a light blur, then a strong one,
 * so the blur grows smoothly), sinking into the card's dark background: only a faint blurred glow of the skin's colours
 * stays behind, so every skin looks set into the card, dark or light (see .splash-* in globals.css).
 */
export function SkinArt({ name }: { name: string }) {
  const c = useContext(Ctx)!;
  const src = splashSrc(c.id, c.num);
  // A skin whose art is dark on its fading (left) side sinks straight into black: no blurred glow of its colours
  // behind or beside it. Measured on the image once loaded; other skins keep the glow.
  const [dark, setDark] = useState(false);
  const measure = (img: HTMLImageElement) => {
    try {
      const w = 48, h = 28, cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const g = cv.getContext("2d", { willReadFrequently: true });
      if (!g) return;
      g.drawImage(img, 0, 0, w, h);
      const px = g.getImageData(0, 0, Math.round(w * 0.3), h).data;
      let lum = 0;
      for (let i = 0; i < px.length; i += 4) lum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
      setDark(lum / (px.length / 4) / 255 < 0.16);
    } catch { setDark(false); }
  };
  return (
    <>
      <div aria-hidden className={`splash-back-wrap${dark ? " is-dark" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={src} src={src} alt="" className="splash-back" />
        <div className="splash-shade" />
      </div>
      {/* The same art, blurred and laid exactly under the sharp one: the sharp art melts into it, and it melts into the
          blurred backdrop, so there is no edge whatever the skin's colours. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={`${src}-far`} src={src} alt="" aria-hidden className={`splash-mid is-far splash-in${dark ? " is-dark" : ""}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={`${src}-mid`} src={src} alt="" aria-hidden className="splash-mid splash-in" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={src} src={src} crossOrigin="anonymous" onLoad={(e) => measure(e.currentTarget)} alt={c.num === 0 ? name : c.all.find((s) => s.num === c.num)?.name ?? name} width={1215} height={717} className="splash-full splash-in" />
    </>
  );
}

/** Thumbnails of every skin, with the name of the one on show. Renders nothing for a champion without skins. */
export function SkinPicker({ label }: { label: string }) {
  const c = useContext(Ctx)!;
  const strip = useRef<HTMLDivElement>(null);
  // Keep the chosen thumbnail in view inside the strip (without moving the page).
  useEffect(() => {
    const el = strip.current, on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && on) el.scrollTo({ left: on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2, top: on.offsetTop - el.clientHeight / 2 + on.offsetHeight / 2, behavior: "smooth" });
  }, [c.num]);
  if (c.all.length < 2) return <div aria-hidden className="hidden lg:block" style={{ order: -1, width: 0 }} />;
  return (
    <div className="skin-row">
      <div ref={strip} className="skin-strip" role="group" aria-label={label}>
        {c.all.map((s) => (
          <button key={s.num} type="button" title={s.name} aria-label={s.name} aria-pressed={s.num === c.num} onClick={() => c.pick(s.num)}
            className={`skin-thumb ${s.num === c.num ? "is-on" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.num === 0 ? `/dd/champion/${c.id}.webp` : `${CDN}/tiles/${c.id}_${s.num}.jpg`} alt="" width={44} height={44} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
    </div>
  );
}

/** The name of the skin on show, as a small line (sits under the champion's name). */
export function SkinName({ label }: { label: string }) {
  const c = useContext(Ctx)!;
  if (c.all.length < 2) return null;
  const i = Math.max(0, c.all.findIndex((s) => s.num === c.num));
  return (
    <p className="mt-2 flex items-baseline gap-2 text-xs">
      <span className="cap text-[10px] font-bold text-label">{label}</span>
      <span className="truncate font-semibold text-ink">{c.all[i].name}</span>
      <span className="shrink-0 text-mute">{i + 1}/{c.all.length}</span>
    </p>
  );
}
