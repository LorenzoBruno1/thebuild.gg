/** One axis of the radar: `score` 0..1, where 0.5 is the average of the player's role. */
export type RadarAxis = { label: string; value: string; score: number; help: string };

/**
 * The player's "play signature": a hexagon over six axes, each scored against the average of their role
 * (the dashed ring). Plain SVG, rendered on the server.
 */
export function PlayRadar({ axes, avgLabel, size = 236 }: { axes: RadarAxis[]; avgLabel: string; size?: number }) {
  const c = size / 2, R = size / 2 - 46, n = axes.length;
  const at = (i: number, r: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r] as const;
  };
  const ring = (k: number) => axes.map((_, i) => at(i, R * k).map((x) => x.toFixed(1)).join(",")).join(" ");
  const pts = axes.map((x, i) => at(i, R * Math.max(0.08, Math.min(1, x.score))));
  const shape = pts.map((p) => p.map((x) => x.toFixed(1)).join(",")).join(" ");
  return (
    <figure style={{ margin: 0 }}>
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" role="img" aria-label={axes.map((x) => `${x.label} ${x.value}`).join(", ")} style={{ display: "block", maxWidth: size, margin: "0 auto", overflow: "visible" }}>
      <defs>
        <radialGradient id="radar-fill" cx="50%" cy="50%" r="60%">
          <stop offset="0" stopColor="#ffd56a" stopOpacity="0.15" />
          <stop offset="1" stopColor="#ffd56a" stopOpacity="0.42" />
        </radialGradient>
      </defs>
      {/* Grid: three faint rings and the spokes; the dashed ring is the role average. */}
      {[0.25, 0.75, 1].map((k) => <polygon key={k} points={ring(k)} fill="none" stroke="rgb(255 255 255 / 0.07)" />)}
      <polygon points={ring(0.5)} fill="rgb(255 255 255 / 0.025)" stroke="rgb(255 255 255 / 0.32)" strokeDasharray="3 4" />
      {axes.map((_, i) => { const [x, y] = at(i, R); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="rgb(255 255 255 / 0.06)" />; })}
      {/* The player. */}
      <polygon points={shape} fill="url(#radar-fill)" stroke="#ffcf5a" strokeWidth="2" strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 8px rgb(255 196 61 / 0.45))" }} />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.2" fill={axes[i].score >= 0.5 ? "#ffe08a" : "#e8877c"} stroke="#141917" strokeWidth="1.5" />)}
      {/* Labels outside the hexagon: name, then the value (gold above the role average). */}
      {axes.map((x, i) => {
        const [lx, ly] = at(i, R + 24);
        const anchor = Math.abs(lx - c) < 4 ? "middle" : lx > c ? "start" : "end";
        const dx = anchor === "start" ? -8 : anchor === "end" ? 8 : 0;
        return (
          <g key={i}>
            <title>{x.help}</title>
            <text x={lx + dx} y={ly - 2} textAnchor={anchor} fontSize="10" fontWeight="700" fill="rgb(255 255 255 / 0.55)" style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>{x.label}</text>
            <text x={lx + dx} y={ly + 11} textAnchor={anchor} fontSize="12.5" fontWeight="800" fill={x.score >= 0.5 ? "#ffd56a" : "#f2f5f1"}>{x.value}</text>
          </g>
        );
      })}
    </svg>
    <figcaption style={{ marginTop: 6, textAlign: "center", fontSize: 10, color: "rgb(255 255 255 / 0.4)" }}>┄ {avgLabel}</figcaption>
    </figure>
  );
}
