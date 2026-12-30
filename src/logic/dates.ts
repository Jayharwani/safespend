/**
 * Local dates only. A day is saved as "YYYY-MM-DD" and always read back as
 * local midnight. `new Date("2027-01-14")` would read it as UTC and land on
 * the 13th anywhere west of Greenwich.
 */
import type { PayFrequency, WeekStart } from "../types";

const two = (n: number) => String(n).padStart(2, "0");

export const toDay = (d: Date): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

export function fromDay(day: string): Date {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Whole days between two local midnights. Rounded, so a clock change does not matter. */
export const daysBetween = (from: Date, to: Date): number =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 864e5);

/** That day of that month, or the last day when the month is shorter. */
export function dayInMonth(year: number, month: number, day: number): Date {
  const last = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, last));
}

/** Every date a monthly bill falls on, from `from` up to the day before `to`. */
export function monthlyDates(day: number, from: Date, to: Date): Date[] {
  const dates: Date[] = [];
  for (let m = 0; ; m++) {
    const d = dayInMonth(from.getFullYear(), from.getMonth() + m, day);
    if (d >= to) return dates;
    if (d >= from) dates.push(d);
  }
}

/** The next date a monthly bill falls on, `from` included. */
export function nextMonthly(day: number, from: Date): Date {
  const d = dayInMonth(from.getFullYear(), from.getMonth(), day);
  return d >= from ? d : dayInMonth(from.getFullYear(), from.getMonth() + 1, day);
}

/** The first payday on or after `from`, counted from the one that was picked. */
export function paydayFrom(anchor: Date, every: PayFrequency, from: Date): Date {
  if (anchor >= from) return anchor;
  if (every === "monthly") {
    let m = (from.getFullYear() - anchor.getFullYear()) * 12 + from.getMonth() - anchor.getMonth();
    let d = dayInMonth(anchor.getFullYear(), anchor.getMonth() + m, anchor.getDate());
    while (d < from) d = dayInMonth(anchor.getFullYear(), anchor.getMonth() + ++m, anchor.getDate());
    return d;
  }
  const step = every === "weekly" ? 7 : 14;
  return addDays(anchor, Math.ceil(daysBetween(anchor, from) / step) * step);
}

/** "Today", "Tomorrow", "Friday", then "Fri, Jan 8". */
export function when(d: Date, today: Date): string {
  const n = daysBetween(today, d);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return n > 1 && n < 7 ? weekday(d) : shortDate(d);
}

/** The same day inside a sentence: "today", "on Friday", "Fri, Jan 8". */
export function onDay(d: Date, today: Date): string {
  const n = daysBetween(today, d);
  if (n === 0 || n === 1) return when(d, today).toLowerCase();
  return n < 7 ? `on ${when(d, today)}` : when(d, today);
}

export const weekday = (d: Date, width: "long" | "short" = "long") => d.toLocaleDateString("en-US", { weekday: width });
export const shortDate = (d: Date) =>
  d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

/** The calendar starts with this week and reaches far enough for a monthly payday. */
export function calendarDays(today: Date, weekStart: WeekStart): Date[] {
  const lead = (today.getDay() - (weekStart === "monday" ? 1 : 0) + 7) % 7;
  const weeks = lead + 31 < 35 ? 5 : 6;
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(today, i - lead));
}
