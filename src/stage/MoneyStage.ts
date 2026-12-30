/**
 * The 3D world behind every screen: a sky, and your money standing in it.
 *
 * Gold coins are yours to spend, silver coins are already owed to bills, and
 * both are stacked to scale. Plain three.js (no React inside) so the render
 * loop never touches the component tree. Loaded lazily; see stage.ts.
 */
import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RedFormat,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MATERIAL_ICONS, type IconName } from "../lib/materialIcons";
import { CHART_PPU, fitScale } from "./layout";
import type { Column, ColumnOptions, StagePoint, ViewName, Weather } from "./types";

const R = 0.5; // coin radius
const T = 0.15; // coin thickness
const MAX_COINS = 120;
const MAX_COLUMNS = 24;
const FOV = 24; // long lens: coins read as product photography, not a game

/** ppu = screen pixels per world unit at a 390px wide phone. */
const VIEWS: Record<ViewName, { ppu: number; pitch: number; yaw: number }> = {
  intro: { ppu: 82, pitch: 9, yaw: -34 },
  welcome: { ppu: 90, pitch: 15, yaw: -20 },
  setup: { ppu: 52, pitch: 20, yaw: -12 },
  home: { ppu: 68, pitch: 17, yaw: -15 },
  plan: { ppu: 52, pitch: 72, yaw: -6 },
  menu: { ppu: 60, pitch: 5, yaw: 24 },
  insights: { ppu: CHART_PPU, pitch: 11, yaw: 0 },
  payday: { ppu: 80, pitch: 12, yaw: -24 },
};

interface SkyPalette {
  stops: [string, string, string, string, string];
  cloudLit: string;
  cloudShade: string;
  cover: number; // lower = more cloud
  key: string;
  keyPower: number;
}

export const SKIES: Record<Weather, SkyPalette> = {
  clear: {
    stops: ["#0E43A3", "#1D63CC", "#5A9DEE", "#B4D6F8", "#EEF5FC"],
    cloudLit: "#FFFFFF",
    cloudShade: "#A9CBF3",
    cover: 0.5,
    key: "#FFF3DC",
    keyPower: 3.2,
  },
  dusk: {
    stops: ["#142D63", "#3A5290", "#D98F62", "#FBC584", "#FFF1DE"],
    cloudLit: "#FFE3BE",
    cloudShade: "#C47A63",
    cover: 0.44,
    key: "#FFC98A",
    keyPower: 3.4,
  },
  storm: {
    stops: ["#223048", "#3A4B66", "#7083A0", "#B7C3D0", "#ECF0F4"],
    cloudLit: "#D9E0E8",
    cloudShade: "#5F7089",
    cover: 0.34,
    key: "#DCE7F5",
    keyPower: 2.2,
  },
};

const GOLD = new Color("#FFBE3D");
const SILVER = new Color("#EEF1F6");

type TweenKind = "drop" | "arc" | "slide" | "leave" | "hop" | "rain";
interface Tween {
  kind: TweenKind;
  start: number;
  dur: number;
  from: Vector3;
  to: Vector3;
  turns: number;
  tintFrom: number;
  tintTo: number;
}
interface Coin {
  col: string;
  level: number;
  pos: Vector3;
  tilt: number;
  axis: number;
  spin: number;
  tint: number; // 0 gold, 1 silver
  scale: number;
  tween: Tween | null;
  leaving: boolean;
}

/** Critically damped spring: smooth to interrupt, never overshoots. */
class Glide {
  v = 0;
  constructor(public x: number, public to = x, private readonly speed = 5.2) {}
  step(dt: number) {
    const w = this.speed;
    const a = this.x - this.to;
    const b = this.v + w * a;
    const e = Math.exp(-w * dt);
    this.x = this.to + (a + b * dt) * e;
    this.v = (b - w * (a + b * dt)) * e;
    return Math.abs(this.x - this.to) + Math.abs(this.v) > 0.002;
  }
  jump(x = this.to) {
    this.x = this.to = x;
    this.v = 0;
  }
}

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ------------------------------------------------------------------ geometry */

