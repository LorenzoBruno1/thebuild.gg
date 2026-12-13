/** Shared SVG filters: `plush` frays the outline and adds a fuzzy grain, like a soft toy; `felt` is a tighter, flatter grain. */
function Defs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        <filter id="plush" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="2" seed="9" result="g" />
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.6 0 0 0 -0.55" result="gw" />
          <feComposite in="gw" in2="d" operator="in" result="gi" />
          <feMerge><feMergeNode in="d" /><feMergeNode in="gi" /></feMerge>
        </filter>
        <filter id="felt" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" result="d" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0 0 0 -0.32" result="gk" />
          <feComposite in="gk" in2="d" operator="in" result="gi" />
          <feMerge><feMergeNode in="d" /><feMergeNode in="gi" /></feMerge>
        </filter>
        <radialGradient id="mo" cx="0.4" cy="0.3" r="0.85"><stop offset="0" stopColor="#e3f26b" /><stop offset="0.6" stopColor="#b5d63a" /><stop offset="1" stopColor="#7fa51f" /></radialGradient>
        <linearGradient id="wi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b8ffe6" /><stop offset="0.5" stopColor="#3fd9a8" /><stop offset="1" stopColor="#0f9a78" stopOpacity="0.15" /></linearGradient>
      </defs>
    </svg>
  );
}

/** 1. Mousse: the soft-toy direction. A lumpy chartreuse plush, two bead eyes far apart, no mouth, a sewn brand label. */
function Mousse() {
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <ellipse cx="100" cy="178" rx="62" ry="7" fill="#000" opacity="0.35" />
      <g className="ms-squash">
        <path filter="url(#plush)" fill="url(#mo)" d="M30 150 Q22 112 52 104 Q50 66 84 66 Q96 42 118 62 Q152 58 152 98 Q182 108 172 150 Q168 172 100 172 Q34 172 30 150Z" />
        <circle cx="76" cy="122" r="5" fill="#141a10" /><circle cx="77.6" cy="120.2" r="1.5" fill="#fff" />
        <circle cx="128" cy="122" r="5" fill="#141a10" /><circle cx="129.6" cy="120.2" r="1.5" fill="#fff" />
        {/* the sewn label, like on a soft toy */}
        <g transform="rotate(14 168 150)"><rect x="160" y="140" width="24" height="15" rx="2" fill="#f4f6ee" /><path d="M166 144h7M169.500 144v7M175 144h3.500a2 2 0 0 1 0 3.500H175zM175 147.500h4a2 2 0 0 1 0 3.500H175z" stroke="#2f8a4f" strokeWidth="1.6" fill="none" /></g>
      </g>
    </svg>
  );
}

/** 2. Le sorcier: almost all hat. Deep emerald felt with visible stitches, half-closed sleepy eyes, a potion in hand. */
function Sorcier() {
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <ellipse cx="100" cy="182" rx="58" ry="7" fill="#000" opacity="0.35" />
      <g className="ms-bob">
        <path filter="url(#felt)" d="M56 178 Q50 136 100 134 Q150 136 144 178 Q100 186 56 178Z" fill="#17634a" />
        <ellipse cx="100" cy="140" rx="36" ry="24" fill="#f0e9cf" />
        {/* sleepy eyes: a lid over each */}
        <circle cx="86" cy="142" r="7" fill="#20170f" /><path d="M78 142 a8 8 0 0 1 16 0z" fill="#f0e9cf" /><path d="M78 142h16" stroke="#20170f" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="114" cy="142" r="7" fill="#20170f" /><path d="M106 142 a8 8 0 0 1 16 0z" fill="#f0e9cf" /><path d="M106 142h16" stroke="#20170f" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M95 155 q5 3 10 0" stroke="#20170f" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <g className="ms-hat">
          <path filter="url(#felt)" fill="#1f7a5a" d="M52 124 Q74 60 96 30 Q110 10 136 14 Q160 20 154 44 Q146 34 132 38 Q124 70 148 124Z" />
          <ellipse filter="url(#felt)" cx="100" cy="124" rx="74" ry="15" fill="#1a6a4e" />
          <path d="M34 124 Q100 148 166 124" fill="none" stroke="#e9e2c4" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />
          <rect x="88" y="66" width="26" height="24" rx="3" transform="rotate(-10 101 78)" fill="#e0a93b" />
          <rect x="88" y="66" width="26" height="24" rx="3" transform="rotate(-10 101 78)" fill="none" stroke="#20170f" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="3 3" />
        </g>
        {/* the potion he sells */}
        <g className="ms-tilt"><rect x="143" y="146" width="8" height="9" rx="1.500" fill="#cfd8c8" /><path d="M136 176 q-4 -14 7 -20 h8 q11 6 7 20 q-11 6 -22 0z" fill="#dff3ff" fillOpacity="0.35" stroke="#eaf6ff" strokeWidth="1.6" /><path d="M136.500 168 q10 -5 21.500 0 q1 6 -0.500 8 q-10.500 6 -21.500 0z" fill="#b6f24a" /><circle cx="143" cy="171" r="1.600" fill="#fff" /></g>
      </g>
    </svg>
  );
}

