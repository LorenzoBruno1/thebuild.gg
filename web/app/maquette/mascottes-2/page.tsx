import type { Metadata } from "next";
import { Header } from "@/components/Header";

export const metadata: Metadata = { title: "Mascottes, deuxième série", robots: { index: false } };

/**
 * Second round of mascot ideas, drawn in SVG so the chosen one can move on the site.
 * Each differs from the others in silhouette, colour, eyes, material and the one thing it carries.
 */
const SIZE = 240;
const Stage = ({ children, glow }: { children: React.ReactNode; glow: string }) => (
  <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m2-svg" role="img">
    <defs>
      <radialGradient id={`bg-${glow.slice(1)}`} cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor={glow} stopOpacity="0.28" /><stop offset="1" stopColor={glow} stopOpacity="0" /></radialGradient>
    </defs>
    <rect width={SIZE} height={SIZE} fill={`url(#bg-${glow.slice(1)})`} />
    <ellipse cx="120" cy="212" rx="58" ry="7" fill="#000" opacity="0.38" />
    <g className="m2-bob">{children}</g>
  </svg>
);
/** A round shiny eye: dark ball, one big highlight, one small. */
const Eye = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#17130f" />
    <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.36} fill="#fff" />
    <circle cx={x + r * 0.35} cy={y + r * 0.3} r={r * 0.16} fill="#fff" opacity="0.8" />
  </g>
);

/**
 * A pair of glasses over two eyes: `round`, `square` (thick frames) or `half` (reading glasses, flat on top).
 * Lenses are barely tinted so the eyes stay readable; one streak of shine on each.
 */
function Glasses({ x1, x2, y, r, kind = "round", color, w = 3.5, tilt = 0 }: { x1: number; x2: number; y: number; r: number; kind?: "round" | "square" | "half"; color: string; w?: number; tilt?: number }) {
  const lens = (x: number) => kind === "round" ? <circle cx={x} cy={y} r={r} />
    : kind === "square" ? <rect x={x - r} y={y - r * 0.82} width={r * 2} height={r * 1.64} rx={r * 0.42} />
    : <path d={`M${x - r} ${y - r * 0.3} H${x + r} V${y} A${r} ${r * 0.9} 0 0 1 ${x - r} ${y}Z`} />;
  return (
    <g transform={`rotate(${tilt} ${(x1 + x2) / 2} ${y})`}>
      <g fill="#fff" fillOpacity="0.14" stroke={color} strokeWidth={w} strokeLinejoin="round">{lens(x1)}{lens(x2)}</g>
      <path d={`M${x1 + r} ${y - r * 0.15} Q${(x1 + x2) / 2} ${y - r * 0.55} ${x2 - r} ${y - r * 0.15}`} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />
      <path d={`M${x1 - r} ${y - r * 0.2} l${-r * 0.5} ${-r * 0.25} M${x2 + r} ${y - r * 0.2} l${r * 0.5} ${-r * 0.25}`} stroke={color} strokeWidth={w} strokeLinecap="round" />
      {[x1, x2].map((x) => <path key={x} d={`M${x - r * 0.55} ${y - r * 0.1} l${r * 0.35} ${-r * 0.4}`} stroke="#fff" strokeWidth={w * 0.6} strokeLinecap="round" opacity="0.75" />)}
    </g>
  );
}

