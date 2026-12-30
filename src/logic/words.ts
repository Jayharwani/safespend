/** What the app says about the number. The same few words everywhere. */
import { missing, money } from "./money";
import { onDay } from "./dates";
import type { Answer } from "./today";

/** The number on the shape: what is left, or what is missing. */
export const amount = (a: Answer) => (a.state === "short" ? missing(a.free) : money(Math.max(0, a.left)));

export const caption = (a: Answer) =>
  a.state === "short" ? "short" : a.spent || a.state === "used" ? "left today" : "to spend today";

/** The same in one line, for the top bar. */
export const inBar = (a: Answer) => `${amount(a)} ${caption(a)}`;

/** The same for a screen reader. */
export const spoken = (a: Answer) =>
  a.state === "short" ? `You are ${amount(a)} short.` : `You can spend ${amount(a)} today.`;

export function sentence(a: Answer, today: Date): string {
  if (a.state === "good") return "Your bills are covered until payday.";
  if (a.state === "low") return "Go easy until payday.";
  if (a.state === "used") {
    // Only promise more when there is more.
    return a.tomorrow === 0 ? "That is all until payday." : "That is all for today.\nYou get more tomorrow.";
  }
  return a.first
    ? `${a.first.name} is due ${onDay(a.first.date, today)} and there is not enough for it.`
    : "Your account is below zero.";
}

/** "Rent", "Rent and Wifi", "3 bills". */
export const names = (bills: { name: string }[]) =>
  bills.length > 2 ? `${bills.length} bills` : bills.map((b) => b.name).join(" and ");