/** 4. Lueur: a will-o'-the-wisp. Translucent, glowing teal, one big eye, no body to speak of. The strangest and the most "magic shop". */
function Lueur() {
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <ellipse cx="100" cy="186" rx="34" ry="5" fill="#3fd9a8" opacity="0.25" />
      <g className="ms-float">
        <path className="ms-wisp" fill="url(#wi)" d="M100 16 Q112 46 138 68 Q164 94 152 130 Q146 150 150 172 Q134 160 126 172 Q114 160 100 174 Q88 160 76 172 Q66 160 50 172 Q56 150 48 130 Q36 94 62 68 Q88 46 100 16Z" />
        <circle cx="100" cy="106" r="30" fill="#f4fff9" />
        <g className="ms-look"><circle cx="100" cy="108" r="17" fill="#0c6e58" /><circle cx="100" cy="108" r="9" fill="#06241d" /><circle cx="107" cy="100" r="5" fill="#fff" /></g>
        <path className="ms-lid" d="M68 106 a32 32 0 0 1 64 0z" fill="#3fd9a8" />
      </g>
      <circle className="ms-hop" style={{ animationDelay: "0.2s" }} cx="40" cy="60" r="4" fill="#b8ffe6" />
      <circle className="ms-hop" style={{ animationDelay: "0.9s" }} cx="164" cy="46" r="3" fill="#b8ffe6" />
      <circle className="ms-hop" style={{ animationDelay: "1.4s" }} cx="170" cy="120" r="2.500" fill="#b8ffe6" />
    </svg>
  );
}

