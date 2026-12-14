import type { Metadata } from "next";
import { Header } from "@/components/Header";

export const metadata: Metadata = { title: "Mascotte, le poussin des sources", robots: { index: false } };

/**
 * The chick from the Spirit Blossom Springs skin line, redrawn in SVG from the splash arts
 * (Ahri, Sona, Yunara): a round peach-yellow ball, eyes closed in two thick brown arcs,
 * pink cheeks, a wide flat orange bill, tiny wing nubs, a pink petal on the head,
 * sometimes a white towel and a wooden bucket. Used with Riot's permission (Emma, 2026-12-14).
 */
const Stage = ({ children, shadow = true }: { children: React.ReactNode; shadow?: boolean }) => (
  <svg viewBox="0 0 240 240" className="m4-svg" role="img">
    <defs>
      <radialGradient id="m4-bg" cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor="#7fe6d0" stopOpacity="0.22" /><stop offset="1" stopColor="#7fe6d0" stopOpacity="0" /></radialGradient>
      <radialGradient id="m4-b" cx="0.38" cy="0.24" r="0.95"><stop offset="0" stopColor="#fff0bd" /><stop offset="0.45" stopColor="#ffd27a" /><stop offset="0.85" stopColor="#f6a552" /><stop offset="1" stopColor="#e58a44" /></radialGradient>
      <radialGradient id="m4-o" cx="0.38" cy="0.24" r="0.95"><stop offset="0" stopColor="#ffd9a0" /><stop offset="0.45" stopColor="#ffa24a" /><stop offset="0.85" stopColor="#f07a2c" /><stop offset="1" stopColor="#d9601f" /></radialGradient>
      <linearGradient id="m4-p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff9cc4" /><stop offset="1" stopColor="#e8508f" /></linearGradient>
      <linearGradient id="m4-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a6a4a" /><stop offset="1" stopColor="#4f3a28" /></linearGradient>
      <linearGradient id="m4-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d9e6e2" /></linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#m4-bg)" />
    {shadow && <ellipse cx="120" cy="216" rx="66" ry="7" fill="#000" opacity="0.38" />}
    <g className="m4-bob">{children}</g>
  </svg>
);

