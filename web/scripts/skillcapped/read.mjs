// Reads the tier list frames of one video: every grid cell is matched against the official champion
// squares on every frame that shows the list, and the answer most frames agree on is kept.
import fs from "node:fs"; import path from "node:path"; import sharp from "sharp";
const [iconDir, frDir, outFile, ...specs] = process.argv.slice(2); // spec: role:from-to
const N = 20, CELL = 68, IN = 54;
const norm = (b) => { const v = Float32Array.from(b); let m = 0; for (const x of v) m += x; m /= v.length; let s = 0; for (let i = 0; i < v.length; i++) { v[i] -= m; s += v[i] * v[i]; } s = Math.sqrt(s) || 1; for (let i = 0; i < v.length; i++) v[i] /= s; return v; };
const icons = [];
for (const f of fs.readdirSync(iconDir)) { const meta = await sharp(path.join(iconDir, f)).metadata(); const k = Math.round(meta.width * (1 - IN / CELL) / 2); icons.push({ id: f.replace(/\.\w+$/, ""), v: norm(await sharp(path.join(iconDir, f)).extract({ left: k, top: k, width: meta.width - 2 * k, height: meta.height - 2 * k }).resize(N, N, { fit: "fill" }).removeAlpha().raw().toBuffer()) }); }
const ROWS = { S: [149, 233], A: [381, 465], B: [615, 699], C: [848, 932] };
const all = fs.readdirSync(frDir).map((f) => +f.slice(1, -4)).sort((a, b) => a - b);
const FIX = { "TOP|B|0|10": "Jax", "JUNGLE|S|1|4": "Kayn", "JUNGLE|S|1|6": "Shyvana", "JUNGLE|A|0|6": "Kayn", "JUNGLE|B|0|0": "Shaco", "JUNGLE|B|0|4": "Jax", "MIDDLE|A|0|1": "Leblanc", "MIDDLE|B|1|2": "Viktor", "BOTTOM|S|1|6": "Viktor", "UTILITY|S|0|6": "Sona", "UTILITY|S|0|10": "Velkoz", "UTILITY|B|0|1": "Leblanc", "UTILITY|B|0|5": "Shaco" };
const out = {};
for (const spec of specs) {
  const [role, range] = spec.split(":"); const [from, to] = range.split("-").map(Number);
  const frames = [];
  for (const t of all.filter((t) => t >= from && t <= to)) {
    const { data, info } = await sharp(path.join(frDir, `f${t}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const px = (x, y) => { const i = (y * info.width + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
    const [r, g, b] = px(800, 150), d = px(1820, 950), e = px(1820, 700);
    if (r > 190 && g > 150 && b < 110 && Math.max(...d) < 60 && Math.max(...e) < 60) frames.push({ t, data, info });
  }
  out[role] = {}; let weak = [];
  for (const [tier, ys] of Object.entries(ROWS)) { out[role][tier] = [];
    for (const cy of ys) for (let k = 0; k < 12; k++) { const cx = 924 + 81 * k; const votes = new Map(); let empty = 0, up = 0, down = 0, seen = 0;
      for (const fr of frames) { const { data, info } = fr;
        let mn = 255, mx = 0; for (let y = cy - 20; y <= cy + 20; y += 4) for (let x = cx - 20; x <= cx + 20; x += 4) { const p = data[(y * info.width + x) * 3 + 1]; mn = Math.min(mn, p); mx = Math.max(mx, p); }
        if (mx - mn < 18) { empty++; continue; }
        const buf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).extract({ left: cx - IN / 2, top: cy - IN / 2, width: IN, height: IN }).resize(N, N, { fit: "fill" }).raw().toBuffer();
        const v = norm(buf); let b1 = ["", -1];
        for (const ic of icons) { let d = 0; for (let i = 0; i < v.length; i++) d += v[i] * ic.v[i]; if (d > b1[1]) b1 = [ic.id, d]; }
        const fix = FIX[`${role}|${tier}|${ys.indexOf(cy)}|${k}`]; if (fix) b1 = [fix, 1]; else if (b1[1] < 0.6) continue; // a zoomed neighbour covers the cell on this frame
        seen++; const o = votes.get(b1[0]) ?? { n: 0, s: 0 }; o.n++; o.s = Math.max(o.s, b1[1]); votes.set(b1[0], o);
        let gg = 0, rr = 0; for (let y = cy - 44; y <= cy - 36; y++) for (let x = cx + 24; x <= cx + 44; x++) { const i = (y * info.width + x) * 3, R = data[i], G = data[i + 1], B = data[i + 2]; if (G > 120 && R < 115 && G - R > 40 && G - B > 40) gg++; if (R > 110 && G < 75 && B < 85 && R - G > 60) rr++; }
        if (gg > 20) up++; if (rr > 20) down++;
      }
      if (!votes.size) { if (empty < frames.length * 0.6) weak.push(`${tier} row${ys.indexOf(cy) + 1} col${k + 1}: no clear match (${empty}/${frames.length} empty)`); continue; }
      const [id, o] = [...votes].sort((a, b) => b[1].n - a[1].n)[0];
      const c = { id, move: up > seen / 2 ? "+" : down > seen / 2 ? "-" : "", n: o.n, of: seen, s: +o.s.toFixed(2) };
      if (o.n < seen * 0.8 || seen < 3 || (up && up <= seen / 2) || (down && down <= seen / 2)) weak.push(`${tier} col${k + 1}: ${id} ${o.n}/${seen} votes, up ${up}, down ${down}, others ${[...votes.keys()].slice(0, 4)}`);
      out[role][tier].push(c);
    } }
  console.log(`\n${role}: ${frames.length} list frames (${frames.map((f) => f.t).join(" ")})`);
  for (const [tier, l] of Object.entries(out[role])) console.log(" ", tier, l.length, l.map((c) => c.id + c.move).join(", "));
  if (weak.length) console.log("  CHECK:", weak.join("\n         "));
  out[role]._frames = frames.map((f) => f.t);
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
