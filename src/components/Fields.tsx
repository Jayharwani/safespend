import { useId, type ReactNode } from "react";
import { format, isToday, parseISO } from "date-fns";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import { currencySymbol } from "../lib/finance";
import type { PayFrequency } from "../types";

export const FREQUENCIES: { value: PayFrequency; label: string; short: string }[] = [
  { value: "weekly", label: "Every week", short: "Weekly" },
  { value: "fortnightly", label: "Every 2 weeks", short: "2 weeks" },
  { value: "monthly", label: "Every month", short: "Monthly" },
];
export const FREQUENCY_OPTIONS = FREQUENCIES.map((f) => ({ value: f.value, label: f.short }));

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {hint && (
        <p className="muted small" style={{ margin: "6px 2px 0" }}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface InputProps {
  value: string;
  onChange: (v: string) => void;
  id?: string;
  label?: string;
  placeholder?: string;
}

/**
 * Large money entry, set in the same type as the number on Home. In a sheet,
 * it takes the focus once the sheet has slid in.
 */
export function BigMoneyInput({ value, onChange, id, label, placeholder = "0" }: InputProps) {
  // Shrinks once the amount would no longer fit the line.
  const ems = Math.max(value.length, 3) * 0.62 + 0.7;
  const fontSize = `min(64px, calc((100cqw - 48px) / ${ems}))`;
  return (
    <div className="money num" style={{ fontSize, alignItems: "center" }}>
      <span aria-hidden="true">{currencySymbol()}</span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-first
      />
    </div>
  );
}

export function MoneyInput({ value, onChange, id, label, placeholder = "0" }: InputProps) {
  return (
    <div className="box num">
      <span aria-hidden="true">{currencySymbol()}</span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function TextInput({ value, onChange, id, label, placeholder }: InputProps) {
  return (
    <div className="box">
      <input
        id={id}
        type="text"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export const isoDay = (d: Date) => format(d, "yyyy-MM-dd");
export const today = () => isoDay(new Date());

interface DateInputProps extends InputProps {
  /** Drops the weekday, for the narrow half of a row. */
  short?: boolean;
  min?: string;
  max?: string;
}

export function DateInput({ value, onChange, id, short, min, max }: DateInputProps) {
  const date = value ? parseISO(value) : null;
  const text = !date ? "Pick a date" : isToday(date) ? "Today" : format(date, short ? "MMM d" : "EEE, MMM d");
  return (
    <div className="box box--date">
      <span>{text}</span>
      <CalendarBlankIcon />
      {/* Clearing the picker keeps the last date: every date here is needed. */}
      <input
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => e.target.value && onChange(e.target.value)}
      />
    </div>
  );
}

export const clampDay = (v: string | number) => Math.min(31, Math.max(1, Math.floor(Number(v)) || 1));

/** Day of the month. Free typing; only tidied to 1-31 when you leave it. */
export function DayInput({ value, onChange, id, label }: InputProps) {
  return (
    <div className="box num">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={value}
        placeholder="1"
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 2))}
        onBlur={() => value && onChange(String(clampDay(value)))}
      />
    </div>
  );
}