const Petal = () => (
  <g>
    <path d="M124 80 Q138 54 156 52 Q152 72 136 84Z" fill="#e8508f" />
    <path d="M110 84 Q90 56 104 28 Q134 44 134 82Z" fill="url(#m4-p)" />
    <path d="M110 70 Q106 50 110 38" stroke="#ffc4dc" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
  </g>
);
const Towel = () => (
  <g transform="rotate(-6 120 72)">
    <rect x="78" y="56" width="84" height="30" rx="14" fill="url(#m4-t)" />
    <path d="M86 78 Q120 86 154 78" stroke="#b9cfc9" strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M90 64 Q120 58 150 64" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.9" />
  </g>
);
/** The ball itself, with wing nubs. */
const Body = ({ orange = false }: { orange?: boolean }) => (
  <g>
    <path d="M46 132 Q18 140 24 172 Q44 172 56 154Z" fill={orange ? "#ef7d2e" : "#f6a552"} /><path d="M194 132 Q222 140 216 172 Q196 172 184 154Z" fill={orange ? "#ef7d2e" : "#f6a552"} />
    <ellipse cx="120" cy="142" rx="82" ry="68" fill={orange ? "url(#m4-o)" : "url(#m4-b)"} />
    <ellipse cx="120" cy="182" rx="46" ry="22" fill={orange ? "#ffe0b0" : "#fff3c8"} opacity="0.45" />
    <path d="M58 112 Q72 84 100 78" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.4" />
  </g>
);
/** Closed happy eyes, cheeks and the flat bill. `open` = laughing. */
const Face = ({ open = false, glasses = false, awake = false }: { open?: boolean; glasses?: boolean; awake?: boolean }) => (
  <g>
    {awake ? (
      <g>
        <circle cx="90" cy="128" r="9" fill="#2a1a12" /><circle cx="150" cy="128" r="9" fill="#2a1a12" />
        <circle cx="87" cy="125" r="3.400" fill="#fff" /><circle cx="147" cy="125" r="3.400" fill="#fff" />
      </g>
    ) : (
      <g>
        <path d="M76 132 Q91 113 106 132" stroke="#6b3a22" strokeWidth="7.500" strokeLinecap="round" fill="none" />
        <path d="M134 132 Q149 113 164 132" stroke="#6b3a22" strokeWidth="7.500" strokeLinecap="round" fill="none" />
      </g>
    )}
    <ellipse cx="68" cy="150" rx="14" ry="8.500" fill="#ff7f9c" opacity="0.6" /><ellipse cx="172" cy="150" rx="14" ry="8.500" fill="#ff7f9c" opacity="0.6" />
    {open ? (
      <g>
        <path d="M98 146 Q120 134 142 146 Q146 172 120 176 Q94 172 98 146Z" fill="#b8324a" />
        <ellipse cx="120" cy="167" rx="13" ry="7" fill="#ff8f9f" />
        <path d="M94 148 Q120 128 146 148 Q134 152 120 151 Q106 152 94 148Z" fill="#ee8a3c" />
        <path d="M100 172 Q120 184 140 172 Q130 180 120 180 Q110 180 100 172Z" fill="#d9702c" />
      </g>
    ) : (
      <g>
        <path d="M94 150 Q120 132 146 150 Q138 164 120 164 Q102 164 94 150Z" fill="#ee8a3c" />
        <path d="M98 152 Q120 160 142 152 Q136 164 120 164 Q104 164 98 152Z" fill="#c9602a" />
        <path d="M106 144 Q120 138 132 143" stroke="#ffc07a" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
      </g>
    )}
    {glasses && (
      <g>
        <g fill="#fff" fillOpacity="0.12" stroke="#35c47a" strokeWidth="4.500"><circle cx="91" cy="127" r="22" /><circle cx="149" cy="127" r="22" /></g>
        <path d="M113 124 Q120 118 127 124" stroke="#35c47a" strokeWidth="4.500" strokeLinecap="round" fill="none" />
        <path d="M77 120 q3 -8 11 -10 M135 120 q3 -8 11 -10" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
      </g>
    )}
  </g>
);
const Feet = () => (<g fill="#c9703a"><ellipse cx="98" cy="210" rx="17" ry="7.500" /><ellipse cx="142" cy="210" rx="17" ry="7.500" /></g>);

function Debout() { return <Stage><Feet /><Petal /><Body /><Face /></Stage>; }
/** As Ahri's orb in game: orange, eyes open, the folded towel worn like a cap. */
function EnJeu() { return <Stage><Feet /><Body orange /><Towel /><Face awake /></Stage>; }
function Lunettes() { return <Stage><Feet /><Petal /><Body /><Face glasses /></Stage>; }

/** In the wooden bucket, towel on the head, as next to Yunara. */
function Bain() {
  return (
    <Stage>
      {[[52, 40, 0], [190, 46, 0.7], [160, 14, 1.4]].map(([x, y, d]) => (
        <path key={x} className="m4-steam" style={{ animationDelay: `-${d}s` }} d={`M${x} ${y + 30} q-9 -9 0 -17 q9 -8 0 -17`} stroke="#bff5e6" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.4" />
      ))}
      <g transform="translate(0 -14)"><Petal /><Body /><Towel /><Face /></g>
      {/* bucket */}
      <path d="M40 160 Q120 178 200 160 L192 208 Q120 220 48 208Z" fill="url(#m4-w)" />
      {[62, 84, 108, 132, 156, 178].map((x) => <path key={x} d={`M${x} ${167 + (60 - Math.abs(x - 120)) * 0.06} V${213 - Math.abs(x - 120) * 0.06}`} stroke="#2f2218" strokeWidth="2" opacity="0.7" />)}
      <path d="M40 160 Q120 178 200 160" stroke="#a88a66" strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* rope */}
      <path d="M44 184 Q120 202 196 184" stroke="#b79a6c" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M44 184 Q120 202 196 184" stroke="#7d6644" strokeWidth="9" strokeLinecap="butt" strokeDasharray="3 9" fill="none" opacity="0.8" />
      {/* leaf on the rim */}
      <path d="M92 168 q-6 -12 6 -14 q4 2 4 6 q8 -4 10 4 q-4 8 -20 4Z" fill="#4f9a5a" />
    </Stage>
  );
}