function coinGeometry(): BufferGeometry {
  const h = T / 2;
  const seg = 56;
  const lathe = (pts: [number, number][]) =>
    new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg);

  // Raised rim, recessed field. Built from the outside in so normals face out.
  const top = lathe([
    [R, h - 0.018],
    [R * 0.985, h - 0.004],
    [R * 0.95, h],
    [R * 0.87, h],
    [R * 0.84, h - 0.02],
    [0.0001, h - 0.02],
  ]);
  const bottom = lathe([
    [0.0001, -h + 0.02],
    [R * 0.84, -h + 0.02],
    [R * 0.87, -h],
    [R * 0.95, -h],
    [R * 0.985, -h + 0.004],
    [R, -h + 0.018],
  ]);
  for (const g of [top, bottom]) {
    const p = g.getAttribute("position");
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / (2 * R) + 0.5;
      uv[i * 2 + 1] = -p.getZ(i) / (2 * R) + 0.5;
    }
    g.setAttribute("uv", new BufferAttribute(uv, 2));
  }
  const side = lathe([
    [R, -h + 0.018],
    [R, h - 0.018],
  ]);
  const faces = mergeGeometries([top, bottom])!;
  return mergeGeometries([faces, side], true)!;
}

/** Currency mark for the coin face, drawn as a height map. */
function faceTextures(symbol: string): { bump: CanvasTexture; map: CanvasTexture } {
  const S = 512;
  const draw = (bg: string, fg: string, dots: string) => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d")!;
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);
    g.fillStyle = dots;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      g.beginPath();
      g.arc(S / 2 + Math.cos(a) * S * 0.375, S / 2 + Math.sin(a) * S * 0.375, 4.4, 0, 7);
      g.fill();
    }
    g.fillStyle = fg;
    g.font = `800 ${S * 0.52}px "Headroom Display", system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(symbol, S / 2, S * 0.53);
    const t = new CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  };
  const bump = draw("#777", "#fff", "#ddd");
  const map = draw("#fff", "#7d7871", "#c4beb4");
  map.colorSpace = SRGBColorSpace;
  return { bump, map };
}

/** The bill's Material icon, struck into the top coin of its stack. */
function iconTexture(name: IconName): CanvasTexture {
  const S = 192;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, S, S);
  g.translate(S * 0.18, S * 0.18);
  g.scale((S * 0.64) / 960, (S * 0.64) / 960);
  g.translate(0, 960);
  g.fillStyle = "#16294F";
  g.fill(new Path2D(MATERIAL_ICONS[name][1]));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function reedTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 1;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 8, 0);
  grad.addColorStop(0, "#000");
  grad.addColorStop(0.5, "#fff");
  grad.addColorStop(1, "#000");
  g.fillStyle = grad;
  g.fillRect(0, 0, 8, 1);
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.repeat.set(72, 1);
  t.anisotropy = 8;
  return t;
}

function blobTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 18, 64, 64, 64);
  r.addColorStop(0, "rgba(14,32,70,.55)");
  r.addColorStop(0.55, "rgba(14,32,70,.2)");
  r.addColorStop(1, "rgba(14,32,70,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

/** Tileable cloud noise, baked once so the sky shader only samples textures. */
function cloudNoise(): DataTexture {
  const S = 256;
  const out = new Uint8Array(S * S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sum = new Float32Array(S * S);
  let amp = 0.5;
  for (let period = 4; period <= 64; period *= 2) {
    const grid = Float32Array.from({ length: period * period }, rnd);
    const cell = S / period;
    for (let y = 0; y < S; y++) {
      const gy = y / cell;
      const y0 = Math.floor(gy);
      const fy = gy - y0;
      const sy = fy * fy * (3 - 2 * fy);
      const r0 = (y0 % period) * period;
      const r1 = ((y0 + 1) % period) * period;
      for (let x = 0; x < S; x++) {
        const gx = x / cell;
        const x0 = Math.floor(gx);
        const fx = gx - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const a = x0 % period;
        const b = (x0 + 1) % period;
        const top = grid[r0 + a] + (grid[r0 + b] - grid[r0 + a]) * sx;
        const bot = grid[r1 + a] + (grid[r1 + b] - grid[r1 + a]) * sx;
        sum[y * S + x] += amp * (top + (bot - top) * sy);
      }
    }
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] = clamp(sum[i], 0, 1) * 255;
  const t = new DataTexture(out, S, S, RedFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const SKY_FRAG = /* glsl */ `
precision highp float;
uniform vec3 s0, s1, s2, s3, s4, lit, shade;
uniform float ground, time, cover;
uniform vec2 res;
uniform sampler2D noise;

