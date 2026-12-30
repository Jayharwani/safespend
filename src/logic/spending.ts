import type { AppData, OneOffEntry } from "../types";
import { daysBetween, fromDay, startOfDay, addDays, weekday } from "./dates";
import { cents } from "./today";

export interface Bar {
  /** Under the bar. */
  short: string;
  /** Over the list, once the bar is picked. */
  long: string;
  total: number;
  spends: OneOffEntry[];
}

export interface Spending {
  bars: Bar[];
  total: number;
  words: string;
  /** Nothing to show in the last four weeks. */
  empty: boolean;
}

const total = (list: OneOffEntry[]) => list.reduce((t, s) => t + cents(s.amount), 0) / 100;

/** The last seven days by day, or the last four weeks by week. */
export function spending(data: AppData, range: "week" | "month", now: Date): Spending {
  const today = startOfDay(now);
  const spends = data.oneOffs
    .filter((e) => e.type === "spend")
    .map((e) => ({ e, ago: daysBetween(fromDay(e.date), today) }))
    .filter((s) => s.ago >= 0);
  /** Newest first inside a bar. */
  const between = (from: number, to: number) =>
    spends.filter((s) => s.ago >= from && s.ago <= to).sort((a, b) => a.ago - b.ago).map((s) => s.e);

  const bar = (short: string, long: string, list: OneOffEntry[]): Bar => ({ short, long, total: total(list), spends: list });
  const days = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const d = addDays(today, -n);
    return bar(weekday(d, "short"), n === 0 ? "Today" : n === 1 ? "Yesterday" : weekday(d), between(n, n));
  });
  const weeks = [3, 2, 1, 0].map((n) =>
    bar(n ? `${n}w ago` : "Now", n === 0 ? "This week" : n === 1 ? "Last week" : `${n} weeks ago`, between(n * 7, n * 7 + 6))
  );

  const now7 = weeks[3].total;
  const last7 = weeks[2].total;
  // Only a whole week with the app counts as a week to compare with.
  const compare = spends.some((s) => s.ago >= 13);
  const bars = range === "week" ? days : weeks;
  return {
    bars,
    total: total(bars.flatMap((b) => b.spends)),
    words:
      range === "month"
        ? "In four weeks"
        : !compare
          ? "This week"
          : now7 < last7 * 0.9
            ? "Less than last week"
            : now7 > last7 * 1.1
              ? "More than last week"
              : "About the same as last week",
    empty: between(0, 27).length === 0,
  };
}
