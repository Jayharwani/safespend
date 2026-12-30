/**
 * The one answer: how much is left to spend today. Everything the app shows
 * about money comes from `calc`.
 */
import type { AppData } from "../types";
import { daysBetween, fromDay, monthlyDates, nextMonthly, paydayFrom, startOfDay } from "./dates";

export type State = "good" | "low" | "used" | "short";

/** One date a bill falls on. */
export interface Due {
  /** The bill it comes from. */
  id: string;
  /** Unique, also when the same bill falls due twice. */
  key: string;
  /** A one-time bill, so it has a date and not a day of the month. */
  once: boolean;
  name: string;
  amount: number;
  date: Date;
}

export interface Answer {
  state: State;
  /** Left for today. Rounded down, and below zero when today went over. */
  left: number;
  /** What a day may cost, before today's spending. */
  limit: number;
  spent: number;
  /** The balance after the bills before payday. Below zero means short. */
  free: number;
  /** Bills before payday, by date, and their total. */
  due: Due[];
  kept: number;
  /** Bills on payday or after it. They are paid from the next pay. */
  later: Due[];
  /** The first bill there is not enough for. */
  first: Due | null;
  days: number;
  payday: Date;
  /** What tomorrow brings if nothing more is spent. Null when tomorrow is payday. */
  tomorrow: number | null;
}

/** Under this much a day, the app says to go easy. */
const LOW = 30;

/** Whole cents, because 2500 - 24.1 is not quite 2475.9 to a computer. */
export const cents = (n: number) => Math.round(n * 100);
const sum = (list: { amount: number }[]) => list.reduce((t, x) => t + cents(x.amount), 0);

/** Every date a bill falls on from `from` up to the day before `to`, by date. */
export function billsBetween(data: AppData, from: Date, to: Date): Due[] {
  const monthly = data.bills.flatMap((b) =>
    monthlyDates(b.dayOfMonth, from, to).map((date) => ({ ...b, once: false, date }))
  );
  const once = data.oneOffs
    .filter((e) => e.type === "bill")
    .map((e) => ({ ...e, once: true, date: fromDay(e.date) }))
    .filter((e) => e.date >= from && e.date < to);
  return [...monthly, ...once]
    .map(({ id, once, name, amount, date }) => ({ id, key: `${id}@${date.getTime()}`, once, name, amount, date }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function calc(data: AppData, now: Date): Answer {
  const today = startOfDay(now);
  // Until you say your pay came in, the days are shared up to the payday after it.
  const payday = paydayFrom(fromDay(data.nextPayday), data.payFrequency, today);

  const due = billsBetween(data, today, payday);
  const kept = sum(due);
  const free = cents(data.balance) - kept;
  const spent = sum(data.oneOffs.filter((e) => e.type === "spend" && daysBetween(fromDay(e.date), today) === 0));
  const days = Math.max(1, daysBetween(today, payday));

  // Always rounded down, so the days never add up to more than there is.
  // Adding today's spending back keeps the amount steady during the day.
  const limit = Math.floor((free + spent) / days / 100);
  const left = Math.floor((limit * 100 - spent) / 100);

  let first: Due | null = null;
  let run = cents(data.balance);
  for (const bill of due) {
    run -= cents(bill.amount);
    if (run < 0) {
      first = bill;
      break;
    }
  }

  const seen = new Set(due.map((d) => d.id));
  const later = [
    ...data.bills
      .filter((b) => !seen.has(b.id))
      .map((b) => ({ id: b.id, key: b.id, once: false, name: b.name, amount: b.amount, date: nextMonthly(b.dayOfMonth, payday) })),
    ...data.oneOffs
      .filter((e) => e.type === "bill" && fromDay(e.date) >= payday)
      .map((e) => ({ id: e.id, key: e.id, once: true, name: e.name, amount: e.amount, date: fromDay(e.date) })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  return {
    state: free < 0 ? "short" : left <= 0 ? "used" : limit < LOW ? "low" : "good",
    left,
    limit,
    spent: spent / 100,
    free: free / 100,
    due,
    kept: kept / 100,
    later,
    first,
    days,
    payday,
    tomorrow: days > 1 ? Math.floor(free / (days - 1) / 100) : null,
  };
}