/** 1. Pompon: a ball of cream wool hugging a mallet as tall as itself. */
function Pompon() {
  const tufts = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; return [120 + Math.cos(a) * 68, 132 + Math.sin(a) * 64, 13 + (i % 3) * 2.5] as const; });
  return (
    <Stage glow="#f3e7c4">
      <defs>
        <radialGradient id="po-b" cx="0.4" cy="0.32" r="0.8"><stop offset="0" stopColor="#fffdf4" /><stop offset="0.6" stopColor="#f4ecd6" /><stop offset="1" stopColor="#d9cba8" /></radialGradient>
        <linearGradient id="po-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d9a468" /><stop offset="1" stopColor="#a8703a" /></linearGradient>
      </defs>
      {/* sprout */}
      <path d="M120 70 Q118 52 121 40" stroke="#5c9a4c" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M121 44 Q102 26 88 40 Q102 54 121 44Z" fill="#86c96f" /><path d="M121 42 Q138 20 156 32 Q146 52 121 42Z" fill="#6fb85a" />
      {/* feet */}
      <ellipse cx="96" cy="200" rx="17" ry="10" fill="#d9cba8" /><ellipse cx="144" cy="200" rx="17" ry="10" fill="#d9cba8" />
      {/* wool */}
      {tufts.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="url(#po-b)" />)}
      <ellipse cx="120" cy="132" rx="70" ry="66" fill="url(#po-b)" />
      {/* face */}
      <Eye x={84} y={126} r={8.5} /><Eye x={136} y={126} r={8.5} />
      <Glasses x1={84} x2={136} y={126} r={18} color="#d9a23c" w={4} />
      <ellipse cx="68" cy="142" rx="10" ry="6" fill="#f5a9a0" opacity="0.6" /><ellipse cx="152" cy="142" rx="10" ry="6" fill="#f5a9a0" opacity="0.6" />
      <path d="M102 138 Q106 143 110 138 Q114 143 118 138" stroke="#5a4636" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M106 142 Q110 152 114 142Z" fill="#f08f8f" />
      {/* mallet, hugged */}
      <g transform="rotate(14 184 140)">
        <rect x="180" y="98" width="9" height="96" rx="4.500" fill="url(#po-w)" />
        <rect x="157" y="70" width="56" height="36" rx="11" fill="url(#po-w)" />
        <rect x="164" y="70" width="6" height="36" fill="#8a5a2c" opacity="0.5" /><rect x="200" y="70" width="6" height="36" fill="#8a5a2c" opacity="0.5" />
        <rect x="161" y="74" width="48" height="6" rx="3" fill="#fff" opacity="0.25" />
      </g>
      <circle cx="170" cy="152" r="11" fill="#fffaf0" /><circle cx="166" cy="176" r="11" fill="#fffaf0" />
    </Stage>
  );
}

/** 2. Casque: a tiny thing under a knight's helmet three sizes too big; all you see is two eyes. */
function Casque() {
  return (
    <Stage glow="#a9c4e8">
      <defs>
        <linearGradient id="ca-h" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#e6eef8" /><stop offset="0.45" stopColor="#a9b9cc" /><stop offset="1" stopColor="#5d6c82" /></linearGradient>
        <linearGradient id="ca-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6dc8a" /><stop offset="1" stopColor="#c59a3c" /></linearGradient>
        <radialGradient id="ca-b" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff6e2" /><stop offset="1" stopColor="#e2cfa6" /></radialGradient>
      </defs>
      {/* little body and feet under the helmet */}
      <ellipse cx="101" cy="204" rx="15" ry="9" fill="#d8c296" /><ellipse cx="139" cy="204" rx="15" ry="9" fill="#d8c296" />
      <ellipse cx="120" cy="184" rx="40" ry="26" fill="url(#ca-b)" />
      <g transform="rotate(-6 120 120)">
        {/* plume */}
        <path d="M120 50 Q96 18 72 34 Q92 40 104 58Z" fill="#6fb85a" /><path d="M120 50 Q118 10 148 12 Q134 30 132 54Z" fill="#86c96f" /><path d="M124 52 Q150 24 172 42 Q150 46 140 60Z" fill="#5aa348" />
        {/* helmet */}
        <path d="M46 156 Q40 50 120 46 Q200 50 194 156 Q194 172 120 178 Q46 172 46 156Z" fill="url(#ca-h)" />
        <path d="M64 70 Q90 52 122 52" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.55" />
        {/* visor: dark slot, eyes inside */}
        <rect x="66" y="104" width="108" height="46" rx="23" fill="#151a26" />
        <circle cx="96" cy="127" r="13" fill="#f4ffe6" /><circle cx="144" cy="127" r="13" fill="#f4ffe6" />
        <circle cx="98" cy="129" r="8" fill="#17130f" /><circle cx="146" cy="129" r="8" fill="#17130f" />
        <circle cx="95" cy="125" r="3.2" fill="#fff" /><circle cx="143" cy="125" r="3.2" fill="#fff" />
        <Glasses x1={96} x2={144} y={127} r={18} kind="square" color="#f0705c" w={4.5} />
        {/* gold trim and nose guard */}
        <path d="M46 156 Q46 172 120 178 Q194 172 194 156 L194 146 Q120 166 46 146Z" fill="url(#ca-g)" />
        <rect x="114" y="46" width="12" height="60" rx="6" fill="url(#ca-g)" />
        <circle cx="66" cy="160" r="3.5" fill="#8a6a20" /><circle cx="174" cy="160" r="3.5" fill="#8a6a20" /><circle cx="120" cy="169" r="3.5" fill="#8a6a20" />
      </g>
      {/* paws holding the rim up */}
      <circle cx="58" cy="168" r="12" fill="url(#ca-b)" /><circle cx="184" cy="158" r="12" fill="url(#ca-b)" />
    </Stage>
  );
}