/* ── Third round: one character, a tiny ball of fluff in Mousse's line. Round, bead eyes set low and wide, almost nothing else. ── */
function Fluff({ mood = "calm", hat = false, tag = false }: { mood?: "calm" | "joy"; hat?: boolean; tag?: boolean }) {
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <ellipse cx="100" cy="180" rx="50" ry="6" fill="#000" opacity="0.35" />
      <g className={mood === "joy" ? "ms-jump" : "ms-squash"}>
        <ellipse cx="82" cy="172" rx="13" ry="8" fill="#7fa51f" /><ellipse cx="118" cy="172" rx="13" ry="8" fill="#7fa51f" />
        <g filter="url(#plush)" fill="url(#mo)">
          {mood === "joy" && <><ellipse cx="38" cy="96" rx="13" ry="9" transform="rotate(-35 38 96)" /><ellipse cx="162" cy="96" rx="13" ry="9" transform="rotate(35 162 96)" /></>}
          {!hat && <path d="M84 62 Q88 38 100 52 Q108 34 116 60Z" />}
          <circle cx="100" cy="114" r="60" />
        </g>
        {mood === "joy"
          ? <><path d="M68 124 Q76 114 84 124M116 124 Q124 114 132 124" fill="none" stroke="#141a10" strokeWidth="4" strokeLinecap="round" /><path d="M92 134 Q100 146 108 134Z" fill="#141a10" /></>
          : <><g className="ms-eye" style={{ transformOrigin: "100px 124px" }}><circle cx="76" cy="124" r="5.500" fill="#141a10" /><circle cx="124" cy="124" r="5.500" fill="#141a10" /><circle cx="77.800" cy="122" r="1.700" fill="#fff" /><circle cx="125.800" cy="122" r="1.700" fill="#fff" /></g>
            <path d="M95 133 Q100 137 105 133" fill="none" stroke="#141a10" strokeWidth="2.600" strokeLinecap="round" /></>}
        {tag && <g transform="rotate(14 160 150)"><rect x="150" y="142" width="24" height="15" rx="2" fill="#f4f6ee" /><path d="M156 146h7M159.500 146v7M165 146h3.500a2 2 0 0 1 0 3.500H165zM165 149.500h4a2 2 0 0 1 0 3.500H165z" stroke="#2f8a4f" strokeWidth="1.600" fill="none" /></g>}
        {hat && <g className="ms-hat" style={{ transformOrigin: "100px 70px" }} transform="rotate(-8 100 70)">
          <path filter="url(#felt)" fill="#1f7a5a" d="M68 74 Q84 34 100 18 Q112 6 128 12 Q138 18 134 30 Q128 24 120 28 Q116 48 130 74Z" />
          <ellipse filter="url(#felt)" cx="99" cy="74" rx="46" ry="10" fill="#1a6a4e" />
          <rect x="92" y="42" width="15" height="14" rx="2" transform="rotate(-10 99 49)" fill="#e0a93b" />
        </g>}
      </g>
    </svg>
  );
}
const NEW = [
  { n: "Mousse, toute ronde", d: "La même idée que Mousse, en plus chou : une boule de poils parfaitement ronde, deux perles basses et écartées, un mini sourire, deux petits pieds, une houppette et son étiquette.", C: () => <Fluff tag /> },
  { n: "Mousse en marchand", d: "Le « skin » sorcier : le même personnage avec un petit chapeau de feutrine de travers, rapiécé d'or. On peut imaginer d'autres chapeaux selon les pages.", C: () => <Fluff hat /> },
  { n: "Mousse contente", d: "Une expression : yeux fermés, bouche ouverte, petits bras en l'air, elle sautille. Pour un build trouvé ou une victoire.", C: () => <Fluff mood="joy" /> },
];

/* ── Fourth round: the four generated ideas redrawn in code, so they can move: blink, wobble, hop from bubble to bubble. ── */
const Bead = ({ x, y, r = 5.5 }: { x: number; y: number; r?: number }) => (<><circle cx={x} cy={y} r={r} fill="#17130c" /><circle cx={x + r * 0.32} cy={y - r * 0.36} r={r * 0.32} fill="#fff" /></>);

