import type { BudgetProjection, BudgetStatus } from "../types";
import { billIcon } from "../lib/billIcon";
import type { Column, Weather } from "./types";

export const WEATHER: Record<BudgetStatus, Weather> = {
  healthy: "clear",
  tight: "dusk",
  over: "storm",
};

/** Roughly how many coins the whole balance is worth on screen. */
const COINS = 40;
export const MAX_BILL_STACKS = 6;

const GOLD_SPOTS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-0.54, -0.1], [0.54, 0.12]],
  3: [[-0.56, -0.3], [0.54, -0.42], [0.02, 0.58]],
};

/** Split a pile into one to three uneven stacks, tallest first. */
export function goldColumns(count: number, x0 = 0, z0 = 0): Column[] {
  if (count <= 0) return [];
  const stacks = count <= 5 ? 1 : count <= 13 ? 2 : 3;
  const weights = [1.22, 1, 0.78].slice(0, stacks);
  const total = weights.reduce((a, b) => a + b, 0);
  const sizes = weights.map((w) => Math.max(1, Math.round((count * w) / total)));
  sizes[0] += count - sizes.reduce((a, b) => a + b, 0);
  return sizes.map((n, i) => ({
    key: `gold-${i}`,
    count: Math.max(0, n),
    metal: "gold",
    x: x0 + GOLD_SPOTS[stacks][i][0],
    z: z0 + GOLD_SPOTS[stacks][i][1],
  }));
}

interface BillLike {
  name: string;
  amount: number;
}

/**
 * Your balance as coins, to scale: gold is what's left for you, silver is what
 * the bills before payday will take. Bills the balance can't cover are drawn as
 * see-through coins, in due-date order.
 */
export function moneyColumns(balance: number, safe: number, bills: BillLike[]): Column[] {
  const owed = bills.reduce((s, b) => s + b.amount, 0);
  const unit = Math.max(balance, owed, 1) / COINS;
  const gold = safe > 0 ? Math.max(1, Math.round(safe / unit)) : 0;

  const shown = bills.slice(0, MAX_BILL_STACKS);
  if (bills.length > MAX_BILL_STACKS) {
    const rest = bills.slice(MAX_BILL_STACKS - 1).reduce((s, b) => s + b.amount, 0);
    shown[MAX_BILL_STACKS - 1] = { name: "", amount: rest };
  }

  const goldX = shown.length ? -1.25 : 0;
  const cols = goldColumns(gold, goldX);
  let left = Math.max(0, balance);
  shown.forEach((b, i) => {
    const total = Math.min(14, Math.max(1, Math.round(b.amount / unit)));
    const covered = b.amount > 0 ? Math.min(1, left / b.amount) : 1;
    left = Math.max(0, left - b.amount);
    const count = Math.round(total * covered);
    cols.push({
      key: `bill-${i}`,
      count,
      ghost: total - count,
      metal: "silver",
      x: (gold > 0 ? 0.42 : -1.2) + i * 0.78,
      z: i % 2 ? -0.42 : 0.56,
      icon: billIcon(b.name),
    });
  });
  return cols;
}

export function columnsFor(p: BudgetProjection, balance: number): Column[] {
  return moneyColumns(balance, p.safeToSpend, p.upcomingBills);
}

/** Pixels per world unit: the view's own scale, pulled back if it won't fit. */
export function fitScale(ppu: number, width: number, span: number): number {
  const k = Math.min(1.12, Math.max(0.84, width / 390));
  return Math.min(ppu * k, (Math.min(width, 470) - 52) / span);
}

export const CHART_PPU = 42;
const chartGap = (n: number) => (n > 4 ? 1.16 : 1.95);

/** Distance in px between two stacks of the chart, for the labels under it. */
export function chartStep(n: number, width: number): number {
  const gap = chartGap(n);
  return gap * fitScale(CHART_PPU, width, gap * (n - 1) + 1);
}

/** A row of coin stacks used as a bar chart. */
export function chartColumns(amounts: number[], selected: number): Column[] {
  const max = Math.max(...amounts, 1);
  const mid = (amounts.length - 1) / 2;
  return amounts.map((a, i) => ({
    key: `day-${i}`,
    count: a > 0 ? Math.max(1, Math.round((a / max) * 16)) : 0,
    metal: i === selected ? "gold" : "silver",
    x: (i - mid) * chartGap(amounts.length),
    z: 0,
  }));
}
