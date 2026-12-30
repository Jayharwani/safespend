/**
 * The one shape. It is made once, at the root, and never leaves. Screens and
 * sheets only tell it where to go and what to say. Everything that moves per
 * frame is written straight to the page here, so React never renders for it.
 *
 * The poses, springs and timings come from design/reference.html.
 */
import type { State } from "../logic/today";
import { iconPath, type IconName } from "../ui/icons";
import { FlatStage } from "./flat";
import { mix, Spring } from "./spring.js";
import type { Pose, SliceSpec, StageLike } from "./stage.js";

/** Asks before loading three.js, which would otherwise complain in the console. */
function has3D() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

interface Parts {
  phone: HTMLElement;
  /** Holds the canvas, or the flat drawing. */
  body: HTMLElement;
  shade: HTMLElement;
  tags: HTMLElement;
  glass: HTMLElement;
  num: HTMLElement;
  /** Read out while the number changes in a sheet. */
  live: HTMLElement;
}

export interface Piece extends SliceSpec {
  icon: IconName;
}

const LOOK: Record<State, { shape: [number, number, number]; color: string; ink: string; stage: string; shade: string }> = {
  good: { shape: [1, 0, 0], color: "#00613f", ink: "#fff", stage: "#DDF5E6", shade: "#00322052" },
  low: { shape: [0, 1, 0], color: "#ffb938", ink: "#2B1D00", stage: "#FFF1D6", shade: "#6B450045" },
  used: { shape: [1, 0, 0], color: "#8fdcb4", ink: "#00291A", stage: "#E9F6EE", shade: "#00322040" },
  short: { shape: [0, 0, 1], color: "#ff8268", ink: "#330600", stage: "#FFE8E2", shade: "#7A1F0A3D" },
};
export const TONES = ["#A6F2C6", "#7BD9A9", "#D3F7E1"];

const INTRO_PIECES: { share: number; icon: IconName; name: string }[] = [
  { share: 0.16, icon: "home", name: "Rent" },
  { share: 0.105, icon: "wifi", name: "Wifi" },
  { share: 0.105, icon: "call", name: "Phone" },
];

const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
export const isStill = () => lessMotion.matches;
Spring.still = isStill();
lessMotion.addEventListener("change", () => (Spring.still = isStill()));

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const EYE = 2 * Math.tan((11 * Math.PI) / 180);

class Shape {
  W = 390;
  H = 844;
  TOP = 8;
  /** The resting place on Today: size, scale, centre, and the space under it. */
  hero = { d: 300, s: 0.9, x: 195, y: 260, gap: 26, tail: 28 };

  /** How much taller today's sentence is than two lines. */
  private extraWords = 0;
  private state: State = "good";
  private at!: Parts;
  private stage!: StageLike;
  private list: SliceSpec[] = [];
  private settling: number[] = [];
  /** The sheet that is open: its height, and how the shape sits above it. */
  private sheet = { height: 0, size: 1, tilt: -0.24, turn: 0.06 };

  private arrived!: () => void;
  /** 3D is up, or it is not going to be. The intro waits for this, briefly. */
  readonly ready = new Promise<void>((resolve) => (this.arrived = resolve));

  mount(parts: Parts) {
    this.at = parts;
    this.stage = this.flat();
    this.stage.subs.push((s) => this.follow(s));
    this.measure();
    this.dress("good", true);
    this.jump({ x: this.hero.x, y: this.hero.y });
    setTimeout(this.arrived, 900); // on a slow connection the flat shape begins, and 3D takes over on the way
  }

  /** Starts 3D. It keeps the phone busy for a moment, so the first screen has to be up by now. */
  begin() {
    void this.build();
  }

  // ---- 3D, with the flat drawing as its stand-in ----