vec3 ramp(float t) {
  vec3 c = mix(s0, s1, smoothstep(0.0, 0.36, t));
  c = mix(c, s2, smoothstep(0.54, 0.77, t));
  c = mix(c, s3, smoothstep(0.68, 0.89, t));
  c = mix(c, s4, smoothstep(0.84, 0.99, t));
  return mix(c, vec3(1.0), smoothstep(0.94, 1.08, t));
}
float field(vec2 q) {
  float a = texture2D(noise, q * 0.10 + vec2(time * 0.0030, 0.0)).r;
  float b = texture2D(noise, q * 0.27 - vec2(time * 0.0046, 0.013)).r;
  return a * 0.68 + b * 0.32;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x - res.x * 0.5, res.y - gl_FragCoord.y);
  float t = px.y / ground;
  vec3 col = ramp(t);
  // Clouds sit on a flat layer overhead, so they compress toward the horizon.
  float d = 1.0 / (1.12 - clamp(t, 0.0, 1.0));
  vec2 q = vec2(px.x / ground * d * 1.5, d * 1.35);
  float n = field(q);
  float dens = smoothstep(cover, cover + 0.2, n);
  float light = clamp((n - field(q + vec2(-0.10, -0.16))) * 5.0 + 0.62, 0.0, 1.0);
  float band = smoothstep(0.54, 0.74, t) * (1.0 - smoothstep(0.84, 1.0, t));
  col = mix(col, mix(shade, lit, light), dens * band * 0.82);
  // One step of dither so the long gradient never bands on 8-bit screens.
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(col + (g - 0.5) / 255.0, 1.0);
}`;

/* --------------------------------------------------------------------- stage */

export class MoneyStage {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 220);
  private readonly pmrem: PMREMGenerator;
  private env: WebGLRenderTarget | null = null;
  private readonly key = new DirectionalLight("#fff", 3);
  private readonly sky: ShaderMaterial;
  private readonly coins: InstancedMesh;
  private readonly ghosts: InstancedMesh;
  private readonly blobs: InstancedMesh;
  private readonly faceMat: MeshStandardMaterial;
  private readonly marks = new Map<string, { mesh: Mesh; icon: IconName }>();
  private readonly iconCache = new Map<IconName, CanvasTexture>();
  private readonly markGeo = new CircleGeometry(R * 0.835, 40).rotateX(-Math.PI / 2);

  private pool: Coin[] = [];
  private columns: Column[] = [];
  private xs: number[] = [];
  private weather: Weather = "clear";
  private skyMix = 1;
  private skyFrom: Color[] = [];
  private skyTo: Color[] = [];
  private coverFrom = 0.5;

  private view: ViewName = "intro";
  private readonly cam = {
    ground: new Glide(400),
    ppu: new Glide(60),
    pitch: new Glide(12),
    yaw: new Glide(-20),
    cx: new Glide(0),
  };
  private readonly look = { x: new Glide(0, 0, 4), y: new Glide(0, 0, 4) };
  private drag = new Glide(0, 0, 3.4);
  private scroll = 0;

  private w = 1;
  private h = 1;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private busyUntil = 0;
  private running = false;
  private slow = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly q2 = new Quaternion();
  private readonly s = new Vector3();
  private readonly ax = new Vector3();
  private readonly tmp = new Vector3();
  private readonly tint = new Color();

  onFrame: (() => void) | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly reduced: boolean,
    symbol: string
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.pmrem = new PMREMGenerator(this.renderer);

    // Sky: one full-screen triangle's worth of plane, always drawn first.
    this.sky = new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        ...Object.fromEntries(["s0", "s1", "s2", "s3", "s4", "lit", "shade"].map((k) => [k, { value: new Color() }])),
        ground: { value: 1 },
        time: { value: 0 },
        cover: { value: 0.5 },
        res: { value: new Vector2(1, 1) },
        noise: { value: cloudNoise() },
      },
      vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: SKY_FRAG,
    });
    const backdrop = new Mesh(new PlaneGeometry(2, 2), this.sky);
    backdrop.frustumCulled = false;
    backdrop.renderOrder = -10;
    this.scene.add(backdrop);

    // Coins
    const { bump, map } = faceTextures(symbol);
    this.faceMat = new MeshStandardMaterial({
      metalness: 0.96,
      roughness: 0.3,
      map,
      bumpMap: bump,
      bumpScale: 1.1,
      envMapIntensity: 1.1,
    });
    const sideMat = new MeshStandardMaterial({
      metalness: 0.96,
      roughness: 0.26,
      bumpMap: reedTexture(),
      bumpScale: 0.55,
      envMapIntensity: 1.1,
    });
    const geo = coinGeometry();
    this.coins = new InstancedMesh(geo, [this.faceMat, sideMat], MAX_COINS);
    this.coins.castShadow = this.coins.receiveShadow = true;
    this.coins.frustumCulled = false;
    for (let i = 0; i < MAX_COINS; i++) this.coins.setColorAt(i, GOLD);
    this.coins.count = 0;
    this.scene.add(this.coins);

    // Unfunded coins: the shape of money that isn't there.
    this.ghosts = new InstancedMesh(
      geo,
      new MeshStandardMaterial({ color: "#7E93B4", transparent: true, opacity: 0.38, roughness: 0.4, depthWrite: false }),
      MAX_COINS
    );
    this.ghosts.frustumCulled = false;
    this.ghosts.count = 0;
    this.scene.add(this.ghosts);

    // Ground: only shadows are drawn, so the floor is the page's own white.
    const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ color: "#12305F", opacity: 0.2 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.blobs = new InstancedMesh(
      new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, toneMapped: false }),
      MAX_COLUMNS
    );
    this.blobs.frustumCulled = false;
    this.blobs.count = 0;
    this.scene.add(this.blobs);

    this.key.position.set(-6, 11, 7);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.radius = 5;
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.02;
    const sc = this.key.shadow.camera;
    sc.left = sc.bottom = -6;
    sc.right = sc.top = 6;
    sc.far = 40;
    this.scene.add(this.key, new AmbientLight("#fff", 0.35));

    this.applySky("clear", true);
    this.resize();
  }

  /* ------------------------------------------------------------- public API */

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.wake();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Keep rendering at full rate for a while (interactions, transitions). */
  wake(ms = 1600) {
    this.busyUntil = Math.max(this.busyUntil, performance.now() + ms);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, w > 900 ? 1.5 : 2);
    this.w = w;
    this.h = h;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    (this.sky.uniforms.res.value as Vector2).set(w * this.dpr, h * this.dpr);
    this.applyView(true);
    this.wake(400);
  }

  setSymbol(symbol: string) {
    const { bump, map } = faceTextures(symbol);
    this.faceMat.map?.dispose();
    this.faceMat.bumpMap?.dispose();
    this.faceMat.map = map;
    this.faceMat.bumpMap = bump;
    this.wake();
  }

  /** ground = where the floor meets the screen, in CSS px from the top. */
  setView(view: ViewName, ground: number, instant = false) {
    this.view = view;
    this.cam.ground.to = ground;
    this.applyView(instant || this.reduced);
    this.wake();
  }

  /** Page scroll in px: the ground rides up with the page. */
  setScroll(px: number) {
    this.scroll = Math.max(0, px);
    this.wake(500);
  }

  /** Drag offset in px while a finger is down; 0 releases it back to rest. */
  setDrag(px: number) {
    this.drag.to = px;
    if (px !== 0) this.drag.x += (px - this.drag.x) * 0.5;
    this.wake();
  }

  /** Parallax from the pointer or the phone's tilt, each axis -1..1. */
  setLook(x: number, y: number) {
    this.look.x.to = clamp(x, -1, 1);
    this.look.y.to = clamp(y, -1, 1);
    this.wake(300);
  }

  setWeather(w: Weather, instant = false) {
    if (w === this.weather && !instant) return;
    this.applySky(w, instant || this.reduced);
    this.wake(2200);
  }

  setColumns(next: Column[], opts: ColumnOptions = {}) {
    const now = this.clock;
    const cols = next.filter((c) => c.count + (c.ghost ?? 0) > 0).slice(0, MAX_COLUMNS);
    this.xs = next.map((c) => c.x);
    this.cam.cx.to = this.xs.length ? (Math.min(...this.xs) + Math.max(...this.xs)) / 2 : 0;
    if (this.reduced || opts.instant) this.cam.cx.jump();

    interface Slot { col: Column; level: number }
    const slots: Slot[] = cols.flatMap((col) =>
      Array.from({ length: col.count }, (_, level) => ({ col, level }))
    );
    const live = this.pool.filter((c) => !c.leaving);
    const byPlace = new Map(live.map((c) => [`${c.col}#${c.level}`, c]));
    const used = new Set<Coin>();
    const open: Slot[] = [];

    for (const s of slots) {
      const c = byPlace.get(`${s.col.key}#${s.level}`);
      if (!c) {
        open.push(s);
        continue;
      }
      used.add(c);
      const to = this.place(s.col, s.level);
      const tint = s.col.metal === "gold" ? 0 : 1;
      if (Math.hypot(c.pos.x - to.x, c.pos.z - to.z) > 0.12 || c.tint !== tint || c.tween?.kind === "leave") {
        this.tween(c, "slide", to, now, 0.6, 0, tint);
      }
    }

    const spare = live.filter((c) => !used.has(c)).sort((a, b) => b.level - a.level);
    open.sort((a, b) => a.level - b.level);
    const gap = opts.stagger ?? 0.035;
    open.forEach((s, i) => {
      const to = this.place(s.col, s.level);
      const tint = s.col.metal === "gold" ? 0 : 1;
      const reuse = spare.shift();
      if (reuse) {
        reuse.col = s.col.key;
        reuse.level = s.level;
        this.tween(reuse, "arc", to, now + i * gap, 0.72, 1, tint);
        return;
      }
      if (this.pool.length >= MAX_COINS) return;
      const from = to.clone();
      from.y = (this.cam.ground.to + 120) / this.cam.ppu.to + s.level * T;
      const coin: Coin = {
        col: s.col.key,
        level: s.level,
        pos: from.clone(),
        tilt: 0,
        axis: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.9,
        tint,
        scale: 1,
        tween: null,
        leaving: false,
      };
      this.pool.push(coin);
      this.tween(coin, "drop", to, now + i * gap, 0.62, Math.random() < 0.5 ? 1 : 2, tint);
    });
    spare.forEach((c, i) => {
      c.leaving = true;
      const to = c.pos.clone().add(new Vector3((Math.random() - 0.3) * 3, 5 + Math.random() * 2, 3));
      this.tween(c, "leave", to, now + i * 0.05, 0.75, 2, c.tint);
    });

    this.columns = cols;
    this.applyView(this.reduced || !!opts.instant);
    this.syncGhosts();
    this.syncMarks();
    if (this.reduced || opts.instant) this.settle();
    this.wake(1800 + open.length * gap * 1000);
  }

  /** A ripple of delight up one stack (or all of them). */
  hop(key?: string) {
    if (this.reduced) return;
    for (const c of this.pool) {
      if (c.tween || c.leaving || (key && c.col !== key)) continue;
      this.tween(c, "hop", c.pos, this.clock + c.level * 0.022, 0.5, 0, c.tint);
    }
    this.wake();
  }

  /** Loose gold falling through the foreground, for payday. */
  rain(n = 34) {
    if (this.reduced) return;
    const top = this.cam.ground.to / this.cam.ppu.to + 2;
    const half = this.w / this.cam.ppu.to / 2;
    for (let i = 0; i < n && this.pool.length < MAX_COINS; i++) {
      const z = 1.5 + Math.random() * 5;
      // Nearer coins drift sideways in a turned camera, so aim off to match.
      const x = (Math.random() * 2 - 1) * half + this.cam.cx.to + z * Math.tan(rad(this.cam.yaw.to));
      const from = new Vector3(x, top + Math.random() * 3, z);
      const coin: Coin = {
        col: "rain", level: 0, pos: from.clone(), tilt: 0, axis: Math.random() * Math.PI,
        spin: 0, tint: 0, scale: 0.75 + Math.random() * 0.5, tween: null, leaving: true,
      };
      this.pool.push(coin);
      const to = from.clone();
      to.y = -6;
      this.tween(coin, "rain", to, this.clock + Math.random() * 1.6, 1.5 + Math.random() * 0.6, 3, 0);
    }
    this.wake(4200);
  }

  /** Which stack is under this point (CSS px)? */
  pick(x: number, y: number): string | null {
    let best: string | null = null;
    let dist = 46;
    for (const col of this.columns) {
      const n = col.count + (col.ghost ?? 0);
      for (const f of [0.15, 0.5, 0.9]) {
        const p = this.project(col.x, n * T * f, col.z);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < dist) {
          dist = d;
          best = col.key;
        }
      }
    }
    return best;
  }

  /** Screen position just above a stack, for its label. */
  above(key: string): StagePoint | null {
    const col = this.columns.find((c) => c.key === key);
    return col ? this.project(col.x, (col.count + (col.ghost ?? 0)) * T + 0.12, col.z) : null;
  }

  dispose() {
    this.stop();
    this.scene.traverse((o) => {
      const mesh = o as Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const v of Object.values(mat)) if (v instanceof Texture) v.dispose();
        mat.dispose();
      }
    });
    this.iconCache.forEach((t) => t.dispose());
    this.env?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }

  /* -------------------------------------------------------------- internals */

  private project(x: number, y: number, z: number): StagePoint {
    this.tmp.set(x, y, z).project(this.camera);
    return { x: (this.tmp.x * 0.5 + 0.5) * this.w, y: (-this.tmp.y * 0.5 + 0.5) * this.h };
  }

  private applyView(instant: boolean) {
    const v = VIEWS[this.view];
    const { xs } = this;
    const span = xs.length ? Math.max(...xs) - Math.min(...xs) + 2 * R : 1;
    this.cam.ppu.to = fitScale(v.ppu, this.w, span);
    this.cam.pitch.to = v.pitch;
    this.cam.yaw.to = v.yaw;
    if (instant) for (const g of Object.values(this.cam)) g.jump();
  }

  private applySky(w: Weather, instant: boolean) {
    const p = SKIES[w];
    this.weather = w;
    const u = this.sky.uniforms;
    const keys = ["s0", "s1", "s2", "s3", "s4", "lit", "shade"];
    this.skyFrom = keys.map((k) => (u[k].value as Color).clone());
    // Colours are mixed and written in sRGB, exactly like the CSS fallback.
    this.skyTo = [...p.stops, p.cloudLit, p.cloudShade].map((c) => new Color(c).convertLinearToSRGB());
    this.coverFrom = u.cover.value as number;
    this.skyMix = instant ? 1 : 0;
    if (instant) {
      keys.forEach((k, i) => (u[k].value as Color).copy(this.skyTo[i]));
      u.cover.value = p.cover;
    }
    this.key.color.set(p.key);
    this.key.intensity = p.keyPower;

    // Light the metal with this sky: that's what makes the gold look real.
    const s = new Scene();
    const dome = new SphereGeometry(40, 32, 24);
    const pos = dome.getAttribute("position");
    const col = new Float32Array(pos.count * 3);
    // Washed out a little: pure sky blue turns gold brown and silver lavender.
    const white = new Color("#fff");
    const zenith = new Color(p.stops[2]).lerp(white, 0.3).multiplyScalar(0.75);
    const low = new Color(p.stops[3]).lerp(white, 0.35).multiplyScalar(0.42);
    const floor = new Color("#E9EDF3").multiplyScalar(0.55);
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 40;
      if (y > 0) c.copy(low).lerp(zenith, Math.pow(y, 0.6));
      else c.copy(low).lerp(floor, Math.min(1, -y * 3));
      c.toArray(col, i * 3);
    }
    dome.setAttribute("color", new BufferAttribute(col, 3));
    s.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
    const card = (x: number, y: number, z: number, sx: number, sy: number, power: number, tint = p.key) => {
      const mesh = new Mesh(new PlaneGeometry(sx, sy), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) }));
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      s.add(mesh);
    };
    card(-18, 16, 14, 16, 16, 9);
    card(20, 8, 10, 5, 22, 5);
    card(2, 26, -10, 26, 8, 4);
    card(-7, 9, -24, 34, 9, 1.35); // what coin faces see from a low camera
    card(-6, 30, 6, 20, 16, 1.5); // ...and from straight above, on Plan
    card(-22, 3, -8, 4, 18, 3);
    // Seen from above, a coin's edge mirrors what's low in front of it: one
    // bright strip to the left, falling away to a dark flag on the right.
    card(-9, -5, 15, 4.5, 14, 3.4);
    card(-2, -6, 18, 2, 14, 1.5, "#ffffff");
    card(15, -5, 10, 11, 16, 0.32, "#5B6F92");
    card(22, -4, -2, 3, 14, 1.6);
    const next = this.pmrem.fromScene(s, 0.02);
    s.traverse((o) => {
      (o as Mesh).geometry?.dispose();
      ((o as Mesh).material as MeshBasicMaterial | undefined)?.dispose();
    });
    this.scene.environment = next.texture;
    this.env?.dispose();
    this.env = next;
  }

  private place(col: Column, level: number): Vector3 {
    // Stable tiny offsets so stacks look handled, not machined.
    const j = Math.sin((level + 1) * 12.9 + col.x * 7.7) * 43758.5;
    const f = j - Math.floor(j);
    return new Vector3(col.x + (f - 0.5) * 0.045, T / 2 + level * T, col.z + (((f * 7) % 1) - 0.5) * 0.045);
  }

  private tween(c: Coin, kind: TweenKind, to: Vector3, start: number, dur: number, turns: number, tintTo: number) {
    c.tween = { kind, start, dur, from: c.pos.clone(), to: to.clone(), turns, tintFrom: c.tint, tintTo };
  }

  private settle() {
    this.pool = this.pool.filter((c) => !c.leaving);
    for (const c of this.pool) {
      if (!c.tween) continue;
      c.pos.copy(c.tween.to);
      c.tint = c.tween.tintTo;
      c.tilt = 0;
      c.tween = null;
    }
  }

  private syncGhosts() {
    let n = 0;
    for (const col of this.columns) {
      for (let g = 0; g < (col.ghost ?? 0); g++) {
        const p = this.place(col, col.count + g);
        this.ghosts.setMatrixAt(n++, this.m.makeTranslation(p.x, p.y, p.z));
      }
    }
    this.ghosts.count = n;
    this.ghosts.instanceMatrix.needsUpdate = true;
  }

  private syncMarks() {
    const want = new Map(this.columns.filter((c) => c.icon && c.count > 0).map((c) => [c.key, c.icon!]));
    for (const [key, mark] of this.marks) {
      if (want.get(key) !== mark.icon) {
        this.scene.remove(mark.mesh);
        (mark.mesh.material as MeshStandardMaterial).dispose();
        this.marks.delete(key);
      }
    }
    for (const [key, icon] of want) {
      if (this.marks.has(key)) continue;
      let map = this.iconCache.get(icon);
      if (!map) this.iconCache.set(icon, (map = iconTexture(icon)));
      const mesh = new Mesh(
        this.markGeo,
        new MeshStandardMaterial({ map, color: "#E3EAF4", metalness: 0.55, roughness: 0.38 })
      );
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      this.scene.add(mesh);
      this.marks.set(key, { mesh, icon });
    }
  }

  /** Advance one coin. Returns false once it has left the scene. */
  private stepCoin(c: Coin): boolean {
    const tw = c.tween;
    if (!tw) return true;
    const el = this.clock - tw.start;
    if (el < 0) return true;
    const u = Math.min(el / tw.dur, 1);
    const { from, to } = tw;

    if (tw.kind === "drop") {
      // Free fall, then a short metallic settle.
      if (u < 1) {
        c.pos.set(to.x, to.y + (from.y - to.y) * (1 - u * u), to.z);
        c.tilt = (1 - u) * Math.PI * 2 * tw.turns;
        return true;
      }
      const s = el - tw.dur;
      const fade = Math.exp(-s * 11);
      c.pos.set(to.x, to.y + Math.abs(Math.sin(s * 19)) * 0.07 * fade, to.z);
      c.tilt = Math.sin(s * 34) * 0.07 * fade;
      if (s > 0.42) this.land(c, tw);
      return true;
    }

    c.tint = tw.tintFrom + (tw.tintTo - tw.tintFrom) * u;
    if (tw.kind === "arc") {
      const e = inOut(u);
      c.pos.lerpVectors(from, to, e);
      c.pos.y += Math.sin(Math.PI * e) * (1.15 + Math.abs(to.y - from.y) * 0.4);
      c.tilt = e * Math.PI * 2 * tw.turns;
    } else if (tw.kind === "slide") {
      c.pos.lerpVectors(from, to, inOut(u));
      c.tilt = 0;
    } else if (tw.kind === "hop") {
      c.pos.set(to.x, to.y + Math.sin(Math.PI * u) * (0.05 + c.level * 0.028), to.z);
    } else if (tw.kind === "leave") {
      c.pos.lerpVectors(from, to, u * (2 - u));
      c.tilt = u * Math.PI * 2 * tw.turns;
      c.scale = 1 - u * u * u;
    } else {
      c.pos.lerpVectors(from, to, 0.35 * u + 0.65 * u * u);
      c.tilt = u * Math.PI * 2 * tw.turns;
    }
    if (u === 1) {
      if (c.leaving) return false;
      this.land(c, tw);
    }
    return true;
  }

  private land(c: Coin, tw: Tween) {
    c.pos.copy(tw.to);
    c.tilt = 0;
    c.tint = tw.tintTo;
    c.tween = null;
  }

  private frame = (now: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const idle = now > this.busyUntil;
    if (idle && (this.reduced || now - this.last < 32)) return; // idle: ~30fps drift, or fully still
    const raw = (now - this.last) / 1000;
    const dt = Math.min(raw, 1 / 20);
    this.last = now;
    this.clock += dt;
    this.adapt(raw, idle);
    this.render(dt);
  };

  /** If a phone can't keep up while things move, trade sharpness for speed. */
  private adapt(raw: number, idle: boolean) {
    if (idle || raw > 0.25) return;
    this.slow = clamp(this.slow + (raw > 1 / 38 ? 1 : -0.5), 0, 40);
    if (this.slow >= 40 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.5);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.w, this.h, false);
      (this.sky.uniforms.res.value as Vector2).set(this.w * this.dpr, this.h * this.dpr);
      this.slow = 0;
    }
  }

  private render(dt: number) {
    const cam = this.cam;
    let moving = false;
    for (const g of Object.values(cam)) moving = g.step(dt) || moving;
    for (const g of [this.look.x, this.look.y, this.drag]) moving = g.step(dt) || moving;
    if (moving) this.wake(120);

    // Sky
    const u = this.sky.uniforms;
    if (this.skyMix < 1) {
      this.skyMix = Math.min(1, this.skyMix + dt / 1.4);
      const e = inOut(this.skyMix);
      ["s0", "s1", "s2", "s3", "s4", "lit", "shade"].forEach((k, i) =>
        (u[k].value as Color).lerpColors(this.skyFrom[i], this.skyTo[i], e)
      );
      u.cover.value = this.coverFrom + (SKIES[this.weather].cover - this.coverFrom) * e;
    }
    const s = clamp(this.scroll / cam.ground.x, 0, 1); // how far we've left the scene
    const ground = cam.ground.x - this.scroll - s * 46; // the higher view spreads coins downward
    u.time.value = this.reduced ? 0 : this.clock;
    u.ground.value = Math.max(ground, 72) * this.dpr;

    // Camera: orbit the point where the money stands, pinned to `ground` px.
    const sway = this.reduced ? 0 : 1;
    const yaw = rad(
      cam.yaw.x + s * 52 + this.look.x.x * 11 + this.drag.x * 0.42 + sway * Math.sin(this.clock * 0.36) * 2.4
    );
    const pitch = rad(clamp(cam.pitch.x + s * (64 - cam.pitch.x) * 0.8 + this.look.y.x * 5 + sway * Math.sin(this.clock * 0.27) * 0.7, 2, 86));
    const dist = this.h / (2 * Math.tan(rad(FOV) / 2) * cam.ppu.x);
    const c = this.camera;
    c.aspect = this.w / this.h;
    c.position.set(
      cam.cx.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist
    );
    c.near = Math.max(0.5, dist - 16);
    c.far = dist + 40;
    c.lookAt(cam.cx.x, 0, 0);
    c.setViewOffset(this.w, this.h, 0, this.h / 2 - ground, this.w, this.h);
    c.updateMatrixWorld();
    this.key.position.set(cam.cx.x - 6, 11, 7);
    this.key.target.position.set(cam.cx.x, 0, 0);
    this.key.target.updateMatrixWorld();

    // Coins
    this.pool = this.pool.filter((coin) => this.stepCoin(coin));
    const tops = new Map<string, Coin>();
    const landed = new Map<string, number>();
    this.pool.forEach((coin, i) => {
      this.ax.set(Math.cos(coin.axis), 0, Math.sin(coin.axis));
      this.q.setFromAxisAngle(this.ax, coin.tilt).multiply(this.q2.setFromAxisAngle(this.tmp.set(0, 1, 0), coin.spin));
      this.m.compose(coin.pos, this.q, this.s.setScalar(coin.scale));
      this.coins.setMatrixAt(i, this.m);
      this.coins.setColorAt(i, this.tint.lerpColors(GOLD, SILVER, coin.tint));
      if (coin.leaving) return;
      const top = tops.get(coin.col);
      if (!top || coin.level > top.level) tops.set(coin.col, coin);
      if (coin.pos.y < 3) landed.set(coin.col, (landed.get(coin.col) ?? 0) + 1);
    });
    this.coins.count = this.pool.length;
    this.coins.instanceMatrix.needsUpdate = true;
    if (this.coins.instanceColor) this.coins.instanceColor.needsUpdate = true;

    for (const [key, { mesh }] of this.marks) {
      const top = tops.get(key);
      const ready = !!top && top.tint > 0.98 && Math.abs(top.tilt % (Math.PI * 2)) < 0.12;
      mesh.visible = ready;
      if (ready) mesh.matrix.makeTranslation(top.pos.x, top.pos.y + T / 2 - 0.012, top.pos.z);
    }

    this.columns.forEach((col, i) => {
      const k = Math.min(1, (landed.get(col.key) ?? 0) / 2);
      this.m.makeScale(2.1 * k || 0.0001, 1, 2.1 * k || 0.0001).setPosition(col.x + 0.05, 0.004, col.z + 0.02);
      this.blobs.setMatrixAt(i, this.m);
    });
    this.blobs.count = this.columns.length;
    this.blobs.instanceMatrix.needsUpdate = true;

    this.renderer.render(this.scene, c);
    this.onFrame?.();
  }
}
