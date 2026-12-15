import type { Metadata } from "next";
import { Header } from "@/components/Header";

export const metadata: Metadata = { title: "Mascottes, troisième série", robots: { index: false } };

/**
 * Third round of mascot ideas: five new characters, each designed around its glasses
 * (the glasses are part of the silhouette, not an accessory added afterwards).
 */
const SIZE = 240;
const Stage = ({ children, glow }: { children: React.ReactNode; glow: string }) => (
  <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m3-svg" role="img">
    <defs>
      <radialGradient id={`m3bg-${glow.slice(1)}`} cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor={glow} stopOpacity="0.26" /><stop offset="1" stopColor={glow} stopOpacity="0" /></radialGradient>
    </defs>
    <rect width={SIZE} height={SIZE} fill={`url(#m3bg-${glow.slice(1)})`} />
    <ellipse cx="120" cy="214" rx="58" ry="7" fill="#000" opacity="0.38" />
    <g className="m3-bob">{children}</g>
  </svg>
);
/** A round shiny eye: dark ball, one big highlight, one small. */
const Eye = ({ x, y, r = 8, rx }: { x: number; y: number; r?: number; rx?: number }) => (
  <g>
    <ellipse cx={x} cy={y} rx={rx ?? r} ry={r} fill="#17130f" />
    <circle cx={x - (rx ?? r) * 0.3} cy={y - r * 0.35} r={(rx ?? r) * 0.38} fill="#fff" />
    <circle cx={x + (rx ?? r) * 0.35} cy={y + r * 0.35} r={(rx ?? r) * 0.17} fill="#fff" opacity="0.85" />
  </g>
);
/** Round glasses over two eyes: frames, bridge, short arms, one streak of shine per lens. */
function Glasses({ x1, x2, y, r, color, w = 4, tilt = 0, lens = 0.14 }: { x1: number; x2: number; y: number; r: number; color: string; w?: number; tilt?: number; lens?: number }) {
  return (
    <g transform={`rotate(${tilt} ${(x1 + x2) / 2} ${y})`}>
      <g fill="#fff" fillOpacity={lens} stroke={color} strokeWidth={w}><circle cx={x1} cy={y} r={r} /><circle cx={x2} cy={y} r={r} /></g>
      <path d={`M${x1 + r} ${y - 2} Q${(x1 + x2) / 2} ${y - 9} ${x2 - r} ${y - 2}`} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />
      <path d={`M${x1 - r} ${y - 3} l${-r * 0.4} ${-r * 0.22} M${x2 + r} ${y - 3} l${r * 0.4} ${-r * 0.22}`} stroke={color} strokeWidth={w} strokeLinecap="round" />
      {[x1, x2].map((x) => <path key={x} d={`M${x - r * 0.62} ${y - r * 0.2} q${r * 0.1} ${-r * 0.36} ${r * 0.42} ${-r * 0.46}`} stroke="#fff" strokeWidth={w * 0.6} strokeLinecap="round" fill="none" opacity="0.8" />)}
    </g>
  );
}