/** Floating in a soap bubble, laughing, as next to Ahri. */
function Bulle() {
  return (
    <Stage shadow={false}>
      <defs>
        <radialGradient id="m4-u" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.16" /><stop offset="0.8" stopColor="#bff5ff" stopOpacity="0.04" /><stop offset="1" stopColor="#ffc4ec" stopOpacity="0.3" /></radialGradient>
      </defs>
      <g transform="rotate(-14 120 124) translate(22 22) scale(0.82)">
        <ellipse cx="96" cy="206" rx="16" ry="8" fill="#c9703a" transform="rotate(-20 96 206)" /><ellipse cx="146" cy="208" rx="16" ry="8" fill="#c9703a" transform="rotate(16 146 208)" />
        <Body /><Towel /><Face open />
      </g>
      <circle cx="120" cy="122" r="100" fill="url(#m4-u)" stroke="#e6fbff" strokeOpacity="0.6" strokeWidth="2.500" />
      <path d="M38 96 Q50 52 92 34" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.7" />
      <circle cx="34" cy="120" r="4" fill="#fff" opacity="0.7" />
      <path d="M196 170 Q184 196 160 208" stroke="#ffc4ec" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.6" />
    </Stage>
  );
}

const POSES = [
  { C: Debout, name: "Debout", what: "Le poussin tel qu'on le voit à côté de Yunara : boule pêche, yeux fermés en deux arcs bruns, joues roses, bec plat orange, pétale rose sur la tête." },
  { C: EnJeu, name: "Comme en jeu", what: "La version de la vidéo : c'est la boule d'Ahri pendant la partie. Plus orange, les yeux ouverts, la serviette pliée posée sur la tête." },
  { C: Bain, name: "Au bain", what: "Dans le baquet en bois cerclé de corde, serviette blanche sur la tête, comme dans l'illustration de Yunara." },
  { C: Bulle, name: "Dans la bulle", what: "Renversé dans une bulle de savon, bec grand ouvert, comme celui qu'Ahri tient au bout du doigt." },
  { C: Lunettes, name: "Avec lunettes", what: "Le même, avec les lunettes vertes que tu voulais. À garder ou non : ce n'est pas dans le jeu." },
];

export default function Mascottes4() {
  return (
    <>
      <Header />
      <style>{`
        .m4-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 44px 32px; margin-top: 40px; }
        .m4-svg { display: block; width: 100%; max-width: 340px; height: auto; margin: 0 auto; border-radius: 28px; background: #101512; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07); }
        .m4-bob { animation: m4-bob 3.6s ease-in-out infinite; transform-origin: 120px 210px; }
        @keyframes m4-bob { 0%, 100% { transform: translateY(0) scale(1, 1); } 50% { transform: translateY(-4px) scale(1.012, 0.99); } }
        .m4-steam { animation: m4-steam 3s ease-in-out infinite; }
        @keyframes m4-steam { 0% { transform: translateY(8px); opacity: 0; } 40% { opacity: 0.45; } 100% { transform: translateY(-12px); opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .m4-bob, .m4-steam { animation: none; } }
        .m4-small { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 12px; color: var(--color-mute); }
        .m4-small svg { width: 44px; max-width: none; margin: 0; border-radius: 12px; }
        .m4-small .m4-bob, .m4-small .m4-steam { animation: none; }
      `}</style>
      <main className="mx-auto max-w-[1240px] px-3 pb-20 pt-8 sm:px-6">
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em]">Mascotte, le poussin des sources</h1>
        <p className="mt-1 text-sm text-mute">Le poussin des skins Sources de la Floraison spirituelle, redessiné d'après les illustrations d'Ahri, Sona et Yunara et la vidéo du skin d'Ahri.</p>
        <ul className="m4-list">
          {POSES.map(({ C, ...m }) => (
            <li key={m.name}>
              <C />
              <h2 className="mt-5 text-xl font-bold">{m.name}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/90">{m.what}</p>
              <p className="m4-small"><C />en petit</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
