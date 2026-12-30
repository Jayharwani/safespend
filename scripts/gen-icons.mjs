/**
 * Draws the app icon, the iOS launch images and the notification badge.
 *
 *   node scripts/gen-icons.mjs
 *
 * The mark is the app itself: three plates, green on top, tilted the way they
 * are in the intro. Everything is written to /public.
 */
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pub = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
mkdirSync(pub, { recursive: true });

// The same turn as .deck.iso: rotateX(54deg) rotateZ(-36deg), seen flat on.
const rad = (d) => (d * Math.PI) / 180;
const [cz, sz, cx, sx] = [Math.cos(rad(-36)), Math.sin(rad(-36)), Math.cos(rad(54)), Math.sin(rad(54))];
const TURN = [cz, sz * cx, -sz, cz * cx].map((n) => n.toFixed(4)).join(" ");

const W = 560;
const H = 470;
const THICK = 46;
const GAP = 168;

const PLATES = [
  { face: "#FFFFFF", side: "#A9C6B7" },
  { face: "#A6DBBD", side: "#5FA982" },
  { face: "url(#top)", side: "#06402B" },
];

function plate({ face, side }, z) {
  const rect = (dz, fill) =>
    `<g transform="translate(0 ${(-dz * sx).toFixed(2)}) matrix(${TURN} 0 0)"><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="104" fill="${fill}"/></g>`;
  const edge = Array.from({ length: THICK / 2 }, (_, i) => rect(z - THICK + i * 2, side)).join("");
  return edge + rect(z, face);
}

/** Three plates, centred on 0,0. */
const mark = (plates = PLATES) => plates.map((p, i) => plate(p, (i - 1) * GAP + THICK / 2)).join("");

const DEFS = `<defs>
  <linearGradient id="top" x1=".7" y1="0" x2=".3" y2="1">
    <stop offset="0" stop-color="#12965F"/><stop offset=".5" stop-color="#0A6844"/><stop offset="1" stop-color="#084F35"/>
  </linearGradient>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#E4F3EA"/><stop offset="1" stop-color="#CDEBD8"/>
  </linearGradient>
</defs>`;
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${DEFS}${body}</svg>`;
const at = (x, y, scale, body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const icon = (scale, radius = 0, inset = 0) =>
  svg(1024, 1024, `<rect x="${inset}" y="${inset}" width="${1024 - 2 * inset}" height="${1024 - 2 * inset}" rx="${radius}" fill="url(#bg)"/>${at(512, 512, scale, mark())}`);

const rounded = icon(0.96, 220, 40);
const square = icon(0.98);
// Android may crop this one to a circle, so the mark stays well inside.
const maskable = icon(0.76);
// Android paints badges in one colour, so the gaps are cut right through.
const flat = (i, down, fill) => plate({ face: fill, side: "none" }, (i - 1) * 190 - down);
const cut = [0, 1, 2].map((i) => (i ? flat(i, 92, "#000") : "") + flat(i, 0, "#fff")).join("");
const badge = svg(1024, 1024, `<mask id="m">${at(512, 512, 1.22, cut)}</mask><rect width="1024" height="1024" fill="#fff" mask="url(#m)"/>`);

const png = (source, size, name) =>
  sharp(Buffer.from(source), { density: 72 }).resize(size, size).png().toFile(join(pub, name));
const launch = (w, h) =>
  sharp(Buffer.from(svg(w, h, `<rect width="${w}" height="${h}" fill="#EEF6F1"/>${at(w / 2, h / 2, w / 2600, mark())}`)))
    .png({ palette: true, quality: 90 })
    .toFile(join(pub, `apple-splash-${w}-${h}.png`));

writeFileSync(join(pub, "favicon.svg"), rounded);
await Promise.all([
  png(rounded, 192, "pwa-192.png"),
  png(rounded, 512, "pwa-512.png"),
  png(maskable, 512, "maskable-512.png"),
  png(square, 180, "apple-touch-icon.png"),
  png(rounded, 48, "favicon-48.png"),
  png(badge, 96, "badge-96.png"),
  ...[[1290, 2796], [1179, 2556], [1284, 2778], [1170, 2532], [1125, 2436], [1242, 2208], [828, 1792], [750, 1334]].map(
    ([w, h]) => launch(w, h)
  ),
]);
console.log("Icons written to", pub);