/** 1. Plume: a small slate-blue owl whose glasses are its whole face; it carries the build book. */
function Plume() {
  return (
    <Stage glow="#9db4e8">
      <defs>
        <radialGradient id="pl-b" cx="0.4" cy="0.25" r="0.9"><stop offset="0" stopColor="#a9bbe6" /><stop offset="0.6" stopColor="#6f83bd" /><stop offset="1" stopColor="#465585" /></radialGradient>
        <linearGradient id="pl-k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4fd08a" /><stop offset="1" stopColor="#23874f" /></linearGradient>
      </defs>
      {/* feet */}
      <ellipse cx="102" cy="209" rx="13" ry="6.500" fill="#f2a742" /><ellipse cx="138" cy="209" rx="13" ry="6.500" fill="#f2a742" />
      {/* ear tufts */}
      <path d="M66 84 Q52 36 96 54Z" fill="#5a6ca3" /><path d="M174 84 Q188 36 144 54Z" fill="#5a6ca3" />
      {/* body */}
      <path d="M120 46 C172 46 192 92 190 142 C188 192 160 208 120 208 C80 208 52 192 50 142 C48 92 68 46 120 46Z" fill="url(#pl-b)" />
      {/* belly with feather marks */}
      <ellipse cx="120" cy="176" rx="36" ry="27" fill="#f4efe2" />
      {[[106, 168], [120, 172], [134, 168], [113, 184], [127, 184]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 4} ${y} q4 5 8 0`} stroke="#c9bfa6" strokeWidth="2" strokeLinecap="round" fill="none" />)}
      {/* face discs */}
      <circle cx="90" cy="110" r="31" fill="#f8f4e8" /><circle cx="150" cy="110" r="31" fill="#f8f4e8" />
      <Eye x={92} y={112} r={13} /><Eye x={148} y={112} r={13} />
      <Glasses x1={90} x2={150} y={110} r={28} color="#e0aa3e" w={4.5} />
      {/* beak and cheeks */}
      <path d="M113 126 Q120 121 127 126 L120 139Z" fill="#f2a742" stroke="#d48a2a" strokeWidth="1.200" strokeLinejoin="round" />
      <ellipse cx="72" cy="134" rx="8" ry="4.500" fill="#ff9fa8" opacity="0.6" /><ellipse cx="168" cy="134" rx="8" ry="4.500" fill="#ff9fa8" opacity="0.6" />
      {/* wing on the left, book hugged on the right */}
      <ellipse cx="56" cy="158" rx="14" ry="27" fill="#55679c" transform="rotate(12 56 158)" />
      <g transform="rotate(-10 176 172)">
        <rect x="152" y="150" width="46" height="44" rx="5" fill="url(#pl-k)" />
        <rect x="152" y="150" width="8" height="44" rx="3" fill="#1c6c3f" />
        <rect x="194" y="153" width="5" height="38" rx="1.500" fill="#f4efe2" />
        <path d="M168 163h14M175 163v15" stroke="#eafff2" strokeWidth="3.400" strokeLinecap="round" />
        <path d="M166 185h18" stroke="#eafff2" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      </g>
      <ellipse cx="172" cy="182" rx="12" ry="9" fill="#55679c" transform="rotate(-24 172 182)" />
    </Stage>
  );
}

/** 2. Truffe: a short-sighted mole in a builder's helmet, bottle-bottom glasses, a trowel in one paw. */
function Truffe() {
  return (
    <Stage glow="#f2c14e">
      <defs>
        <radialGradient id="tr-b" cx="0.4" cy="0.25" r="0.9"><stop offset="0" stopColor="#8a6a58" /><stop offset="0.6" stopColor="#5f4638" /><stop offset="1" stopColor="#3b2a22" /></radialGradient>
        <linearGradient id="tr-h" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#e2a52a" /></linearGradient>
      </defs>
      {/* trowel behind the paw */}
      <g transform="rotate(16 198 150)">
        <rect x="195" y="140" width="7" height="34" rx="3.500" fill="#a8703a" />
        <path d="M198.500 96 Q214 116 208 142 H189 Q183 116 198.500 96Z" fill="#cfd8e2" stroke="#8793a3" strokeWidth="1.500" />
        <path d="M198.500 104 V138" stroke="#fff" strokeWidth="2" opacity="0.6" strokeLinecap="round" />
      </g>
      {/* feet */}
      <ellipse cx="98" cy="209" rx="17" ry="8" fill="#f3b9ad" /><ellipse cx="142" cy="209" rx="17" ry="8" fill="#f3b9ad" />
      {/* body */}
      <path d="M120 58 C176 58 196 108 194 156 C192 198 164 210 120 210 C76 210 48 198 46 156 C44 108 64 58 120 58Z" fill="url(#tr-b)" />
      {/* belly */}
      <ellipse cx="120" cy="184" rx="34" ry="20" fill="#7a5c4b" opacity="0.7" />
      {/* helmet */}
      <path d="M70 84 Q70 30 120 30 Q170 30 170 84Z" fill="url(#tr-h)" />
      <rect x="113" y="30" width="14" height="52" rx="7" fill="#f7d256" /><rect x="115.500" y="34" width="4" height="40" rx="2" fill="#fff" opacity="0.45" />
      <rect x="58" y="78" width="124" height="13" rx="6.500" fill="#e9b030" />
      <path d="M82 60 Q88 42 104 37" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.5" />
      {/* eyes behind thick lenses */}
      <Eye x={90} y={124} r={7.500} /><Eye x={150} y={124} r={7.500} />
      <Glasses x1={90} x2={150} y={124} r={23} color="#1d1a1a" w={6} lens={0.2} />
      {/* snout */}
      <ellipse cx="120" cy="158" rx="27" ry="19" fill="#e9c9b4" />
      <ellipse cx="120" cy="148" rx="10" ry="7.500" fill="#f08f9a" /><ellipse cx="117" cy="145.500" rx="3" ry="1.800" fill="#fff" opacity="0.7" />
      <path d="M120 156 V162 M111 164 Q120 172 129 164" stroke="#5a3a30" strokeWidth="2.400" strokeLinecap="round" fill="none" />
      <rect x="116" y="165.500" width="8" height="6.500" rx="1.800" fill="#fff" />
      <ellipse cx="70" cy="152" rx="8" ry="4.500" fill="#ff9fa8" opacity="0.5" /><ellipse cx="170" cy="152" rx="8" ry="4.500" fill="#ff9fa8" opacity="0.5" />
      {/* digging paws */}
      {[[48, 168, 1], [192, 168, -1]].map(([x, y, s]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx="15" ry="13" fill="#f3b9ad" />
          {[-7, 0, 7].map((d) => <path key={d} d={`M${x + d} ${y + 8} v8`} stroke="#fff6ee" strokeWidth="4" strokeLinecap="round" transform={`rotate(${s * 8} ${x} ${y})`} />)}
        </g>
      ))}
    </Stage>
  );
}

/** 3. Biscuit: a ginger kitten, head far too big, green glasses, a gold tag at the neck. */
function Biscuit() {
  return (
    <Stage glow="#ffb46a">
      <defs>
        <radialGradient id="bi-b" cx="0.4" cy="0.28" r="0.9"><stop offset="0" stopColor="#ffd09a" /><stop offset="0.6" stopColor="#f5a25a" /><stop offset="1" stopColor="#cf7630" /></radialGradient>
      </defs>
      {/* tail */}
      <path d="M160 194 Q210 198 204 154 Q200 134 186 142" stroke="#e58c42" strokeWidth="15" strokeLinecap="round" fill="none" />
      <path d="M203 150 Q199 135 186 142" stroke="#fff6e8" strokeWidth="15" strokeLinecap="round" fill="none" />
      {/* body and paws */}
      <ellipse cx="120" cy="180" rx="46" ry="32" fill="url(#bi-b)" />
      <ellipse cx="120" cy="188" rx="24" ry="20" fill="#fff6e8" />
      <ellipse cx="102" cy="208" rx="15" ry="8" fill="#fff6e8" /><ellipse cx="138" cy="208" rx="15" ry="8" fill="#fff6e8" />
      {/* ears */}
      <path d="M58 92 L64 32 L112 62Z" fill="#e58c42" strokeLinejoin="round" stroke="#e58c42" strokeWidth="6" /><path d="M70 80 L72 48 L98 66Z" fill="#ffb9b0" />
      <path d="M182 92 L176 32 L128 62Z" fill="#e58c42" strokeLinejoin="round" stroke="#e58c42" strokeWidth="6" /><path d="M170 80 L168 48 L142 66Z" fill="#ffb9b0" />
      {/* head */}
      <ellipse cx="120" cy="108" rx="70" ry="58" fill="url(#bi-b)" />
      {[[120, 54, 0], [104, 58, -12], [136, 58, 12]].map(([x, y, a]) => <path key={x} d={`M${x} ${y} v13`} stroke="#c9692a" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} ${x} ${y})`} />)}
      {/* muzzle */}
      <ellipse cx="120" cy="134" rx="27" ry="18" fill="#fff6e8" />
      <path d="M115 124 H125 L120 130Z" fill="#f08f9a" stroke="#f08f9a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M120 131 V135 M110 136 Q115 142 120 135 Q125 142 130 136" stroke="#5a3a30" strokeWidth="2.400" strokeLinecap="round" fill="none" />
      <path d="M72 132 l-20 -4 M72 139 l-20 4 M168 132 l20 -4 M168 139 l20 4" stroke="#fff6e8" strokeWidth="1.800" strokeLinecap="round" opacity="0.85" />
      {/* eyes and glasses */}
      <Eye x={88} y={108} r={12} /><Eye x={152} y={108} r={12} />
      <Glasses x1={88} x2={152} y={108} r={25} color="#35c47a" w={4.500} />
      <ellipse cx="66" cy="126" rx="8" ry="4.500" fill="#ff8f9a" opacity="0.55" /><ellipse cx="174" cy="126" rx="8" ry="4.500" fill="#ff8f9a" opacity="0.55" />
      {/* collar tag */}
      <circle cx="120" cy="170" r="8" fill="#f0c75a" stroke="#b98d2a" strokeWidth="2" /><circle cx="117.500" cy="167.500" r="2.200" fill="#fff" opacity="0.7" />
    </Stage>
  );
}