/** Fiole: a living potion. Glass flask, glowing lime liquid that sloshes, bubbles rising, a cork worn as a hat. */
function Fiole() {
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <defs><clipPath id="fl"><circle cx="100" cy="122" r="50" /></clipPath>
        <linearGradient id="flq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4f95e" /><stop offset="1" stopColor="#62b814" /></linearGradient></defs>
      <ellipse cx="100" cy="186" rx="44" ry="6" fill="#000" opacity="0.35" />
      <g className="ms-squash" style={{ filter: "drop-shadow(0 0 10px rgb(150 230 40 / 0.45))" }}>
        <ellipse cx="82" cy="178" rx="13" ry="8" fill="#8fd42a" /><ellipse cx="118" cy="178" rx="13" ry="8" fill="#8fd42a" />
        <g className="ms-wave" style={{ transformOrigin: "50px 120px" }}><ellipse cx="42" cy="130" rx="8" ry="13" transform="rotate(28 42 130)" fill="#a8e645" /></g>
        <ellipse cx="158" cy="130" rx="8" ry="13" transform="rotate(-28 158 130)" fill="#a8e645" />
        <circle cx="100" cy="122" r="54" fill="#c9ffe0" fillOpacity="0.1" />
        <g clipPath="url(#fl)">
          <g className="ms-slosh" style={{ transformOrigin: "100px 104px" }}><rect x="30" y="104" width="140" height="80" fill="url(#flq)" /><ellipse cx="100" cy="104" rx="60" ry="7" fill="#e6ff8f" /></g>
          <circle className="ms-rise" cx="70" cy="160" r="4" fill="#f1ffc4" opacity="0.8" /><circle className="ms-rise" style={{ animationDelay: "0.9s" }} cx="128" cy="164" r="3" fill="#f1ffc4" opacity="0.8" /><circle className="ms-rise" style={{ animationDelay: "1.7s" }} cx="104" cy="168" r="2.400" fill="#f1ffc4" opacity="0.8" />
        </g>
        <circle cx="100" cy="122" r="54" fill="none" stroke="#e4fbea" strokeOpacity="0.75" strokeWidth="3" />
        <rect x="85" y="50" width="30" height="24" fill="#c9ffe0" fillOpacity="0.14" stroke="#e4fbea" strokeOpacity="0.75" strokeWidth="3" />
        <rect x="79" y="46" width="42" height="9" rx="4.500" fill="#e4fbea" fillOpacity="0.8" />
        <g className="ms-hat" style={{ transformOrigin: "100px 48px" }}><path d="M85 48 L88 24 Q100 19 112 24 L115 48Z" fill="#c99b63" /><path d="M88 24 Q100 19 112 24 Q100 30 88 24Z" fill="#e0b885" /><circle cx="95" cy="36" r="1.500" fill="#9a713f" /><circle cx="105" cy="41" r="1.200" fill="#9a713f" /><circle cx="102" cy="31" r="1" fill="#9a713f" /></g>
        <path d="M56 108 A48 48 0 0 1 80 80" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="6" strokeLinecap="round" /><circle cx="54" cy="120" r="3" fill="#fff" opacity="0.8" />
        <g className="ms-eye" style={{ transformOrigin: "100px 132px" }}><Bead x={80} y={132} r={6.5} /><Bead x={120} y={132} r={6.5} /></g>
        <path d="M93 142 Q100 149 107 142" fill="none" stroke="#17130c" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Champi: a moss sprite under a mushroom cap, holding a lantern that flickers. */
function Champi() {
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <defs><radialGradient id="cap" cx="0.4" cy="0.25" r="0.9"><stop offset="0" stopColor="#c6ec5c" /><stop offset="0.6" stopColor="#8fc22c" /><stop offset="1" stopColor="#5f8f18" /></radialGradient>
        <linearGradient id="mos" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b4d75a" /><stop offset="1" stopColor="#6f9a2c" /></linearGradient></defs>
      <ellipse cx="100" cy="186" rx="42" ry="6" fill="#000" opacity="0.35" />
      <g className="ms-bob">
        <ellipse cx="86" cy="178" rx="11" ry="8" fill="#5f8a22" /><ellipse cx="114" cy="178" rx="11" ry="8" fill="#5f8a22" />
        <ellipse filter="url(#plush)" cx="100" cy="140" rx="35" ry="40" fill="url(#mos)" />
        <g className="ms-hat" style={{ transformOrigin: "100px 104px" }}>
          <ellipse cx="100" cy="103" rx="64" ry="13" fill="#f3edc9" />
          <path d="M52 104v6M68 106v7M84 107v8M100 108v8M116 107v8M132 106v7M148 104v6" stroke="#d6cf9f" strokeWidth="2" strokeLinecap="round" />
          <path d="M30 98 Q32 30 100 28 Q168 30 170 98 Q170 110 150 106 Q100 94 50 106 Q30 110 30 98Z" fill="url(#cap)" />
          <ellipse cx="70" cy="62" rx="13" ry="9" transform="rotate(-18 70 62)" fill="#f6f1cf" /><ellipse cx="112" cy="48" rx="9" ry="7" fill="#f6f1cf" /><ellipse cx="140" cy="74" rx="10" ry="8" transform="rotate(20 140 74)" fill="#f6f1cf" /><ellipse cx="96" cy="82" rx="6" ry="4.500" fill="#f6f1cf" />
          <path d="M44 72 Q52 44 78 38" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
        </g>
        <g className="ms-eye" style={{ transformOrigin: "100px 132px" }}><Bead x={86} y={132} /><Bead x={114} y={132} /></g>
        <path d="M95 141 Q100 145 105 141" fill="none" stroke="#17130c" strokeWidth="2.600" strokeLinecap="round" />
        <path d="M100 148 q-7 -9 0 -9 q7 0 0 9" fill="none" stroke="#3a2a14" strokeWidth="2" />
        <rect x="91" y="148" width="18" height="22" rx="4" fill="#4a3219" /><rect className="ms-flick" x="94.500" y="151.500" width="11" height="15" rx="2" fill="#ffd66b" /><rect x="89" y="146" width="22" height="4" rx="2" fill="#6b4a25" /><rect x="89" y="168" width="22" height="4" rx="2" fill="#6b4a25" />
        <path d="M66 150 Q82 142 93 158 Q78 164 66 150Z" fill="#4f7d1c" /><path d="M134 150 Q118 142 107 158 Q122 164 134 150Z" fill="#4f7d1c" />
      </g>
    </svg>
  );
}

