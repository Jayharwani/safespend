import { addDays, format, subDays } from "date-fns";
import type { AppData, OneOffEntry } from "../types";
import { defaultData } from "./storage";

const iso = (d: Date) => format(d, "yyyy-MM-dd");

/** Still exactly the example? Then it can go without asking. */
export function isUntouchedSample(data: AppData): boolean {
  const gist = (d: AppData) =>
    JSON.stringify([d.balance, d.payAmount, d.payFrequency, d.bills.map((b) => [b.name, b.amount]), d.oneOffs.length]);
  return !!data.sample && gist(data) === gist(sampleData());
}

/** [days ago, what, how much] */
const SPENDS: [number, string, number][] = [
  [0, "Groceries", 18],
  [0, "Coffee", 6],
  [1, "Dinner out", 35],
  [2, "Bus fare", 12],
  [3, "Pharmacy", 27],
  [4, "Groceries", 42],
  [6, "Lunch", 18],
  [8, "Groceries", 64],
  [10, "Shoes", 85],
  [12, "Takeaway", 47],
  [15, "Groceries", 58],
  [17, "Haircut", 45],
  [19, "Cinema", 71],
  [22, "Groceries", 66],
  [24, "Birthday gift", 80],
  [26, "Dinner out", 66],
  [31, "Groceries", 196],
  [38, "Clothes", 205],
  [45, "Groceries", 190],
  [52, "Concert", 210],
];

/**
 * The example from the design: $2,500 in the account, $1,260 of bills, $1,240
 * safe for 14 days. Dates move with today, so it always reads the same way.
 * The intro shows it, and "Try it with sample numbers" opens the app with it.
 */
export function sampleData(today = new Date()): AppData {
  const bill = (id: string, name: string, amount: number, inDays: number) => ({
    id,
    name,
    amount,
    dayOfMonth: addDays(today, inDays).getDate(),
  });
  return {
    ...defaultData,
    balance: 2500,
    payAmount: 2400,
    nextPayday: iso(addDays(today, 14)),
    payFrequency: "fortnightly",
    bills: [bill("sample-rent", "Rent", 1200, 2), bill("sample-wifi", "Wifi", 60, 6)],
    oneOffs: SPENDS.map(
      ([ago, name, amount], i): OneOffEntry => ({
        id: `sample-spend-${i}`,
        name,
        amount,
        date: iso(subDays(today, ago)),
        type: "spend",
      })
    ),
    welcomeSeen: true,
    onboardingComplete: true,
    signedUp: true,
    permissionsSeen: true,
    allSetSeen: true,
    setupComplete: true,
    sample: true,
  };
}
