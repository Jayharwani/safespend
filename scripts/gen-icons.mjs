/**
 * Makes the app icon, the iOS launch images and the notification badge.
 *
 *   node scripts/gen-icons.mjs
 *
 * The mark is the shape from the app with one piece set aside for a bill.
 * design/icon-shape.png is that shape, drawn by src/shape/stage.js. The small
 * favicon is drawn flat from the same outline. Everything goes to /public.
 */
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { edge, TAU } from "../src/shape/spring.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = (name) => join(root, "public", name);
const art = join(root, "design", "icon-shape.png");
const GROUND = "#DDF5E6"; // the first frame of the app, so nothing changes colour on opening

const box = (w, h, background) => sharp({ create: { width: w, height: h, channels: 4, background } });
const rect = (size, radius) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${GROUND}"/></svg>`);

/** The shape in the middle of a square. `fill` is how much of the width it takes. */
async function icon(name, size, fill, corner = 0) {
  const big = 1024;
  const mark = await sharp(art).resize(Math.round(big * fill), Math.round(big * fill), { fit: "inside" }).toBuffer();
  const full = await box(big, big, "#0000").composite([{ input: rect(big, big * corner) }, { input: mark }]).png().toBuffer();
  await sharp(full).resize(size, size).png().toFile(pub(name));
}

/** Android paints the badge in one colour, so only the outline counts. */
async function badge(name, size) {
  const mark = await sharp(art).resize(1000, 1000, { fit: "contain", background: "#0000" }).png().toBuffer();
  const white = await box(1000, 1000, "#fff").composite([{ input: mark, blend: "dest-in" }]).png().toBuffer();
  await sharp(white).resize(size, size).png().toFile(pub(name));
}

/** Part of the outline, from one angle to another, as a path. */
function part(from, to, out) {
  const mid = (from + to) / 2;
  const at = (x, y) => `${(256 + x + Math.cos(mid) * out).toFixed(1)} ${(266 - y - Math.sin(mid) * out).toFixed(1)}`;
  const points = Array.from({ length: 91 }, (_, i) => {
    const a = from + ((to - from) * i) / 90;
    const r = edge(a, [1, 0, 0]) * 1.12;
    return at(Math.cos(a) * r, Math.sin(a) * r);
  });
  return `M${at(0, 0)}L${points.join("L")}Z`;
}
const [a, b] = [0.0, TAU * 0.24];
const line = (color, d) => `<path d="${d}" fill="${color}" stroke="${color}" stroke-width="14" stroke-linejoin="round"/>`;
writeFileSync(
  pub("favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${GROUND}"/>${line("#00613f", part(b, a + TAU, 0))}${line("#7BD9A9", part(a, b, 46))}</svg>`
);

await Promise.all([
  icon("pwa-192.png", 192, 0.78, 0.22),
  icon("pwa-512.png", 512, 0.78, 0.22),
  icon("favicon-48.png", 48, 0.86, 0.22),
  icon("apple-touch-icon.png", 180, 0.76),
  icon("maskable-512.png", 512, 0.6), // Android may crop this one to a circle
  badge("badge-96.png", 96),
  ...[[1290, 2796], [1179, 2556], [1284, 2778], [1170, 2532], [1125, 2436], [1242, 2208], [828, 1792], [750, 1334]].map(([w, h]) =>
    box(w, h, GROUND).png({ palette: true }).toFile(pub(`apple-splash-${w}-${h}.png`))
  ),
]);
console.log("Icons written to public/");
