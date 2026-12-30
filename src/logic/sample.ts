import type { AppData } from "../types";
import { emptyData } from "../store/db";
import { addDays, toDay } from "./dates";

/** [what, how much, days ago] */
const SPENDS: [string, number, number][] = [
  ["Food", 24, 1], ["Coffee", 11, 1], ["Transport", 12, 2], ["Food", 27, 3], ["Shopping", 30, 4], ["Food", 12, 4], ["Food", 18, 6],
  ["Food", 64, 8], ["Shopping", 85, 10], ["Food", 47, 12],
  ["Food", 58, 15], ["Other", 45, 17], ["Food", 71, 19],
  ["Food", 66, 22], ["Other", 80, 24], ["Food", 66, 26],
];

/**
 * The sample money: 2,500 in the account, 1,305 of bills and payday in 14
 * days, which is 85 a day. The dates move with today, so it always reads the
 * same way. The intro shows it too.
 */
export function sampleData(today: Date): AppData {
  const bill = (name: string, amount: number, inDays: number) => ({
    id: `sample-${name}`,
    name,
    amount,
    dayOfMonth: addDays(today, inDays).getDate(),
  });
  const payday = toDay(addDays(today, 14));
  return {
    ...emptyData(today),
    balance: 2500,
    nextPayday: payday,
    payAnchor: payday,
    bills: [bill("Rent", 1200, 2), bill("Wifi", 60, 6), bill("Phone", 45, 9)],
    oneOffs: SPENDS.map(([name, amount, ago], i) => ({
      id: `sample-${i}`,
      name,
      amount,
      date: toDay(addDays(today, -ago)),
      type: "spend",
    })),
    setupComplete: true,
    sample: true,
  };
}
