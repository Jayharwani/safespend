import { addDays, differenceInCalendarDays, format, parseISO, startOfDay, startOfWeek, subDays } from "date-fns";
import type { OneOffEntry, WeekStart } from "../types";

export type Range = "week" | "month";

export interface Bar {
  /** Under the bar. */
  label: string;
  /** Above the list, once the bar is selected. */
  title: string;
  amount: number;
  spends: OneOffEntry[];
}

export interface Patterns {
  bars: Bar[];
  total: number;
  /** The same number of days, just before. */
  prevTotal: number;
  /** Days covered so far. */
  days: number;
}

const sum = (spends: OneOffEntry[]) => spends.reduce((t, s) => t + s.amount, 0);

/** The last 7 days by day, or this week and the three before it by week. */
export function spendingPatterns(
  entries: OneOffEntry[],
  range: Range,
  weekStart: WeekStart,
  now = new Date()
): Patterns {
  const today = startOfDay(now);
  const spends = entries
    .filter((e) => e.type === "spend")
    .map((e) => ({ entry: e, date: startOfDay(parseISO(e.date)) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const between = (from: Date, to: Date) => spends.filter((s) => s.date >= from && s.date <= to).map((s) => s.entry);

  const weekly = range === "month";
  const start = weekly
    ? subDays(startOfWeek(today, { weekStartsOn: weekStart === "monday" ? 1 : 0 }), 21)
    : subDays(today, 6);
  const step = weekly ? 7 : 1;

  const bars = Array.from({ length: weekly ? 4 : 7 }, (_, i): Bar => {
    const from = addDays(start, i * step);
    const inBar = between(from, addDays(from, step - 1));
    return {
      label: format(from, weekly ? "MMM d" : "EEE"),
      title: weekly ? `Week of ${format(from, "MMM d")}` : format(from, "EEE, MMM d"),
      amount: sum(inBar),
      spends: inBar,
    };
  });

  const back = weekly ? 28 : 7;
  return {
    bars,
    total: sum(between(start, today)),
    prevTotal: sum(between(subDays(start, back), subDays(today, back))),
    days: differenceInCalendarDays(today, start) + 1,
  };
}

/** A round number for the top of the chart, with a round number halfway. */
export function chartTop(highest: number): number {
  const unit = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(1, highest))));
  return unit * [1, 2, 3, 4, 5, 6, 8, 10].find((n) => n * unit >= highest)!;
}
