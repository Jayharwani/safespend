/** Every change to the saved record. Each one returns a new record and touches nothing else. */
import type { AppData, OneOffEntry, PayFrequency } from "../types";
import { addDays, fromDay, paydayFrom, startOfDay, toDay } from "./dates";
import { billsBetween, cents, type Due } from "./today";

export function newId(): string {
  // randomUUID only exists on https and localhost, so opening the app by its
  // network address (testing on a phone over Wi-Fi) needs another way.
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

const plus = (balance: number, change: number) => (cents(balance) + cents(change)) / 100;

export function addSpend(data: AppData, name: string, amount: number, today: Date): AppData {
  const spend: OneOffEntry = { id: newId(), name, amount, date: toDay(today), type: "spend" };
  return { ...data, balance: plus(data.balance, -amount), oneOffs: [...data.oneOffs, spend] };
}

export function changeSpend(data: AppData, id: string, amount: number): AppData {
  const old = data.oneOffs.find((e) => e.id === id);
  if (!old) return data;
  return {
    ...data,
    balance: plus(plus(data.balance, old.amount), -amount),
    oneOffs: data.oneOffs.map((e) => (e.id === id ? { ...e, amount } : e)),
  };
}

export function deleteSpend(data: AppData, id: string): AppData {
  const old = data.oneOffs.find((e) => e.id === id);
  if (!old) return data;
  return { ...data, balance: plus(data.balance, old.amount), oneOffs: data.oneOffs.filter((e) => e.id !== id) };
}

export const addBill = (data: AppData, name: string, amount: number, dayOfMonth: number): AppData => ({
  ...data,
  bills: [...data.bills, { id: newId(), name, amount, dayOfMonth }],
});

type BillRef = Pick<Due, "id" | "once">;

/** `day` is a day of the month, or a date for a one-time bill. */
export function changeBill(data: AppData, { id, once }: BillRef, change: { amount?: number; day?: number | Date }): AppData {
  const { amount, day } = change;
  if (once) {
    return {
      ...data,
      oneOffs: data.oneOffs.map((e) =>
        e.id === id ? { ...e, amount: amount ?? e.amount, date: day instanceof Date ? toDay(day) : e.date } : e
      ),
    };
  }
  return {
    ...data,
    bills: data.bills.map((b) =>
      b.id === id ? { ...b, amount: amount ?? b.amount, dayOfMonth: typeof day === "number" ? day : b.dayOfMonth } : b
    ),
  };
}

export const deleteBill = (data: AppData, { id, once }: BillRef): AppData =>
  once
    ? { ...data, oneOffs: data.oneOffs.filter((e) => e.id !== id) }
    : { ...data, bills: data.bills.filter((b) => b.id !== id) };

export const setPayday = (data: AppData, day: Date, payFrequency: PayFrequency): AppData => ({
  ...data,
  nextPayday: toDay(day),
  payAnchor: toDay(day),
  payFrequency,
});

/** True from payday on, until you say what came in. */
export const paydayHasCome = (data: AppData, today: Date) => data.setupComplete && fromDay(data.nextPayday) <= today;

/** The pay goes on the balance and payday moves to the next date. */
export const receivePay = (data: AppData, amount: number, today: Date): AppData => ({
  ...data,
  balance: plus(data.balance, amount),
  payAmount: amount,
  nextPayday: toDay(paydayFrom(fromDay(data.payAnchor), data.payFrequency, addDays(startOfDay(today), 1))),
});

/**
 * Takes the bills whose day has passed off the balance, once. Without this the
 * daily amount would jump up the day after rent.
 */
export function settleBills(data: AppData, now: Date): { data: AppData; paid: Due[] } {
  const today = startOfDay(now);
  const from = fromDay(data.settledOn);
  // Also when the clock was wrong and has gone back.
  if (from >= today) return { data, paid: [] };
  const paid = billsBetween(data, from, today);
  const total = paid.reduce((t, b) => t + cents(b.amount), 0) / 100;
  return { data: { ...data, balance: plus(data.balance, -total), settledOn: toDay(today) }, paid };
}