/** 4. Nénu: a frog whose glasses sit on its two eye bumps; a tiny crown slipping between them. */
function Nenu() {
  return (
    <Stage glow="#7fe08a">
      <defs>
        <radialGradient id="ne-b" cx="0.4" cy="0.25" r="0.9"><stop offset="0" stopColor="#b6f09a" /><stop offset="0.6" stopColor="#6ccf6a" /><stop offset="1" stopColor="#2f9450" /></radialGradient>
      </defs>
      {/* back legs and feet */}
      <ellipse cx="58" cy="188" rx="22" ry="18" fill="#4fb45c" /><ellipse cx="182" cy="188" rx="22" ry="18" fill="#4fb45c" />
      <ellipse cx="60" cy="208" rx="22" ry="7" fill="#3f9d52" /><ellipse cx="180" cy="208" rx="22" ry="7" fill="#3f9d52" />
      {/* eye bumps */}
      <circle cx="84" cy="98" r="31" fill="url(#ne-b)" /><circle cx="156" cy="98" r="31" fill="url(#ne-b)" />
      {/* body */}
      <ellipse cx="120" cy="156" rx="76" ry="54" fill="url(#ne-b)" />
      <ellipse cx="120" cy="186" rx="44" ry="22" fill="#eafbd2" />
      {/* crown */}
      <g transform="rotate(-10 120 76)">
        <path d="M104 82 L102 62 L112 72 L120 58 L128 72 L138 62 L136 82Z" fill="#f6cf5a" stroke="#c59a3c" strokeWidth="1.800" strokeLinejoin="round" />
        <circle cx="120" cy="57" r="3" fill="#ff8f9a" /><circle cx="102" cy="61" r="2.400" fill="#fff3b0" /><circle cx="138" cy="61" r="2.400" fill="#fff3b0" />
      </g>
      {/* eyes */}
      <circle cx="84" cy="98" r="21" fill="#fbfff2" /><circle cx="156" cy="98" r="21" fill="#fbfff2" />
      <Eye x={87} y={101} r={12} /><Eye x={153} y={101} r={12} />
      <Glasses x1={84} x2={156} y={98} r={26} color="#f0705c" w={4.500} lens={0.08} />
      {/* smile and cheeks */}
      <path d="M82 150 Q120 178 158 150" stroke="#1f6a3a" strokeWidth="3.200" strokeLinecap="round" fill="none" />
      <ellipse cx="66" cy="152" rx="10" ry="6" fill="#ffb3c0" opacity="0.9" /><ellipse cx="174" cy="152" rx="10" ry="6" fill="#ffb3c0" opacity="0.9" />
      <circle cx="114" cy="138" r="1.800" fill="#1f6a3a" /><circle cx="126" cy="138" r="1.800" fill="#1f6a3a" />
      {/* front hands */}
      {[96, 144].map((x) => (
        <g key={x}><ellipse cx={x} cy="204" rx="13" ry="8" fill="#6ccf6a" />{[-8, 0, 8].map((d) => <circle key={d} cx={x + d} cy="209" r="4.500" fill="#8be07e" />)}</g>
      ))}
    </Stage>
  );
}

