import type { Spring } from "./spring.js";

export type Pose = Partial<
  Record<"x" | "y" | "s" | "rx" | "ry" | "rz" | "close" | "cut" | "w0" | "w1" | "w2" | "tx" | "ty" | "r" | "g" | "b", number>
>;

/** A piece of the shape. `out` pushes it away, `lift` raises it, `dock` sends it to dx, dy. */
export interface Slice {
  out: Spring;
  lift: Spring;
  dock: Spring;
  size: Spring;
  dx: number;
  dy: number;
  ds: number;
  a0: number;
  a1: number;
  /** Where its middle is on the screen. */
  at?: number[];
}

export interface SliceSpec {
  share: number;
  color: string;
}

/** What the 3D stage and the flat one both do. */
export interface StageLike {
  p: Record<keyof Required<Pose>, Spring>;
  slices: Slice[];
  subs: ((stage: StageLike) => void)[];
  /** True only while something moves. */
  on?: boolean;
  color(c: string, now?: boolean): void;
  resize(w: number, h: number): void;
  setSlices(list: SliceSpec[]): void;
  move(pose: Pose, stiffness?: number, damping?: number): void;
  jump(pose: Pose): void;
  wake(): void;
  tick(t: number): void;
  draw(): void;
}

export class Stage implements StageLike {
  constructor(canvas: HTMLCanvasElement);
  r: { dispose(): void };
  p: StageLike["p"];
  slices: Slice[];
  subs: StageLike["subs"];
  on?: boolean;
  color(c: string, now?: boolean): void;
  resize(w: number, h: number): void;
  setSlices(list: SliceSpec[]): void;
  move(pose: Pose, stiffness?: number, damping?: number): void;
  jump(pose: Pose): void;
  wake(): void;
  tick(t: number): void;
  draw(): void;
}
