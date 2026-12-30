import type { CurrencyCode } from "../types";

export const CURRENCIES: { code: CurrencyCode; name: string; locale: string }[] = [
  { code: "USD", name: "US dollar", locale: "en-US" },
  { code: "INR", name: "Indian rupee", locale: "en-IN" },
  { code: "GBP", name: "British pound", locale: "en-GB" },
  { code: "EUR", name: "Euro", locale: "en-IE" },
];

// One active currency, so every place that shows money stays simple.
let active = CURRENCIES[0];
export function setCurrency(code: CurrencyCode) {
  active = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

const made = new Map<string, Intl.NumberFormat>();
function format(n: number, digits: number, currency = active): string {
  const key = currency.code + digits;
  let f = made.get(key);
  if (!f) {
    const { locale, code } = currency;
    f = new Intl.NumberFormat(locale, { style: "currency", currency: code, minimumFractionDigits: digits, maximumFractionDigits: digits });
    made.set(key, f);
  }
  return f.format(n);
}

/** Whole money, and never with a minus. The words around it say which way it goes. */
export const money = (n: number) => format(Math.round(Math.abs(n)), 0);

/** What is missing. Rounded up, so it is never less than it should be. */
export const missing = (n: number) => format(Math.ceil(Math.abs(n)), 0);

/** One amount as it was typed: with cents only if there are any. */
export const exact = (n: number) => format(Math.abs(n), Number.isInteger(n) ? 0 : 2);

/** What is being typed on the keypad, so "12." and "12.5" stay as they are. */
export function typed(v: string): string {
  const [whole, part] = (v || "0").split(".");
  return format(Number(whole), 0) + (part === undefined ? "" : `.${part}`);
}

export const symbol = (code: CurrencyCode) =>
  format(0, 0, CURRENCIES.find((c) => c.code === code)).replace(/[\d\s]/g, "");
