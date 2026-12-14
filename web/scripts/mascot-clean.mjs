// Prepares a generated mascot picture for the site: removes stray specks not attached to the subject,
// trims, pads to a square, and writes <name>.webp plus a 256 px <name>-256.webp.
// usage (from web/): node scripts/mascot-clean.mjs <picture> public/mascot/<name>.webp
import sharp from "sharp";
const [inp, out] = process.argv.slice(2);
const { data, info } = await sharp(inp).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, keep = new Uint8Array(W * H), st = [(H >> 1) * W + (W >> 1)];
keep[st[0]] = 1;
while (st.length) { const p = st.pop(), x = p % W, y = (p / W) | 0;
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const q = ny * W + nx; if (!keep[q] && data[q * 4 + 3] > 24) { keep[q] = 1; st.push(q); } } }
let cut = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
for (let p = 0; p < W * H; p++) { if (!keep[p]) { if (data[p * 4 + 3]) cut++; data[p * 4 + 3] = 0; } else { const x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
const w = x1 - x0 + 1, h = y1 - y0 + 1, side = Math.max(w, h) + 16;
const body = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: w, height: h }).png().toBuffer();
await sharp({ create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: body, left: (side - w) >> 1, top: (side - h) >> 1 }]).webp({ quality: 92, alphaQuality: 100 }).toFile(out);
await sharp(out).resize(256, 256).webp({ quality: 90, alphaQuality: 100 }).toFile(out.replace(/\.webp$/, "-256.webp"));
console.log(out.split("/").pop(), "removed", cut, "box", w, "x", h, "→", side);