/** 5. Bouh: a small ghost, glasses much too big sliding down its face, holding a game controller. */
function Bouh() {
  return (
    <Stage glow="#aef5dc">
      <defs>
        <linearGradient id="bo-b" x1="0.3" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#e6fff5" /><stop offset="1" stopColor="#9fe6cb" /></linearGradient>
      </defs>
      {/* little arms */}
      <ellipse cx="54" cy="150" rx="13" ry="18" fill="#e6fff5" transform="rotate(24 54 150)" /><ellipse cx="186" cy="150" rx="13" ry="18" fill="#e6fff5" transform="rotate(-24 186 150)" />
      {/* sheet */}
      <path d="M54 128 C54 76 74 36 120 36 C166 36 186 76 186 128 V196 Q169.500 212 153 196 Q136.500 182 120 196 Q103.500 212 87 196 Q70.500 182 54 196Z" fill="url(#bo-b)" />
      <path d="M72 96 Q78 60 104 48" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.9" />
      {/* face */}
      <Eye x={96} y={108} r={12} rx={9} /><Eye x={144} y={108} r={12} rx={9} />
      <ellipse cx="120" cy="134" rx="5" ry="6" fill="#3a4a44" /><ellipse cx="120" cy="136.500" rx="3" ry="2.800" fill="#f08f9a" />
      <ellipse cx="78" cy="130" rx="9" ry="5" fill="#ff9fa8" opacity="0.6" /><ellipse cx="162" cy="130" rx="9" ry="5" fill="#ff9fa8" opacity="0.6" />
      <Glasses x1={94} x2={146} y={114} r={24} color="#2a3a36" w={4} tilt={-7} />
      {/* controller */}
      <g transform="rotate(-6 120 172)">
        <path d="M88 160 H152 Q166 160 166 174 Q166 190 154 188 Q146 186 142 180 H98 Q94 186 86 188 Q74 190 74 174 Q74 160 88 160Z" fill="#2f5a4a" />
        <path d="M90 168 v10 M85 173 h10" stroke="#e6fff5" strokeWidth="3.200" strokeLinecap="round" />
        <circle cx="146" cy="170" r="3.400" fill="#ffd75e" /><circle cx="154" cy="177" r="3.400" fill="#ff8f9a" />
        <rect x="112" y="166" width="16" height="4" rx="2" fill="#7fe6c0" />
      </g>
      <ellipse cx="82" cy="176" rx="11" ry="9" fill="#f4fffa" /><ellipse cx="158" cy="170" rx="11" ry="9" fill="#f4fffa" />
    </Stage>
  );
}

