import type { AppData } from "../types";
import { paydayHasCome, settleBills } from "./changes";
import { addDays, toDay } from "./dates";
import { calc } from "./today";
import { inBar, sentence } from "./words";

export interface Reminder {
  day: string;
  title: string;
  body: string;
}

/** The one thing worth saying on this day, or nothing. */
export function reminderFor(data: AppData, day: Date): Reminder | null {
  if (!data.setupComplete || data.sample || !data.reminders) return null;
  if (paydayHasCome(data, day)) return { day: toDay(day), title: "It is payday", body: "Open Headroom and add what came in." };
  const a = calc(data, day);
  if (a.state !== "low" && a.state !== "short") return null;
  return { day: toDay(day), title: inBar(a), body: sentence(a, day) };
}

/** The coming two weeks, worked out now, so the phone can remind you while the app is closed. */
export function comingReminders(data: AppData, today: Date): Reminder[] {
  return Array.from({ length: 14 }, (_, i) => addDays(today, i + 1)).flatMap((d) => reminderFor(settleBills(data, d).data, d) ?? []);
}
