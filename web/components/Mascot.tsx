/**
 * The site's mascot: the hot-springs chick. Pictures live in public/mascot, prepared by
 * scripts/mascot-clean.mjs (square, transparent, with a 256 px copy for small sizes).
 * Motion is CSS only (see `.mascot` in globals.css) and stops under prefers-reduced-motion.
 */
export const MASCOT_POSES = {
  base: { file: "poussin", alt: "Le poussin, yeux fermés, un pétale rose sur la tête", motion: "breathe" },
  troisQuarts: { file: "poussin-trois-quarts", alt: "Le poussin de trois quarts, un pétale rose sur la tête", motion: "breathe" },
  serviette: { file: "poussin-serviette", alt: "Le poussin, yeux fermés, une serviette sur la tête", motion: "breathe" },
  saute: { file: "poussin-saute", alt: "Le poussin qui saute de joie, une serviette sur la tête", motion: "hop" },
  brosse: { file: "poussin-brosse", alt: "Le poussin, yeux grands ouverts, qui frotte avec sa brosse", motion: "sway" },
  rire: { file: "poussin-rire", alt: "Le poussin qui rit, une serviette sur la tête", motion: "sway" },
  bulle: { file: "poussin-bulle", alt: "Le poussin qui flotte dans une bulle de savon", motion: "float" },
  bulleRire: { file: "poussin-bulle-rire", alt: "Le poussin qui rit dans sa bulle de savon", motion: "float" },
  mousse: { file: "poussin-bulle-mousse", alt: "Le poussin hilare dans sa bulle, de la mousse sur la tête", motion: "float" },
} as const;
export type MascotPose = keyof typeof MASCOT_POSES;
export type MascotMotion = "breathe" | "float" | "hop" | "sway" | "none";

export function Mascot({ pose = "base", size = 96, motion, decorative = false, className = "" }: { pose?: MascotPose; size?: number; motion?: MascotMotion; decorative?: boolean; className?: string }) {
  const p = MASCOT_POSES[pose];
  const m = motion ?? p.motion;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`mascot mascot--${m} ${className}`}
      src={`/mascot/${p.file}${size <= 128 ? "-256" : ""}.webp`}
      srcSet={`/mascot/${p.file}-256.webp 256w, /mascot/${p.file}.webp 900w`}
      sizes={`${size}px`}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      alt={decorative ? "" : p.alt}
      aria-hidden={decorative || undefined}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