/** Coffre: a baby treasure chest. The lid is its mouth and chomps softly, a golden item bounces on top. */
function Coffre() {
  const eye = (x: number) => (<g key={x}><circle cx={x} cy="90" r="14" fill="#5d3716" /><circle cx={x} cy="91" r="10" fill="#1d1109" /><circle cx={x - 4.500} cy="85" r="4.800" fill="#fff" /><circle cx={x + 4.500} cy="95" r="2.200" fill="#fff" opacity="0.85" /></g>);
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <defs><linearGradient id="cf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b5e2c6" /><stop offset="1" stopColor="#7fb89a" /></linearGradient></defs>
      <ellipse cx="100" cy="188" rx="56" ry="6" fill="#000" opacity="0.35" />
      <g className="ms-squash">
        {[58, 86, 114, 142].map((x, i) => <rect key={x} x={x - 9} y={i % 3 ? 170 : 166} width="18" height="18" rx="8" fill="#6aa586" />)}
        <rect x="44" y="108" width="112" height="16" fill="#2b1808" /><rect className="ms-flick" x="48" y="112" width="104" height="12" fill="#ffc94a" />
        <rect x="38" y="120" width="124" height="54" rx="12" fill="url(#cf)" stroke="#d9a441" strokeWidth="5" />
        <path d="M38 146h124" stroke="#d9a441" strokeWidth="4" opacity="0.7" /><circle cx="52" cy="134" r="3" fill="#f3cf7a" /><circle cx="148" cy="134" r="3" fill="#f3cf7a" /><circle cx="52" cy="160" r="3" fill="#f3cf7a" /><circle cx="148" cy="160" r="3" fill="#f3cf7a" />
        <g className="ms-chomp" style={{ transformOrigin: "100px 112px" }}>
          <path d="M36 112 Q36 54 100 54 Q164 54 164 112Z" fill="url(#cf)" stroke="#d9a441" strokeWidth="5" strokeLinejoin="round" />
          <path d="M52 84 Q62 64 86 60" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="5" strokeLinecap="round" />
          <g className="ms-eye" style={{ transformOrigin: "100px 90px" }}>{[76, 124].map(eye)}</g>
          <rect x="90" y="100" width="20" height="22" rx="6" fill="#d9a441" /><circle cx="100" cy="109" r="3" fill="#3a2410" /><rect x="98.800" y="109" width="2.400" height="7" fill="#3a2410" />
          <g className="ms-hop" style={{ animationDuration: "2.2s" }}><circle cx="100" cy="42" r="11" fill="#f0c45a" /><circle cx="100" cy="42" r="11" fill="none" stroke="#fff3c4" strokeWidth="1.500" /><circle cx="96" cy="38" r="3.200" fill="#fff" opacity="0.9" /></g>
        </g>
      </g>
    </svg>
  );
}

