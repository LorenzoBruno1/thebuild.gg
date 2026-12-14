import type { Metadata } from "next";
import { Header } from "@/components/Header";

export const metadata: Metadata = { title: "Mascotte, le poussin", robots: { index: false } };

/**
 * Our own chick: a hot-spring mood (towel, wooden tub, steam) and glasses,
 * drawn from scratch. It is deliberately not a copy of any game's character.
 */
const Stage = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 240 240" className="m4-svg" role="img">
    <defs>
      <radialGradient id="m4-bg" cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor="#ffe27a" stopOpacity="0.24" /><stop offset="1" stopColor="#ffe27a" stopOpacity="0" /></radialGradient>
      <radialGradient id="m4-b" cx="0.4" cy="0.26" r="0.9"><stop offset="0" stopColor="#fff6b8" /><stop offset="0.55" stopColor="#ffdf5e" /><stop offset="1" stopColor="#eeb02e" /></radialGradient>
      <linearGradient id="m4-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c98f56" /><stop offset="1" stopColor="#8f5d30" /></linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#m4-bg)" />
    <ellipse cx="120" cy="216" rx="62" ry="7" fill="#000" opacity="0.38" />
    <g className="m4-bob">{children}</g>
  </svg>
);
const Eye = ({ x, y, r = 9 }: { x: number; y: number; r?: number }) => (
  <g><circle cx={x} cy={y} r={r} fill="#17130f" /><circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.38} fill="#fff" /><circle cx={x + r * 0.35} cy={y + r * 0.35} r={r * 0.17} fill="#fff" opacity="0.85" /></g>
);
function Glasses({ x1, x2, y, r, w = 4 }: { x1: number; x2: number; y: number; r: number; w?: number }) {
  const c = "#35c47a";
  return (
    <g>
      <g fill="#fff" fillOpacity="0.14" stroke={c} strokeWidth={w}><circle cx={x1} cy={y} r={r} /><circle cx={x2} cy={y} r={r} /></g>
      <path d={`M${x1 + r} ${y - 2} Q${(x1 + x2) / 2} ${y - 8} ${x2 - r} ${y - 2}`} stroke={c} strokeWidth={w} strokeLinecap="round" fill="none" />
      {[x1, x2].map((x) => <path key={x} d={`M${x - r * 0.62} ${y - r * 0.2} q${r * 0.1} ${-r * 0.36} ${r * 0.42} ${-r * 0.46}`} stroke="#fff" strokeWidth={w * 0.6} strokeLinecap="round" fill="none" opacity="0.8" />)}
    </g>
  );
}
/** Head feathers, face and glasses, centred on (120, 128); shared by the three poses. */
const Face = ({ dy = 0 }: { dy?: number }) => (
  <g transform={`translate(0 ${dy})`}>
    <Eye x={96} y={126} /><Eye x={144} y={126} />
    <Glasses x1={96} x2={144} y={126} r={20} />
    <path d="M111 141 Q120 134 129 141 Q120 153 111 141Z" fill="#f58a2e" stroke="#d9701c" strokeWidth="1.200" strokeLinejoin="round" />
    <path d="M113 142 Q120 145 127 142" stroke="#d9701c" strokeWidth="1.400" strokeLinecap="round" fill="none" />
    <ellipse cx="76" cy="146" rx="9" ry="5.500" fill="#ff9fa8" opacity="0.7" /><ellipse cx="164" cy="146" rx="9" ry="5.500" fill="#ff9fa8" opacity="0.7" />
  </g>
);
const Towel = ({ y = 62 }: { y?: number }) => (
  <g transform={`rotate(-5 120 ${y + 9})`}>
    <rect x="94" y={y} width="52" height="19" rx="7" fill="#fbfaf4" /><rect x="94" y={y + 11} width="52" height="8" rx="4" fill="#e7e3d6" />
    <path d={`M100 ${y + 6} H140`} stroke="#35c47a" strokeWidth="3" strokeLinecap="round" />
  </g>
);
const Tuft = () => (
  <g fill="#ffd84a"><path d="M120 76 Q112 52 124 46 Q128 62 124 76Z" /><path d="M114 78 Q98 62 104 52 Q114 62 120 76Z" /><path d="M126 78 Q140 60 136 52 Q126 62 122 76Z" /></g>
);
const Foot = ({ x }: { x: number }) => (
  <g stroke="#f58a2e" strokeWidth="5" strokeLinecap="round"><path d={`M${x} 200 V210 M${x} 210 l-9 4 M${x} 210 v6 M${x} 210 l9 4`} /></g>
);

/** Standing: the reference pose, the one used small in the top bar. */
function Debout() {
  return (
    <Stage>
      <Foot x={102} /><Foot x={138} />
      <Tuft />
      <ellipse cx="54" cy="150" rx="13" ry="22" fill="#f2bb38" transform="rotate(20 54 150)" /><ellipse cx="186" cy="150" rx="13" ry="22" fill="#f2bb38" transform="rotate(-20 186 150)" />
      <circle cx="120" cy="138" r="68" fill="url(#m4-b)" />
      <ellipse cx="120" cy="176" rx="34" ry="22" fill="#fff8cf" opacity="0.75" />
      <Face />
    </Stage>
  );
}

