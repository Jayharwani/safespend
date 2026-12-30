import type { IconName } from "../lib/materialIcons";

export type Weather = "clear" | "dusk" | "storm";
export type ViewName =
  | "intro"
  | "welcome"
  | "setup"
  | "home"
  | "plan"
  | "menu"
  | "insights"
  | "payday";

/** One stack of coins. `ghost` coins are owed but not covered by the balance. */
export interface Column {
  key: string;
  count: number;
  metal: "gold" | "silver";
  x: number;
  z: number;
  icon?: IconName;
  ghost?: number;
}

export interface ColumnOptions {
  instant?: boolean;
  /** Seconds between one coin moving and the next. */
  stagger?: number;
}

export interface StagePoint {
  x: number;
  y: number;
}