/** Le marchand: a small moss bear, a wizard hat that fits, and a backpack far too big, hung with wares that swing. */
function Marchand() {
  return (
    <svg viewBox="0 0 200 200" className="ms">
      <defs><radialGradient id="br" cx="0.4" cy="0.3" r="0.85"><stop offset="0" stopColor="#a9c455" /><stop offset="1" stopColor="#6c8a2c" /></radialGradient></defs>
      <ellipse cx="100" cy="188" rx="58" ry="6" fill="#000" opacity="0.35" />
      <g className="ms-bob">
        {/* the pack */}
        <rect x="38" y="84" width="124" height="88" rx="28" fill="#7a5230" /><rect x="38" y="84" width="124" height="88" rx="28" fill="none" stroke="#5a3a1e" strokeWidth="3" />
        <rect x="46" y="70" width="108" height="24" rx="12" fill="#c69a63" /><circle cx="58" cy="82" r="8" fill="none" stroke="#9a713f" strokeWidth="2.500" /><circle cx="142" cy="82" r="8" fill="none" stroke="#9a713f" strokeWidth="2.500" /><path d="M78 70v24M122 70v24" stroke="#5a3a1e" strokeWidth="4" />
        <g className="ms-swing" style={{ transformOrigin: "36px 118px" }}><path d="M36 118v20" stroke="#d8c9a3" strokeWidth="2" /><circle cx="36" cy="146" r="9" fill="#3fd9a8" /><circle cx="33" cy="143" r="2.600" fill="#fff" opacity="0.85" /></g>
        <g className="ms-swing" style={{ transformOrigin: "166px 112px", animationDelay: "0.5s" }}><path d="M166 112v24" stroke="#d8c9a3" strokeWidth="2" /><circle cx="166" cy="145" r="10" fill="#f0c45a" /><circle cx="162.500" cy="141.500" r="3" fill="#fff" opacity="0.85" /></g>
        <g className="ms-swing" style={{ transformOrigin: "30px 100px", animationDelay: "0.9s" }}><path d="M40 100 L28 108" stroke="#d8c9a3" strokeWidth="2" /><circle cx="24" cy="112" r="6" fill="#c6ec5c" /></g>
        {/* the bear */}
        <g filter="url(#plush)" fill="url(#br)">
          <ellipse cx="82" cy="180" rx="15" ry="9" /><ellipse cx="118" cy="180" rx="15" ry="9" />
          <ellipse cx="100" cy="150" rx="36" ry="33" />
          <ellipse cx="61" cy="142" rx="10" ry="15" transform="rotate(16 61 142)" /><ellipse cx="139" cy="142" rx="10" ry="15" transform="rotate(-16 139 142)" />
          <circle cx="64" cy="68" r="14" /><circle cx="136" cy="68" r="14" />
          <circle cx="100" cy="96" r="43" />
        </g>
        <path d="M78 126 Q70 150 78 176M122 126 Q130 150 122 176" fill="none" stroke="#5a3a1e" strokeWidth="8" strokeLinecap="round" /><rect x="73" y="146" width="10" height="8" rx="2" fill="#d9a441" /><rect x="117" y="146" width="10" height="8" rx="2" fill="#d9a441" />
        <circle cx="64" cy="69" r="6.500" fill="#cfe08f" /><circle cx="136" cy="69" r="6.500" fill="#cfe08f" />
        <ellipse cx="100" cy="109" rx="17" ry="13" fill="#d7e6a0" />
        <path d="M94 102 h12 q-1 8 -6 8 q-5 0 -6 -8z" fill="#3a2410" /><path d="M100 110 v4 M100 114 q-5 5 -9 1 M100 114 q5 5 9 1" fill="none" stroke="#3a2410" strokeWidth="2.200" strokeLinecap="round" />
        <g className="ms-eye" style={{ transformOrigin: "100px 96px" }}><Bead x={81} y={96} r={6} /><Bead x={119} y={96} r={6} /></g>
        <g className="ms-hat" style={{ transformOrigin: "100px 62px" }}>
          <path filter="url(#felt)" fill="#1f7a5a" d="M66 62 Q82 26 104 8 Q114 0 122 10 Q126 18 120 24 Q116 18 110 22 Q118 44 134 62Z" />
          <ellipse filter="url(#felt)" cx="100" cy="62" rx="48" ry="10" fill="#1a6a4e" />
          <path d="M58 60 Q100 74 142 60" fill="none" stroke="#e9e2c4" strokeWidth="1.800" strokeDasharray="4 4" strokeLinecap="round" />
          <rect x="92" y="32" width="16" height="15" rx="2" transform="rotate(-10 100 39)" fill="#e0a93b" />
        </g>
      </g>
    </svg>
  );
}

