// Turns an achievement picture on a white background into a trimmed transparent PNG in public/achievements/.
// Usage: node scripts/achievement-art.mjs <source image> <id>   (id: pentakill, legendary)
import sharp from "sharp";
const [src, id] = process.argv.slice(2);
if (!src || !id) { console.error("usage: node scripts/achievement-art.mjs <image> <id>"); process.exit(1); }
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  // Distance to white: pure white is fully transparent, a soft ramp keeps the edges smooth.
  const w = Math.min(data[i], data[i + 1], data[i + 2]);
  if (w > 235) data[i + 3] = Math.round(255 * Math.max(0, (255 - w) / 20));
}
await sharp(data, { raw: info }).trim().resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(`public/achievements/${id}.png`);
console.log(`public/achievements/${id}.png`);