  private flat() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.at.body.replaceChildren(svg);
    return new FlatStage(svg);
  }

  private async build() {
    if (!has3D()) return this.arrived(); // the flat shape stays, and three.js is not downloaded
    try {
      const { Stage } = await import("./stage.js");
      const canvas = document.createElement("canvas");
      const stage = new Stage(canvas);
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        if (this.stage === stage) this.hand(this.flat());
      });
      canvas.addEventListener("webglcontextrestored", () => {
        stage.r.dispose();
        void this.build();
      });
      this.hand(stage);
      stage.draw(); // the first drawing is the slow one, so do it before showing
      this.at.body.replaceChildren(canvas);
    } catch {
      // three.js did not arrive, or could not start. The flat shape stays.
    }
    this.arrived();
  }

  /** Moves everything over to the other stage, in the middle of a movement if need be. */
  private hand(next: StageLike) {
    const old = this.stage;
    old.tick = () => {};
    next.subs = old.subs;
    next.setSlices(this.list);
    next.p = old.p;
    next.slices.forEach((s, i) => {
      const { out, lift, dock, size, dx, dy, ds } = old.slices[i];
      Object.assign(s, { out, lift, dock, size, dx, dy, ds });
    });
    this.stage = next;
    next.resize(this.W, this.H);
  }

  /** For tests: true only while something moves. */
  get moving() {
    return !!this.stage.on;
  }

  // ---- what follows the shape on every frame ----

  private follow({ p, slices }: StageLike) {
    const { num, shade, tags } = this.at;
    const s = p.s.v;
    const k = s / 1.036; // the type was drawn for a 346px shape and scales with it
    // The same camera and angles as the 3D shape, so the number lies on its surface.
    // The caption stays at 14px on small phones, as long as it fits on the shape.
    const fits = (0.82 * 334 * s) / (num.lastElementChild!.textContent!.length * 0.475);
    num.style.setProperty("--cap", `${Math.max(22, Math.min(14, fits) / Math.max(k, 0.01))}px`);
    num.style.transform = `translate3d(${p.x.v}px,${p.y.v}px,0) rotateX(${-p.rx.v - p.ty.v}rad) rotateY(${p.ry.v + p.tx.v}rad) translateZ(${56 * s}px) scale(${Math.max(0.01, k)})`;
    shade.style.transform = `translate(${p.x.v}px,${p.y.v + s * (118 + 62 * Math.cos(p.rx.v))}px) scale(${Math.max(0.001, s)})`;
    shade.style.opacity = String(s > 0.16 ? 1 - 0.45 * clamp(slices[0]?.dock.v ?? 0) : 0);
    [...tags.children].forEach((tag, i) => {
      const slice = slices[i];
      if (!slice?.at) return;
      (tag as HTMLElement).style.visibility = s < 0.05 && slice.dock.v < 0.5 ? "hidden" : "";
      const size = mix(Math.max(0.5, Math.min(1, s * 1.5)), 0.9, clamp(slice.dock.v));
      (tag as HTMLElement).style.transform = `translate(${slice.at[0]}px,${slice.at[1]}px) scale(${size})`;
    });
  }

  // ---- small steps ----

  move(pose: Pose, stiffness?: number, damping?: number) {
    this.stage.move(pose, stiffness, damping);
  }
  jump(pose: Pose) {
    this.stage.jump(pose);
  }
  /** Turns it from where it is going, not from where it is. */
  private turned(by: number) {
    return this.stage.p.rz.t + by;
  }
  private setSlices(list: SliceSpec[]) {
    this.list = list;
    this.stage.setSlices(list);
  }
  private later(ms: number, f: () => void) {
    if (isStill()) f();
    else this.settling.push(window.setTimeout(f, ms));
  }
  /** Drops whatever was still about to happen. */
  private calm() {
    this.settling.forEach(clearTimeout);
    this.settling = [];
  }
  private whole() {
    this.at.tags.replaceChildren();
    this.setSlices([]);
    this.jump({ close: 1, cut: 0 });
  }

  /** The title "Until payday" always peeks over the navigation bar, on every phone. */
  measure(extraWords = this.extraWords) {
    this.extraWords = extraWords;
    const { phone, glass } = this.at;
    this.W = phone.clientWidth;
    this.H = phone.clientHeight;
    const css = getComputedStyle(phone);
    this.TOP = parseFloat(css.paddingTop) || 8; // the safe area, see .phone in app.css
    const nav = 72 + parseFloat(css.paddingBottom);
    const words = 26 + 72 + 20 + 56 + 28 + extraWords;
    const free = this.H - nav - 76 - this.TOP - 52 - words;
    const d = Math.max(120, Math.min(this.W - 44, 360, free));
    const extra = Math.max(0, free - d);
    this.hero = { d, s: d / 334, x: this.W / 2, y: this.TOP + 52 + d / 2 + extra * 0.4, gap: 26 + extra * 0.22, tail: 28 + extra * 0.38 };
    this.stage.resize(this.W, this.H);
    glass.style.perspective = `${this.H / EYE}px`;
    return this.hero;
  }

  // ---- colour and number ----

  /** Form, colour, ink and background, all together. */
  dress(state: State, now = false) {
    const { shape, color, ink, stage, shade } = LOOK[state];
    const [w0, w1, w2] = shape;
    this.state = state;
    this.fit();
    if (now) this.jump({ w0, w1, w2 });
    else this.move({ w0, w1, w2 }, 200, 0.7);
    this.stage.color(color, now);
    this.at.num.style.color = ink;
    this.at.phone.style.setProperty("--stage", stage);
    this.at.phone.style.setProperty("--shade", shade);
    document.querySelector<HTMLMetaElement>("meta[name=theme-color]")!.content = stage;
  }

  /** Longer numbers are set smaller. The four-sided shape is narrower, so there they shrink sooner. */
  private fit() {
    const big = this.at.num.firstElementChild!;
    const n = big.childElementCount;
    const long = n > 4 && this.state === "short" ? n + 1 : n;
    big.className = `big ${long > 9 ? "xxs" : long > 6 ? "xs" : long > 4 ? "s" : ""}`;
  }

  /** Digits roll to their new value. A number with more digits is set anew. */
  private digits(text: string) {
    const big = this.at.num.firstElementChild!;
    const now = [...big.children] as HTMLElement[];
    const isDigit = (c: string) => /\d/.test(c);
    if (now.length !== text.length || now.some((el, i) => isDigit(text[i]) !== el.classList.contains("roll"))) {
      big.replaceChildren(
        ...[...text].map((c) => {
          const el = document.createElement("span");
          if (!isDigit(c)) {
            el.textContent = c;
            return el;
          }
          el.className = "roll";
          const reel = document.createElement("b");
          reel.style.setProperty("--d", c);
          for (const n of "0123456789") reel.append(Object.assign(document.createElement("u"), { textContent: n }));
          el.append(reel);
          return el;
        })
      );
    } else {
      now.forEach((el, i) => {
        if (isDigit(text[i])) (el.firstElementChild as HTMLElement).style.setProperty("--d", text[i]);
        else el.textContent = text[i];
      });
    }
    this.fit();
  }

  show(number: string, caption: string, aloud = false) {
    this.digits(number);
    this.at.num.lastElementChild!.textContent = caption;
    this.at.num.style.opacity = "1";
    this.at.live.textContent = aloud ? `${number} ${caption}` : "";
  }
  hideNumber() {
    this.at.num.style.opacity = "0";
  }

  // ---- places ----

  private get home(): Pose {
    return { x: this.hero.x, y: this.hero.y, s: this.hero.s, rx: -0.2, ry: 0.05, close: 1, cut: 0 };
  }
  private small(y: number, d: number): Pose {
    return { x: this.W / 2, y, s: d / 334, rx: -0.24, ry: 0.06, close: 1, cut: 0 };
  }

  /** Today. Scrolling rolls it up into the top bar: p goes from 0 to 1. */
  today(p: number) {
    const e = p * p * (3 - 2 * p);
    const { x, y, s } = this.hero;
    this.move(
      { ...this.home, x: mix(x, 40, e), y: mix(y, this.TOP + 32, e), s: mix(s, 44 / 334, e), rz: -p * Math.PI * 1.2 },
      900,
      1
    );
    this.at.num.style.opacity = String(clamp(1 - (p - 0.55) * 5));
  }

  /** On the way into Today from another screen. */
  arrive(from: string | null) {
    if (from === "spending" || from === "settings") this.jump({ x: this.hero.x, y: this.hero.y, rx: -0.2, ry: 0.05 });
    if (!this.list.length) return;
    this.calm();
    this.at.tags.replaceChildren();
    for (const s of this.stage.slices) {
      s.out.to(0);
      s.lift.to(0);
      s.size.to(0, 200, 1);
    }
    this.move({ close: 1, cut: 0 }, 60, 1);
    this.later(900, () => this.whole());
  }

  /** Spending and Settings have no shape. */
  away() {
    this.hideNumber();
    this.move({ s: 0.01 }, 300, 1);
  }

  /** Called back from there, before a sheet opens. */
  bring(state: State) {
    this.calm();
    this.whole();
    this.jump({ x: this.W / 2, y: 60, rz: 0 });
    this.dress(state, true);
  }

  // ---- above a sheet ----

  /** Centres it in the space over the sheet. `size` lets it shrink as money goes. */
  seat({ size = 1, tilt = -0.24, turn = 0.06 } = {}) {
    Object.assign(this.sheet, { size, tilt, turn });
    this.reseat();
  }
  sheetHeight(height: number) {
    if (Math.abs(height - this.sheet.height) < 1) return;
    this.sheet.height = height;
    if (height) this.reseat();
  }
  private reseat() {
    const { height, size, tilt, turn } = this.sheet;
    if (!height) return;
    const room = this.H - height;
    if (room < 64) return this.move({ s: 0.01 }, 300, 1); // no space for it on this phone
    const d = Math.max(64, Math.min(224, room - this.TOP - 40));
    const { close, cut, ...pose } = this.small(this.TOP + (room - this.TOP) / 2 - 2, d * size);
    this.move({ ...pose, rx: tilt, ry: turn, ...(this.list.length ? {} : { close, cut }), rz: this.stage.p.rz.t }, 190, 0.78);
  }
  /** A small turn for every digit. */
  nudge() {
    this.move({ rz: this.turned(-0.12) }, 260, 0.6);
  }
  /** One notch and a small bounce: the spend is saved. */
  notch() {
    this.stage.p.s.d = -2.2;
    this.move({ rz: this.turned((-Math.PI * 2) / 9) }, 120, 0.6);
  }
  /** Leans toward the finger. */
  lean(x: number, y: number) {
    this.move({ tx: x * 0.5, ty: y * 0.5 }, 300, 0.7);
  }
  unlean() {
    this.move({ tx: 0, ty: 0 }, 160, 0.45);
  }

  // ---- in pieces ----

  private tag(icon: IconName, name = "") {
    const el = document.createElement("div");
    el.className = "tagi";
    el.innerHTML = `<svg class="i" viewBox="0 -960 960 960"><path d="${iconPath(icon, true)}"/></svg>`;
    if (name) el.append(Object.assign(document.createElement("em"), { textContent: name }));
    return el;
  }

  /** Opens, and the bills slide out. */
  split(pieces: Piece[], out = 34, lift = 16) {
    this.calm();
    this.setSlices(pieces);
    const tags = pieces.map((p) => this.tag(p.icon));
    this.at.tags.replaceChildren(...tags);
    if (!pieces.length) return;
    this.jump({ close: 0 });
    this.move({ cut: 1 }, 240, 1);
    this.stage.slices.forEach((_, i) =>
      this.later(i * 80, () => {
        const s = this.stage.slices[i];
        if (!s) return;
        s.out.to(out);
        s.lift.to(lift);
        tags[i].classList.add("on");
        this.stage.wake();
      })
    );
  }

  /** The pieces go back in. */
  heal(now = false) {
    this.calm();
    this.at.tags.replaceChildren();
    if (now) return this.whole();
    if (!this.list.length) return;
    for (const s of this.stage.slices) {
      s.out.to(0, 200, 0.9);
      s.lift.to(0, 200, 0.9);
      s.size.to(1);
    }
    this.move({ cut: 0 }, 160, 1);
    this.later(420, () => this.whole());
  }

  // ---- setup ----

  /** Its place above the questions. A short phone has less space, and six weeks of calendar take more. */
  private above(six = false) {
    if (this.H < 520) return { y: this.TOP + 28, d: 3 };
    if (this.H < 600 && six) return { y: this.TOP + 76, d: 56 };
    return this.H < 720 ? { y: this.TOP + 96, d: 84 } : { y: this.TOP + 130, d: 150 };
  }

  /** Above question n. `digits` is how much has been typed, `pieces` the bills so far. */
  question(n: number, { digits = 0, pieces = [] as Piece[], six = false } = {}) {
    const { y, d } = this.above(six);
    this.hideNumber();
    this.calm();
    if (n === 1) {
      this.whole();
      this.dress("good");
      this.move({ ...this.small(y, d * Math.min(1, 0.55 + 0.12 * digits)), rz: 0 }, 110, 0.8);
    } else if (n === 2) {
      this.whole();
      this.dress("good");
      this.move({ ...this.small(y, d), rz: Math.PI }, 110, 0.8);
    } else {
      this.dress("good");
      this.move({ ...this.small(y, d), rx: -0.62, close: pieces.length ? 0 : 1, cut: pieces.length ? 1 : 0, rz: 0 }, 110, 0.8);
      if (pieces.length) this.split(pieces, 40, 24);
      else this.whole();
    }
  }
  /** It grows a little with each digit. */
  grow(digits: number) {
    const { d } = this.above();
    this.move({ s: (d / 334) * Math.min(1, 0.55 + 0.12 * digits), rz: this.turned(0.18) }, 260, 0.55);
  }
  /** It turns when a day is picked. */
  turnDay() {
    this.move({ rz: this.turned(0.7) }, 120, 0.6);
  }

  // ---- intro ----

  introStart() {
    this.calm();
    this.at.tags.replaceChildren(...INTRO_PIECES.map((p) => this.tag(p.icon, p.name)));
    this.hideNumber();
  }

  /** The four steps. The last one ends with the number rolling up from zero. */
  intro(n: number, number: string) {
    const { W, H, TOP } = this;
    const mid = H * 0.5;
    const big = Math.min(W * 0.86, H * 0.4) / 334;
    const tags = [...this.at.tags.children];
    this.calm();
    if (n === 0) {
      this.dress("good", true);
      this.setSlices([]);
      this.jump({ x: W / 2, y: mid + 160, s: 0.04, rx: -1.3, ry: 0.1, rz: -2.4, cut: 0, close: 1 });
      this.move({ y: mid, s: big, rx: -0.86 }, 70, 0.72);
      this.move({ rz: 0.5 }, 5, 1.1);
    }
    if (n === 1) {
      this.setSlices(INTRO_PIECES.map((p, i) => ({ share: p.share, color: TONES[i] })));
      this.jump({ close: 0 });
      this.move({ cut: 1 }, 220, 1);
      this.move({ rx: -0.72, x: W / 2 - W * 0.03, s: big * 0.84 }, 60, 0.9);
      this.move({ rz: 0.7 }, 14, 1);
      this.stage.slices.forEach((_, i) =>
        this.later(160 + i * 130, () => {
          const s = this.stage.slices[i];
          s.out.to(42, 130, 0.62);
          s.lift.to(46, 130, 0.62);
          this.stage.wake();
          tags[i]?.classList.add("on");
        })
      );
    }
    if (n === 2) {
      this.move({ x: W / 2, y: mid - H * 0.05, s: big * 0.84, rx: -0.52 }, 60, 0.84);
      this.move({ rz: -2.3 }, 14, 1);
      this.stage.slices.forEach((_, i) => {
        this.later(i * 110, () => {
          const s = this.stage.slices[i];
          // Also when a tap came before the piece had slid out.
          s.out.to(42, 130, 0.62);
          s.lift.to(46, 130, 0.62);
          tags[i]?.classList.add("on");
          s.dx = W / 2 + (i - 1) * Math.min(112, W * 0.28);
          s.dy = H * 0.795;
          s.ds = 0.62;
          s.dock.to(1, 70, 0.84);
          this.stage.wake();
        });
        this.later(i * 110 + 480, () => tags[i]?.classList.add("name"));
      });
    }
    if (n === 3) {
      tags.forEach((t) => t.classList.remove("on", "name"));
      this.stage.slices.forEach((_, i) =>
        this.later(i * 60, () => {
          this.stage.slices[i]?.size.to(0, 220, 1);
          this.stage.wake();
        })
      );
      // Between the words and the buttons, also on a short phone.
      const d = Math.max(80, Math.min(this.hero.d, H - TOP - 236 - 134));
      this.move({ x: this.hero.x, y: Math.max(TOP + 236 + d / 2, H * 0.52), s: d / 334, rx: -0.2, ry: 0.05 }, 60, 0.78);
      this.move({ close: 1, cut: 0 }, 34, 1);
      this.move({ rz: 0 }, 16, 0.95);
      this.later(1500, () => this.whole());
      // The payoff: the one number rolls up from zero.
      this.digits(number.replace(/\d/g, "0"));
      this.at.num.lastElementChild!.textContent = "to spend today";
      this.later(620, () => this.show(number, "to spend today"));
    }
  }
}

export const shape = new Shape();