const CODE = [
  { n: "Fiole", d: "La potion vivante : verre transparent, liquide vert qui luit et clapote, bulles qui montent, bouchon de liège en chapeau, et elle fait coucou.", C: Fiole },
  { n: "Champi", d: "Le petit esprit de mousse sous son chapeau de champignon, avec une lanterne qui vacille.", C: Champi },
  { n: "Coffre", d: "Le bébé coffre au trésor : son couvercle fait la bouche et s'entrouvre, un objet doré rebondit dessus.", C: Coffre },
  { n: "Le marchand", d: "L'ourson de mousse : chapeau de sorcier à sa taille, sac à dos trop grand, marchandises qui se balancent.", C: Marchand },
];
const HOP_ITEMS = [[3089, 3031, 3157], [3153, 3078, 3071], [6672, 3065, 3742], [3135, 3036, 3072]];

// Generated illustrations (previews, 200px): concept art to pick a direction, to be redrawn or regenerated in full size once chosen.
const GEN = [
  { n: "Fiole", f: "fiole", d: "Une petite potion vivante : fiole ronde, liquide vert qui luit, bouchon de liège en guise de chapeau." },
  { n: "Le marchand", f: "marchand", d: "Un ourson de mousse en peluche, chapeau de sorcier à sa taille, et un sac à dos énorme plein de babioles à vendre." },
  { n: "Coffre", f: "coffre", d: "Un bébé coffre au trésor : son couvercle fait la bouche, un objet doré posé dessus." },
  { n: "Champi", f: "champi", d: "Un petit esprit de mousse coiffé d'un chapeau de champignon, qui porte une lanterne." },
];

const LIST = [
  { n: "1 · Mousse", d: "La piste doudou, dans l'esprit des dots : une peluche bosselée vert-jaune, deux perles pour les yeux, pas de bouche, et l'étiquette cousue de la marque.", C: Mousse },
  { n: "2 · Le sorcier", d: "Le marchand, presque tout en chapeau : feutrine vert émeraude, coutures apparentes, rapiéçage doré, yeux mi-clos, une potion à vendre.", C: Sorcier },
  { n: "3 · Lueur", d: "Un feu follet translucide qui luit, un seul grand œil, pas de corps. Le plus étrange, le plus « boutique magique ».", C: Lueur },
];

const Cards = ({ l }: { l: { n: string; d: string; C: () => React.JSX.Element }[] }) => (
  <div className="ms-grid">
    {l.map(({ n, d, C }) => (
      <section key={n} className="ms-card">
        <div className="ms-big"><C /></div>
        <div className="ms-small"><C /><C /></div>
        <h2>{n}</h2>
        <p>{d}</p>
      </section>
    ))}
  </div>
);

/** Mascot directions to compare. Top: the current round, drawn in code so it can move, hopping across item bubbles. Below: the generated references and the earlier sketches. */
export default function Mascottes() {
  return (
    <main className="ms-page">
      <Defs />
      <h1>Pistes de mascotte</h1>
      <h3>Elle saute de bulle en bulle</h3>
      <div className="ms-hop-row">
        {CODE.map(({ n, C }, i) => (
          <div key={n} className="ms-hopper" style={{ animationDelay: `${-i * 1.7}s` } as React.CSSProperties}>
            <div className="ms-hx" style={{ animationDelay: `${-i * 1.7}s` }}><div className="ms-hy" style={{ animationDelay: `${-i * 1.7}s` }}><C /></div></div>
            {HOP_ITEMS[i].map((id) => (
              // eslint-disable-next-line @next/next/no-img-element
              <span key={id} className="orb"><img src={`/items-hd/${id}.webp`} alt="" width={72} height={72} /></span>
            ))}
          </div>
        ))}
      </div>
      <h3>Nouveaux jets, dessinés en code</h3>
      <Cards l={CODE} />
      <h3>Les mêmes idées en image générée (référence)</h3>
      <div className="ms-grid">
        {GEN.map(({ n, d, f }) => (
          <section key={n} className="ms-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ms-gen" src={`/mascots/${f}.png`} alt={n} width={200} height={200} />
            <h2>{n}</h2>
            <p>{d}</p>
          </section>
        ))}
      </div>
      <h3>Jets précédents</h3>
      <Cards l={[...NEW, ...LIST]} />
    </main>
  );
}
