import {
  addDays,
  addWeeks,
  addMonths,
  differenceInCalendarDays,
  format,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
} from "date-fns";
import type {
  AppData,
  BudgetProjection,
  BudgetStatus,
  CurrencyCode,
  DayProjection,
  UpcomingBill,
} from "../types";

function nextOccurrence(dayOfMonth: number, from: Date): Date {
  const fromStart = startOfDay(from);
  const year = fromStart.getFullYear();
  const month = fromStart.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const safeDay = Math.min(dayOfMonth, daysInMonth);

  let candidate = startOfDay(new Date(year, month, safeDay));

  if (candidate < fromStart) {
    const nextMonth = month + 1;
    const daysInNext = new Date(year, nextMonth + 1, 0).getDate();
    candidate = startOfDay(new Date(year, nextMonth, Math.min(dayOfMonth, daysInNext)));
  }

  return candidate;
}

/** When a monthly bill next falls due. */
export const billDate = (dayOfMonth: number, today = new Date()) => nextOccurrence(dayOfMonth, today);

function getNextPayday(data: AppData, today: Date): Date {
  // parseISO reads a bare date as local midnight; new Date() would read it as
  // UTC and land on the day before anywhere west of Greenwich.
  let payday = startOfDay(parseISO(data.nextPayday));

  // On payday itself this stays today, and rolls on tomorrow.
  while (isBefore(payday, today)) {
    switch (data.payFrequency) {
      case "weekly":
        payday = addWeeks(payday, 1);
        break;
      case "fortnightly":
        payday = addWeeks(payday, 2);
        break;
      case "monthly":
        payday = addMonths(payday, 1);
        break;
    }
  }

  return payday;
}