const IDEAS = [
  { C: Plume, name: "1. Plume", what: "Une petite chouette bleu ardoise. Ses grandes lunettes dorées sont tout son visage : on la reconnaît rien qu'aux deux ronds.", mark: "Elle serre le livre vert des builds sous son aile : c'est elle qui sait quoi acheter." },
  { C: Truffe, name: "2. Truffe", what: "Une taupe myope avec des lunettes en cul de bouteille, un nez rose et deux petites dents.", mark: "Casque de chantier jaune et truelle : elle construit, comme le nom du site." },
  { C: Biscuit, name: "3. Biscuit", what: "Un chaton roux avec une tête bien trop grosse et des lunettes vertes, la couleur du site.", mark: "Une médaille dorée au cou et le bout de la queue blanc." },
  { C: Nenu, name: "4. Nénu", what: "Une grenouille dont les lunettes rouges sont posées sur ses deux gros yeux, tout en haut de la tête.", mark: "Une mini couronne qui glisse de travers : le petit roi de la faille." },
  { C: Bouh, name: "5. Bouh", what: "Un petit fantôme avec des lunettes beaucoup trop grandes qui lui tombent sur le nez.", mark: "Il flotte en tenant sa manette : il regarde tes parties par-dessus ton épaule." },
];

export default function Mascottes3() {
  return (
    <>
      <Header />
      <style>{`
        .m3-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 44px 40px; margin-top: 40px; }
        .m3-svg { display: block; width: 100%; max-width: 340px; height: auto; margin: 0 auto; border-radius: 28px; background: #101512; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07); }
        .m3-bob { animation: m3-bob 3.6s ease-in-out infinite; transform-origin: 120px 210px; }
        .m3-list li:nth-child(2n) .m3-bob { animation-delay: -1.2s; } .m3-list li:nth-child(3n) .m3-bob { animation-delay: -2.1s; }
        @keyframes m3-bob { 0%, 100% { transform: translateY(0) scale(1, 1); } 50% { transform: translateY(-5px) scale(1.012, 0.99); } }
        @media (prefers-reduced-motion: reduce) { .m3-bob { animation: none; } }
        .m3-small { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 12px; color: var(--color-mute); }
        .m3-small svg { width: 44px; max-width: none; margin: 0; border-radius: 12px; }
        .m3-small .m3-bob { animation: none; }
      `}</style>
      <main className="mx-auto max-w-[1240px] px-3 pb-20 pt-8 sm:px-6">
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em]">Mascottes, troisième série</h1>
        <p className="mt-1 text-sm text-mute">Cinq nouveaux personnages, tous à lunettes. Sous chacun, le même en tout petit, comme il apparaîtrait dans la barre du haut.</p>
        <ul className="m3-list">
          {IDEAS.map(({ C, ...m }) => (
            <li key={m.name}>
              <C />
              <h2 className="mt-5 text-xl font-bold">{m.name}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/90">{m.what}</p>
              <p className="mt-2 text-sm leading-relaxed text-mute">{m.mark}</p>
              <p className="m3-small"><C />en petit</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
