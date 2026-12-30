/**
 * Generate the PWA icon + iOS splash set from a single source.
 *
 * Source of truth: scripts/icon-source.svg (1024×1024, optional).
 * Replace that file with the real 1024 brand icon and re-run:
 *   node scripts/gen-icons.mjs
 *
 * Produces into /public:
 *   pwa-192.png, pwa-512.png, maskable-512.png, apple-touch-icon.png,
 *   favicon.svg, favicon-48.png, and apple-splash-*.png (iOS startup images).
 */
import sharp from "sharp";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const pub = join(root, "public");
if (!existsSync(pub)) mkdirSync(pub, { recursive: true });

const SKY = `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0E43A3"/><stop offset=".42" stop-color="#1D63CC"/>
    <stop offset=".8" stop-color="#5A9DEE"/><stop offset="1" stop-color="#8DBEF6"/>
  </linearGradient>`;

// The mark: a loose stack of gold with one more coin dropping in above it.
// The gap between them is the headroom.
function stack(scale = 1) {
  const rx = 226, ry = 68, h = 62;
  const coin = (cx, y, turn = 0) => {
    const reeds = [-0.82, -0.6, -0.34, -0.06, 0.22, 0.49, 0.72, 0.9]
      .map((k) => {
        const x = cx + rx * k, dip = ry * Math.sqrt(1 - k * k);
        return `M${x} ${y + dip + 12} v${h - 22}`;
      })
      .join(" ");
    return `<g transform="rotate(${turn} ${cx} ${y})">
    <path d="M${cx - rx} ${y} v${h} a${rx} ${ry} 0 0 0 ${2 * rx} 0 v-${h} z" fill="url(#edge)"/>
    <path d="${reeds}" stroke="#A86406" stroke-opacity=".5" stroke-width="9" stroke-linecap="round" fill="none"/>
    <ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#face)"/>
    <ellipse cx="${cx}" cy="${y}" rx="${rx - 40}" ry="${ry - 15}" fill="none" stroke="#D98E12" stroke-width="10"/></g>`;
  };
  const coins = [coin(500, 742), coin(530, 664), coin(498, 586), coin(560, 322, -17)];
  return `<g transform="translate(512 512) scale(${scale}) translate(-512 -540)">${coins.join("")}</g>`;
}
const DEFS = `<defs>${SKY}
  <linearGradient id="edge" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#E39A14"/><stop offset=".28" stop-color="#FFD777"/>
    <stop offset=".6" stop-color="#EFA41C"/><stop offset="1" stop-color="#B8700A"/>
  </linearGradient>
  <linearGradient id="face" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FFEBB4"/><stop offset="1" stop-color="#FFBE3D"/>
  </linearGradient></defs>`;
const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${DEFS}${body}</svg>`;

const roundedSquare = svg(`<rect x="64" y="64" width="896" height="896" rx="220" fill="url(#sky)"/>${stack(0.94)}`);
const fullBleed = svg(`<rect width="1024" height="1024" fill="url(#sky)"/>${stack(1)}`);
// Maskable: full bleed, mark shrunk into the ~80% safe zone.
const maskable = svg(`<rect width="1024" height="1024" fill="url(#sky)"/>${stack(0.8)}`);

// Prefer a user-provided source if present.
const sourcePath = join(__dirname, "icon-source.svg");
const sourceSquare = existsSync(sourcePath) ? readFileSync(sourcePath) : Buffer.from(roundedSquare);

writeFileSync(join(pub, "favicon.svg"), Buffer.from(roundedSquare));

async function png(svgOrBuf, size, out) {
  const input = Buffer.isBuffer(svgOrBuf) ? svgOrBuf : Buffer.from(svgOrBuf);
  await sharp(input, { density: 384 }).resize(size, size, { fit: "cover" }).png().toFile(join(pub, out));
  console.log("  ✓", out, `${size}×${size}`);
}

// iOS launch image: the same sky and coin as the loader in index.html, so the
// app appears to be already open.
async function splash(w, h) {
  const px = w / 390;
  const y = h * 0.72 - 69 * px;
  const image = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0E43A3"/><stop offset=".26" stop-color="#1D63CC"/><stop offset=".40" stop-color="#1D63CC"/>
      <stop offset=".53" stop-color="#5A9DEE"/><stop offset=".63" stop-color="#B4D6F8"/><stop offset=".71" stop-color="#EEF5FC"/>
      <stop offset=".78" stop-color="#fff"/></linearGradient>
      <linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE9AE"/>
      <stop offset=".55" stop-color="#FFBE42"/><stop offset="1" stop-color="#EE9E16"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#s)"/>
    <ellipse cx="${w / 2}" cy="${h * 0.72 - 4.5 * px}" rx="${30 * px}" ry="${4.5 * px}" fill="#0E2046" opacity=".22"/>
    <circle cx="${w / 2}" cy="${y}" r="${44 * px}" fill="#FFC54F"/>
    <circle cx="${w / 2}" cy="${y}" r="${36 * px}" fill="url(#c)" stroke="#C9820E" stroke-width="${2 * px}"/>
  </svg>`;
  await sharp(Buffer.from(image)).png({ palette: true, quality: 90 }).toFile(join(pub, `apple-splash-${w}-${h}.png`));
  console.log("  \u2713", `apple-splash-${w}-${h}.png`);
}

const SPLASHES = [
  [1290, 2796], [1179, 2556], [1284, 2778], [1170, 2532],
  [1125, 2436], [1242, 2208], [828, 1792], [750, 1334],
];

console.log("Icons:");
await png(sourceSquare, 192, "pwa-192.png");
await png(sourceSquare, 512, "pwa-512.png");
await png(maskable, 512, "maskable-512.png");
await png(fullBleed, 180, "apple-touch-icon.png");
await png(roundedSquare, 48, "favicon-48.png");
console.log("Splash:");
await Promise.all(SPLASHES.map(([w, h]) => splash(w, h)));
console.log("Done.");
