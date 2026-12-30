/**
 * What the app talks to. three.js arrives in its own chunk after first paint,
 * so this remembers the latest thing every screen asked for and replays it once
 * the 3D world is ready. If WebGL isn't available the calls simply do nothing
 * and the CSS sky stays.
 */
import type { MoneyStage } from "./MoneyStage";
import type { Column, ColumnOptions, StagePoint, ViewName, Weather } from "./types";

type Status = "loading" | "ready" | "off";

class StageHandle {
  private impl: MoneyStage | null = null;
  private view: { name: ViewName; ground: number } | null = null;
  private columns: Column[] = [];
  private weather: Weather = "clear";
  private symbol = "$";
  private waiting: ((s: Status) => void)[] = [];
  status: Status = "loading";

  attach(impl: MoneyStage) {
    this.impl = impl;
    impl.setSymbol(this.symbol);
    impl.setWeather(this.weather, true);
    if (this.view) impl.setView(this.view.name, this.view.ground, true);
    if (this.columns.length) impl.setColumns(this.columns);
    impl.start();
    this.finish("ready");
  }

  detach() {
    this.impl = null;
    this.status = "loading";
  }

  unavailable() {
    this.finish("off");
  }

  private finish(s: Status) {
    this.status = s;
    this.waiting.splice(0).forEach((f) => f(s));
  }

  /** Resolves when 3D is ready, unavailable, or has taken too long. */
  whenReady(timeout: number): Promise<Status> {
    if (this.status !== "loading") return Promise.resolve(this.status);
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve("loading"), timeout);
      this.waiting.push((s) => {
        clearTimeout(t);
        resolve(s);
      });
    });
  }

  setView(name: ViewName, ground: number, instant = false) {
    this.view = { name, ground };
    document.documentElement.style.setProperty("--ground", `${ground}px`);
    this.impl?.setView(name, ground, instant);
  }
  setColumns(columns: Column[], opts?: ColumnOptions) {
    this.columns = columns;
    this.impl?.setColumns(columns, opts);
  }
  setWeather(w: Weather) {
    this.weather = w;
    document.documentElement.dataset.sky = w;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", { clear: "#0E43A3", dusk: "#142D63", storm: "#223048" }[w]);
    this.impl?.setWeather(w);
  }
  setSymbol(s: string) {
    if (s === this.symbol) return;
    this.symbol = s;
    this.impl?.setSymbol(s);
  }
  /** Scroll offset in px. The camera swings round as the money leaves view. */
  setScroll(y: number) {
    this.impl?.setScroll(y);
  }
  setDrag(px: number) {
    this.impl?.setDrag(px);
  }
  setLook(x: number, y: number) {
    this.impl?.setLook(x, y);
  }
  hop(key?: string) {
    this.impl?.hop(key);
  }
  rain(n?: number) {
    this.impl?.rain(n);
  }
  pick(x: number, y: number): string | null {
    return this.impl?.pick(x, y) ?? null;
  }
  above(key: string): StagePoint | null {
    return this.impl?.above(key) ?? null;
  }
  onFrame(f: (() => void) | null) {
    if (this.impl) this.impl.onFrame = f;
  }
}

export const stage = new StageHandle();
