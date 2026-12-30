import type { BudgetProjection } from "../types";
import { formatMoney, whyShort } from "./finance";

/** The one alert worth sending today, or null when all is calm. */
export function getHeadsUp(p: BudgetProjection, balance: number): { message: string; tag: string } | null {
  if (p.daysUntilPayday === 0) {
    return { message: "It's payday. Update your balance once your pay lands.", tag: "headroom-payday" };
  }
  if (p.status === "over") {
    return {
      message: `You are short by ${formatMoney(Math.abs(p.safeToSpend))}. ${whyShort(balance, p.upcomingBills)}.`,
      tag: "headroom-dip",
    };
  }
  return null;
}