/** Every bill still to come, soonest first. */
function datedBills(data: AppData, today: Date): UpcomingBill[] {
  const monthly = data.bills.map((b) => ({ ...b, oneOff: false, date: nextOccurrence(b.dayOfMonth, today) }));
  const once = data.oneOffs
    // Spends already came off the balance when they were logged.
    .filter((e) => e.type === "bill")
    .map((e) => ({ ...e, oneOff: true, date: startOfDay(parseISO(e.date)) }))
    .filter((e) => !isBefore(e.date, today));
  return [...monthly, ...once]
    .map(({ id, oneOff, name, amount, date }) => ({ id, oneOff, name, amount, date, dateLabel: format(date, "MMM d") }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Names the first bill the balance can't cover. */
export function whyShort(balance: number, bills: UpcomingBill[]): string {
  if (balance < 0) return "Your account is already below zero";
  let left = balance;
  for (const b of bills) {
    left -= b.amount;
    if (left < 0) return `${b.name} on ${b.dateLabel} takes you below zero`;
  }
  return "";
}

export function projectBudget(data: AppData, today = new Date()): BudgetProjection {
  const todayStart = startOfDay(today);
  const nextPayday = getNextPayday(data, todayStart);
  const daysUntilPayday = differenceInCalendarDays(nextPayday, todayStart);

  const bills = datedBills(data, todayStart);
  const upcomingBills = bills.filter((b) => isBefore(b.date, nextPayday));
  const laterBills = bills.filter((b) => !isBefore(b.date, nextPayday));

  const totalBillsBeforePayday = upcomingBills.reduce((sum, b) => sum + b.amount, 0);
  const safeToSpend = data.balance - totalBillsBeforePayday;
  // Rounded down, so the days never add up to more than there is. On payday
  // itself there is one day left.
  const dailyAllowance = Math.floor(safeToSpend / Math.max(1, daysUntilPayday));

  const chartData: DayProjection[] = [];
  let runningBalance = data.balance;
  let lowestBalance = runningBalance;
  let lowestBalanceDate: Date | null = todayStart;
  let goesNegative = false;
  let negativeDate: Date | null = null;

  for (let i = 0; i <= daysUntilPayday; i++) {
    const date = addDays(todayStart, i);
    const dayEvents: string[] = [];

    if (i > 0) {
      const dayBills = upcomingBills.filter((b) => isSameDay(b.date, date));
      for (const bill of dayBills) {
        runningBalance -= bill.amount;
        dayEvents.push(`${bill.name} −$${bill.amount}`);
      }
    }

    if (runningBalance < lowestBalance) {
      lowestBalance = runningBalance;
      lowestBalanceDate = date;
    }

    if (runningBalance < 0 && !goesNegative) {
      goesNegative = true;
      negativeDate = date;
    }

    chartData.push({
      date,
      dateLabel: i === 0 ? "Today" : i === daysUntilPayday ? "Payday" : format(date, "MMM d"),
      balance: runningBalance,
      events: dayEvents,
    });
  }

  let status: BudgetStatus = "healthy";
  if (goesNegative || safeToSpend < 0) {
    status = "over";
  } else if (safeToSpend < 150 || dailyAllowance < 30 || lowestBalance < 100) {
    status = "tight";
  }

  return {
    safeToSpend,
    dailyAllowance,
    daysUntilPayday,
    nextPayday,
    paydayLabel: format(nextPayday, "MMM d"),
    totalBillsBeforePayday,
    upcomingBills,
    laterBills,
    status,
    lowestBalance,
    lowestBalanceDate,
    lowestBalanceLabel: lowestBalanceDate ? format(lowestBalanceDate, "MMM d") : "",
    goesNegative,
    negativeDate,
    negativeDateLabel: negativeDate ? format(negativeDate, "MMM d") : "",
    chartData,
  };
}

/* ------------------------------------------------------------------ */
/* Currency + locale formatting                                        */
/* ------------------------------------------------------------------ */

const CURRENCY_LOCALE: Record<CurrencyCode, { locale: string; currency: string }> = {
  USD: { locale: "en-US", currency: "USD" },
  INR: { locale: "en-IN", currency: "INR" },
  GBP: { locale: "en-GB", currency: "GBP" },
  EUR: { locale: "en-IE", currency: "EUR" },
};

export const CURRENCIES: { code: CurrencyCode; symbol: string; label: string }[] = [
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "EUR", symbol: "€", label: "Euro" },
];

// Module-level active currency so every formatMoney() call site stays simple.
let activeCurrency: CurrencyCode = "USD";

export function setCurrency(code: CurrencyCode): void {
  if (CURRENCY_LOCALE[code]) activeCurrency = code;
}

export function currencySymbol(code: CurrencyCode = activeCurrency): string {
  const { locale, currency } = CURRENCY_LOCALE[code] ?? CURRENCY_LOCALE.USD;
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).formatToParts(0);
    return parts.find((p) => p.type === "currency")?.value ?? "$";
  } catch {
    return "$";
  }
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Building one of these is slow, and a screen can need dozens. */
function formatter(options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const { locale, currency } = CURRENCY_LOCALE[activeCurrency];
  const key = locale + JSON.stringify(options);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, { style: "currency", currency, ...options });
    formatters.set(key, f);
  }
  return f;
}

export function formatMoney(amount: number): string {
  const text = formatter({ minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Math.abs(Math.round(amount || 0)));
  return amount < 0 ? `−${text}` : text;
}

/** For one single spend: shows the cents if there are any. */
export const formatExact = (amount: number) =>
  Number.isInteger(amount) ? formatMoney(amount) : formatter({}).format(amount);

/** For the side of the chart, where there is room for about five characters. */
export const formatShort = (amount: number) =>
  amount < 1000 ? formatMoney(amount) : formatter({ notation: "compact", maximumFractionDigits: 1 }).format(amount);

/** Keeps sums to whole cents: 2500 - 24.1 is not quite 2475.9 to a computer. */
export const toCents = (amount: number) => Math.round(amount * 100) / 100;
