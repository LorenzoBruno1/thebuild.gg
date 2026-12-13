/**
 * The home page's mascot: a small leaf-eared creature sitting with its eyes shut in a smile, redrawn in SVG from the
 * illustration Emma chose so it can move. Idle: it breathes, its tail sways, an ear twitches, the sprout on its head
 * bobs. `cast`: it nods and the sprout flicks, at the moment the build changes. `spark`: a few glints leave the sprout
 * (kept for when a single item changes).
 */
export function Sprig({ cast = false, spark = false }: { cast?: boolean; spark?: boolean }) {
  const D = "#46694b", M = "#7fa456", L = "#bcd472", C = "#f8eed4", K = "#22331f";
  const leaf = (r: number, s: number, f: string) => <path key={r} d="M0 0 C11 8 13 27 0 42 C-13 27 -11 8 0 0Z" transform={`translate(152 148) rotate(${r}) scale(${s})`} fill={f} />;
  return (
    <svg viewBox="0 0 240 226" className={`sg${cast ? " sg-cast" : ""}${spark ? " sg-spark" : ""}`} aria-hidden>
      {/* tail */}
      <g className="sg-tail">
        <path d="M114 202 C82 224 28 216 26 178 C24 150 50 137 72 146 C52 151 44 167 52 183 C61 199 90 201 114 202Z" fill={L} />
        <path d="M27 180 C17 171 18 157 23 150 C26 161 31 169 38 172Z" fill={L} />
        <path d="M110 206 C85 216 58 207 56 186 C54 170 68 160 85 164 C101 168 108 187 110 206Z" fill={D} />
        <path d="M97 197 C81 201 66 193 66 180 C66 172 74 166 85 168 C77 177 81 191 97 197Z" fill={M} />
      </g>
      <g className="sg-body">
        {/* seated body, chest and paws */}
        <path d="M128 150 C112 170 108 198 118 214 L186 214 C193 196 189 168 176 150Z" fill={D} />
        <ellipse cx="127" cy="207" rx="17" ry="12" fill={C} />
        <path d="M150 158 C140 180 142 204 150 214 L171 214 C173 196 171 176 164 158Z" fill={C} />
        <ellipse cx="149" cy="212" rx="14" ry="9" fill={C} /><ellipse cx="173" cy="213" rx="11" ry="8" fill={C} />
        <path d="M158 206v8M165 207v7" stroke="#e3d6b2" strokeWidth="1.600" strokeLinecap="round" />
        {/* leaf collar */}
        {[[64, 0.86, M], [-58, 0.8, M], [30, 1, L], [-24, 0.95, L], [3, 1.05, "#cfe389"]].map(([r, s, f]) => leaf(r as number, s as number, f as string))}
        <g className="sg-head">
          {/* left ear, swept back, and the tuft above it */}
          <g className="sg-ear">
            <path d="M126 120 C96 128 50 113 10 86 C50 73 100 77 134 96Z" fill={D} />
            <path d="M10 86 C40 97 72 121 114 125 C100 104 60 88 10 86Z" fill={L} />
          </g>
          <path d="M98 86 C87 77 78 62 80 52 C93 57 105 70 112 88Z" fill="#a9c765" />
          {/* right ear, upright */}
          <path d="M166 84 C164 50 175 22 196 10 C214 30 222 62 214 94Z" fill={D} />
          <path d="M196 10 C223 27 237 61 226 100 C222 71 214 41 196 10Z" fill={L} />
          {/* the sprout */}
          <g className="sg-sprout">
            <path d="M191 30 C177 3 141 3 128 22" fill="none" stroke={D} strokeWidth="3.200" strokeLinecap="round" />
            <path d="M129 19 C112 24 99 45 104 60 C121 55 134 38 129 19Z" fill={L} />
            <path d="M127 24 C118 33 110 45 106 57" fill="none" stroke="#9fc05a" strokeWidth="1.500" strokeLinecap="round" />
            <g className="sg-glint" fill="#fff4b8"><path d="M96 30l2.200 5 5 2.200 -5 2.200 -2.200 5 -2.200 -5 -5 -2.200 5 -2.200z" /><circle cx="86" cy="52" r="2.200" /><circle cx="112" cy="12" r="1.800" /></g>
          </g>
          {/* head, face, cheek tuft */}
          <path d="M118 112 C122 84 150 72 176 74 C204 76 224 92 222 116 C233 122 233 131 222 135 C214 150 190 157 168 155 C150 157 134 151 128 141 C119 141 112 132 118 124Z" fill={D} />
          <path d="M222 114 C233 117 237 128 230 137 C224 132 220 124 222 114Z" fill={L} />
          <path d="M134 122 C140 104 160 98 172 107 C177 96 200 96 212 110 C220 124 212 142 196 148 C180 154 152 152 140 142 C134 136 132 128 134 122Z" fill={C} />
          <path d="M177 80 C183 88 183 97 177 105 C171 97 171 88 177 80Z" fill={L} />
          <path d="M146 127 Q158 112 170 127" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" />
          <path d="M190 123 Q198 112 206 123" fill="none" stroke={K} strokeWidth="4.600" strokeLinecap="round" />
          <path d="M177 134 q4.500 3.500 9 0" fill="none" stroke={K} strokeWidth="2.400" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