/** In the tub: towel on the head, steam, wings on the rim. */
function Bain() {
  return (
    <Stage>
      {[[70, 44, 0], [176, 52, 0.6], [150, 26, 1.2]].map(([x, y, d]) => (
        <path key={x} className="m4-steam" style={{ animationDelay: `-${d}s` }} d={`M${x} ${y + 30} q-9 -9 0 -17 q9 -8 0 -17`} stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.35" />
      ))}
      <Tuft />
      <circle cx="120" cy="132" r="64" fill="url(#m4-b)" />
      <Towel />
      <Face dy={-8} />
      {/* tub */}
      <ellipse cx="120" cy="160" rx="80" ry="13" fill="#9fe6ee" /><ellipse cx="120" cy="160" rx="80" ry="13" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" />
      <path d="M40 160 Q120 180 200 160 L192 208 Q120 220 48 208Z" fill="url(#m4-w)" />
      {[68, 94, 120, 146, 172].map((x) => <path key={x} d={`M${x} ${170 - Math.abs(x - 120) * 0.05} V${214 - Math.abs(x - 120) * 0.07}`} stroke="#6f4622" strokeWidth="1.600" opacity="0.6" />)}
      <path d="M43 176 Q120 196 197 176" stroke="#5a3a1c" strokeWidth="5" fill="none" /><path d="M47 199 Q120 214 193 199" stroke="#5a3a1c" strokeWidth="5" fill="none" />
      {/* wings on the rim */}
      <ellipse cx="62" cy="162" rx="16" ry="10" fill="#ffd84a" transform="rotate(-14 62 162)" /><ellipse cx="178" cy="162" rx="16" ry="10" fill="#ffd84a" transform="rotate(14 178 162)" />
    </Stage>
  );
}

/** Push-ups: headband, wings planted, a drop of sweat. */
function Pompes() {
  return (
    <Stage>
      <g className="m4-push">
        <g stroke="#f58a2e" strokeWidth="5" strokeLinecap="round"><path d="M186 186 L204 208 M204 208 l8 -5 M204 208 h9 M204 208 l6 7" /></g>
        <g transform="rotate(-10 120 150)">
          <ellipse cx="120" cy="146" rx="74" ry="52" fill="url(#m4-b)" />
          <path d="M186 132 Q206 120 204 142 Q196 150 186 146Z" fill="#f2bb38" />
          {/* headband */}
          <path d="M52 124 Q84 96 150 100" stroke="#f0705c" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M150 100 l16 -8 M150 100 l15 5" stroke="#f0705c" strokeWidth="6" strokeLinecap="round" />
          <g transform="translate(-18 14)">
            <Eye x={96} y={126} /><Eye x={144} y={126} />
            <Glasses x1={96} x2={144} y={126} r={20} />
            <path d="M111 141 Q120 134 129 141 Q120 153 111 141Z" fill="#f58a2e" stroke="#d9701c" strokeWidth="1.200" strokeLinejoin="round" />
            <ellipse cx="76" cy="146" rx="9" ry="5.500" fill="#ff9fa8" opacity="0.7" /><ellipse cx="164" cy="146" rx="9" ry="5.500" fill="#ff9fa8" opacity="0.7" />
          </g>
        </g>
        <path d="M196 84 Q204 96 196 102 Q188 96 196 84Z" fill="#9fe6ee" /><path d="M212 104 Q217 112 212 116 Q207 112 212 104Z" fill="#9fe6ee" opacity="0.8" />
      </g>
      {/* wings planted on the floor */}
      <path d="M66 176 Q52 196 60 212 H80 Q84 194 82 180Z" fill="#f2bb38" /><path d="M118 184 Q108 200 114 212 H134 Q138 198 134 186Z" fill="#f2bb38" />
    </Stage>
  );
}

const POSES = [
  { C: Debout, name: "Debout", what: "La pose de base : une boule jaune, trois plumes sur la tête, les lunettes vertes du site. C'est celle qu'on voit en tout petit dans la barre du haut." },
  { C: Bain, name: "Au bain", what: "Dans son baquet en bois, serviette pliée sur la tête, la vapeur qui monte. Pour les pages calmes ou l'attente d'un chargement." },
  { C: Pompes, name: "Les pompes", what: "Bandeau rouge et goutte de sueur : pour les pages de progression, de rang, d'entraînement." },
];

export default function Mascottes4() {
  return (
    <>
      <Header />
      <style>{`
        .m4-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 44px 40px; margin-top: 40px; }
        .m4-svg { display: block; width: 100%; max-width: 340px; height: auto; margin: 0 auto; border-radius: 28px; background: #101512; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07); }
        .m4-bob { animation: m4-bob 3.6s ease-in-out infinite; transform-origin: 120px 210px; }
        @keyframes m4-bob { 0%, 100% { transform: translateY(0) scale(1, 1); } 50% { transform: translateY(-4px) scale(1.012, 0.99); } }
        .m4-push { animation: m4-push 1.5s ease-in-out infinite; }
        @keyframes m4-push { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(10px); } }
        .m4-steam { animation: m4-steam 3s ease-in-out infinite; }
        @keyframes m4-steam { 0% { transform: translateY(8px); opacity: 0; } 40% { opacity: 0.4; } 100% { transform: translateY(-12px); opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .m4-bob, .m4-push, .m4-steam { animation: none; } }
        .m4-small { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 12px; color: var(--color-mute); }
        .m4-small svg { width: 44px; max-width: none; margin: 0; border-radius: 12px; }
        .m4-small .m4-bob, .m4-small .m4-push, .m4-small .m4-steam { animation: none; }
      `}</style>
      <main className="mx-auto max-w-[1240px] px-3 pb-20 pt-8 sm:px-6">
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em]">Mascotte, le poussin</h1>
        <p className="mt-1 text-sm text-mute">Notre poussin à nous, dans l'ambiance des sources chaudes, en trois poses. Dessiné de zéro : ce n'est pas une copie de celui du jeu.</p>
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