/** 3. Goutte: a drop of mint jelly living in one of the site's glass bubbles, holding a star. */
function Goutte() {
  return (
    <Stage glow="#7fe6c0">
      <defs>
        <radialGradient id="go-b" cx="0.38" cy="0.3" r="0.85"><stop offset="0" stopColor="#eafff6" /><stop offset="0.5" stopColor="#8fe9c6" /><stop offset="1" stopColor="#2fae84" /></radialGradient>
        <radialGradient id="go-g" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.2" /><stop offset="0.75" stopColor="#fff" stopOpacity="0.03" /><stop offset="1" stopColor="#fff" stopOpacity="0.16" /></radialGradient>
        <radialGradient id="go-s" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b0" stopOpacity="0.9" /><stop offset="1" stopColor="#ffd75e" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="120" cy="120" r="92" fill="url(#go-g)" stroke="#fff" strokeOpacity="0.45" strokeWidth="2" />
      {/* drop with its curl */}
      <path d="M118 46 C104 30 132 22 136 38 C139 50 126 52 124 46" stroke="#55cfa3" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M120 44 C150 78 172 108 172 140 A52 52 0 0 1 68 140 C68 108 92 78 120 44Z" fill="url(#go-b)" />
      <ellipse cx="98" cy="108" rx="12" ry="22" fill="#fff" opacity="0.45" transform="rotate(22 98 108)" />
      {/* face */}
      <ellipse cx="102" cy="134" rx="6" ry="8.5" fill="#12382c" /><ellipse cx="138" cy="134" rx="6" ry="8.5" fill="#12382c" />
      <circle cx="100" cy="130.500" r="2.4" fill="#fff" /><circle cx="136" cy="130.500" r="2.4" fill="#fff" />
      <Glasses x1={102} x2={138} y={134} r={14} color="#fff6d8" w={2.6} />
      <path d="M114 144 Q120 150 126 144" stroke="#12382c" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <ellipse cx="88" cy="146" rx="9" ry="5" fill="#ff9fb0" opacity="0.55" /><ellipse cx="152" cy="146" rx="9" ry="5" fill="#ff9fb0" opacity="0.55" />
      {/* star */}
      <circle cx="120" cy="174" r="30" fill="url(#go-s)" />
      <path d="M120 156 L125.300 167.700 L138 169.200 L128.600 177.900 L131.200 190.500 L120 184.200 L108.800 190.500 L111.400 177.900 L102 169.200 L114.700 167.700Z" fill="#ffd75e" stroke="#fff3b0" strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx="98" cy="176" rx="9" ry="7" fill="#8fe9c6" /><ellipse cx="142" cy="176" rx="9" ry="7" fill="#8fe9c6" />
      {/* glass highlights */}
      <path d="M48 96 Q58 56 96 40" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.5" />
      <circle cx="42" cy="118" r="4" fill="#fff" opacity="0.5" />
    </Stage>
  );
}

/** 4. Mousse: the chartreuse soft toy, grown up a little: mismatched button eyes, one ear down, a sewn label, a tool belt. */
function Mousse() {
  return (
    <Stage glow="#d4ec5a">
      <defs>
        <radialGradient id="mo2-b" cx="0.4" cy="0.3" r="0.85"><stop offset="0" stopColor="#eef986" /><stop offset="0.6" stopColor="#bcdc3e" /><stop offset="1" stopColor="#7fa41f" /></radialGradient>
        <filter id="mo2-f" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="6" />
        </filter>
      </defs>
      <g filter="url(#mo2-f)">
        {/* ears: one up, one flopped */}
        <ellipse cx="84" cy="62" rx="15" ry="26" fill="#a9cc34" transform="rotate(-16 84 62)" />
        <path d="M150 62 Q186 54 190 92 Q176 100 160 84Z" fill="#a9cc34" />
        {/* arms and feet */}
        <ellipse cx="56" cy="146" rx="15" ry="22" fill="#a9cc34" transform="rotate(18 56 146)" /><ellipse cx="184" cy="146" rx="15" ry="22" fill="#a9cc34" transform="rotate(-18 184 146)" />
        <ellipse cx="96" cy="204" rx="20" ry="11" fill="#8fb326" /><ellipse cx="146" cy="204" rx="20" ry="11" fill="#8fb326" />
        <path d="M64 196 Q44 122 80 78 Q120 42 162 80 Q196 124 176 196 Q120 214 64 196Z" fill="url(#mo2-b)" />
      </g>
      {/* belly seam */}
      <path d="M120 144 V168" stroke="#6d8f18" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
      {/* button eyes */}
      <circle cx="96" cy="112" r="14" fill="#1b1a16" /><circle cx="96" cy="112" r="10" fill="none" stroke="#3a372f" strokeWidth="2" />
      {[[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={96 + dx} cy={112 + dy} r="1.800" fill="#e9e4d2" />)}
      <path d="M92 108 L100 116 M100 108 L92 116" stroke="#e9e4d2" strokeWidth="1.200" />
      <circle cx="146" cy="116" r="9.500" fill="#5a3a22" /><circle cx="143" cy="116" r="1.600" fill="#f1e6d0" /><circle cx="149" cy="116" r="1.600" fill="#f1e6d0" /><path d="M143 116 H149" stroke="#f1e6d0" strokeWidth="1.200" />
      <Glasses x1={96} x2={146} y={114} r={20} kind="square" color="#3a2a1c" w={5} tilt={5} />
      {/* stitched smile, off to one side */}
      <path d="M112 136 Q124 146 138 134" stroke="#4d6612" strokeWidth="2.600" strokeDasharray="4 3.500" strokeLinecap="round" fill="none" />
      <ellipse cx="80" cy="134" rx="9" ry="5.500" fill="#f29a8a" opacity="0.55" />
      {/* tool belt with a coin */}
      <path d="M62 170 Q120 186 178 170 L178 182 Q120 198 62 182Z" fill="#2f5a3a" />
      <rect x="134" y="170" width="24" height="24" rx="5" fill="#254a2f" transform="rotate(-8 146 182)" />
      <circle cx="146" cy="176" r="9" fill="#f0c75a" stroke="#b98d2a" strokeWidth="2" /><circle cx="143" cy="173" r="2.500" fill="#fff" opacity="0.6" />
      <rect x="112" y="174" width="12" height="9" rx="2" fill="#e3c46a" />
      {/* sewn label */}
      <g transform="rotate(12 182 180)"><rect x="170" y="172" width="26" height="16" rx="2.500" fill="#f6f3e6" /><path d="M176 177h7M179.500 177v7M186 177h3.500a1.800 1.800 0 0 1 0 3.500H186zM186 180.500h4a1.800 1.800 0 0 1 0 3.500H186z" stroke="#2f8a4f" strokeWidth="1.600" fill="none" /></g>
    </Stage>
  );
}

/** 5. Capuche: a sleepy dumpling in a green hood with ears, carrying a lantern. */
function Capuche() {
  return (
    <Stage glow="#ffd98a">
      <defs>
        <linearGradient id="cp-h" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#9ad98a" /><stop offset="1" stopColor="#3d8650" /></linearGradient>
        <radialGradient id="cp-f" cx="0.45" cy="0.35" r="0.8"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#f0dfc0" /></radialGradient>
        <radialGradient id="cp-l" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff0a8" stopOpacity="0.95" /><stop offset="1" stopColor="#ffc94a" stopOpacity="0" /></radialGradient>
      </defs>
      {/* hood ears */}
      <circle cx="74" cy="70" r="20" fill="#5fa85a" /><circle cx="74" cy="72" r="10" fill="#ffc9c0" />
      <circle cx="166" cy="70" r="20" fill="#5fa85a" /><circle cx="166" cy="72" r="10" fill="#ffc9c0" />
      {/* cape body */}
      <path d="M50 150 Q44 66 120 60 Q196 66 190 150 Q198 204 120 208 Q42 204 50 150Z" fill="url(#cp-h)" />
      <path d="M70 84 Q92 68 120 68" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.3" />
      {/* face opening */}
      <ellipse cx="120" cy="134" rx="50" ry="42" fill="url(#cp-f)" />
      <path d="M92 130 Q100 138 108 130" stroke="#3a2e26" strokeWidth="3.200" strokeLinecap="round" fill="none" />
      <path d="M132 130 Q140 138 148 130" stroke="#3a2e26" strokeWidth="3.200" strokeLinecap="round" fill="none" />
      <Glasses x1={100} x2={140} y={138} r={15} kind="half" color="#c9973a" w={3} />
      <ellipse cx="120" cy="158" rx="4" ry="5" fill="#e98888" />
      <ellipse cx="82" cy="154" rx="9" ry="5.500" fill="#ff9fa8" opacity="0.6" /><ellipse cx="158" cy="154" rx="9" ry="5.500" fill="#ff9fa8" opacity="0.6" />
      {/* clasp and cape seam */}
      <path d="M120 178 V206" stroke="#2f6a40" strokeWidth="2.500" strokeLinecap="round" />
      <circle cx="120" cy="180" r="6.500" fill="#f0c75a" stroke="#b98d2a" strokeWidth="1.800" />
      {/* feet */}
      <ellipse cx="100" cy="208" rx="15" ry="8" fill="#f0dfc0" /><ellipse cx="140" cy="208" rx="15" ry="8" fill="#f0dfc0" />
      {/* lantern on a stick */}
      <circle cx="196" cy="150" r="34" fill="url(#cp-l)" />
      <path d="M176 176 L190 118" stroke="#8a5a2c" strokeWidth="4" strokeLinecap="round" />
      <path d="M190 118 Q198 110 200 124" stroke="#8a5a2c" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="188" y="126" width="24" height="30" rx="7" fill="#ffe27a" stroke="#8a5a2c" strokeWidth="3" /><rect x="192" y="121" width="16" height="6" rx="3" fill="#8a5a2c" />
      <path d="M200 134 Q205 142 200 150 Q195 142 200 134Z" fill="#fff6c8" />
      <circle cx="176" cy="176" r="10" fill="url(#cp-f)" />
    </Stage>
  );
}

const IDEAS = [
  { C: Pompon, name: "1. Pompon", what: "Une boule de laine crème avec de grandes lunettes rondes dorées, une petite langue et une pousse verte sur la tête.", mark: "Elle serre contre elle un maillet aussi grand qu'elle : c'est elle qui construit." },
  { C: Casque, name: "2. Casque", what: "Une toute petite créature cachée sous un casque de chevalier trois fois trop grand.", mark: "On ne voit que ses yeux et ses grosses lunettes rouges dans la visière. La silhouette se reconnaît de loin." },
  { C: Goutte, name: "3. Goutte", what: "Une goutte de gelée vert menthe, avec une mèche en spirale et de fines lunettes rondes.", mark: "Elle vit dans une des bulles de verre du site et tient une étoile dorée." },
  { C: Mousse, name: "4. Mousse", what: "La peluche vert-jaune que tu avais préférée, retravaillée : deux boutons dépareillés pour les yeux derrière de grosses lunettes en écaille posées de travers, une oreille pliée.", mark: "Une étiquette cousue à nos initiales et une ceinture à outils avec une pièce d'or." },
  { C: Capuche, name: "5. Capuche", what: "Un petit ravioli endormi dans une capuche verte à oreilles, des lunettes de lecture en demi-lune au bout du nez.", mark: "Il porte une lanterne au bout d'un bâton : il éclaire le chemin du joueur." },
];

export default function Mascottes2() {
  return (
    <>
      <Header />
      <style>{`
        .m2-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 44px 40px; margin-top: 40px; }
        .m2-svg { display: block; width: 100%; max-width: 340px; height: auto; margin: 0 auto; border-radius: 28px; background: #101512; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07); }
        .m2-bob { animation: m2-bob 3.6s ease-in-out infinite; transform-origin: 120px 210px; }
        .m2-list li:nth-child(2n) .m2-bob { animation-delay: -1.2s; } .m2-list li:nth-child(3n) .m2-bob { animation-delay: -2.1s; }
        @keyframes m2-bob { 0%, 100% { transform: translateY(0) scale(1, 1); } 50% { transform: translateY(-5px) scale(1.012, 0.99); } }
        @media (prefers-reduced-motion: reduce) { .m2-bob { animation: none; } }
        .m2-small { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 12px; color: var(--color-mute); }
        .m2-small svg { width: 44px; max-width: none; margin: 0; border-radius: 12px; }
        .m2-small .m2-bob { animation: none; }
      `}</style>
      <main className="mx-auto max-w-[1240px] px-3 pb-20 pt-8 sm:px-6">
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em]">Mascottes, deuxième série</h1>
        <p className="mt-1 text-sm text-mute">Cinq pistes, toutes avec des lunettes, dessinées en code : celle que tu choisis peut tout de suite bouger sur le site. Sous chacune, la même en tout petit, comme elle apparaîtrait dans la barre du haut.</p>
        <ul className="m2-list">
          {IDEAS.map(({ C, ...m }) => (
            <li key={m.name}>
              <C />
              <h2 className="mt-5 text-xl font-bold">{m.name}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/90">{m.what}</p>
              <p className="mt-2 text-sm leading-relaxed text-mute">{m.mark}</p>
              <p className="m2-small"><C />en petit</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
