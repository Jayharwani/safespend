import { useId, type ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { currencySymbol } from "../lib/finance";
import { Icon } from "../lib/icons";
import type { PayFrequency } from "../types";

export const FREQUENCIES: { value: PayFrequency; label: string }[] = [
  { value: "weekly", label: "Weekly" },
  { value: "fortnightly", label: "Every 2 weeks" },
  { value: "monthly", label: "Monthly" },
];

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {hint && (
        <p className="note" style={{ marginTop: 8 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface MoneyProps {
  value: string;
  onChange: (v: string) => void;
  id?: string;
  label?: string;
  placeholder?: string;
  autoFocus?: boolean;
}

/** Large money entry, set in the same type as the number on Home. */
export function BigMoneyInput({ value, onChange, id, label, placeholder = "0", autoFocus }: MoneyProps) {
  const size = Math.min(64, 330 / (Math.max(value.length, 3) * 0.66 + 0.7));
  return (
    <div className="amount" style={{ fontSize: size, minHeight: 72, alignItems: "center" }}>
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
        autoFocus={autoFocus}
      />
    </div>
  );
}

export function MoneyInput({ value, onChange, id, label, placeholder = "0", autoFocus }: MoneyProps) {
  return (
    <div className="input num">
      <span aria-hidden="true" style={{ marginRight: 4 }}>
        {currencySymbol()}
      </span>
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
        autoFocus={autoFocus}
      />
    </div>
  );
}

export function DateInput({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return (
    <div className="input date-field">
      <span style={{ flex: 1 }}>{value ? format(parseISO(value), "EEEE, MMM d") : "Pick a date"}</span>
      <Icon name="calendar_month" size={22} />
      <input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export const clampDay = (v: string | number) => Math.min(31, Math.max(1, Math.floor(Number(v)) || 1));

/** Day of the month. Free typing; only tidied to 1-31 when you leave it. */
export function DayInput({ value, onChange, id, label }: { value: string; onChange: (v: string) => void; id?: string; label?: string }) {
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      className="input num"
      aria-label={label}
      value={value}
      placeholder="1"
      onFocus={(e) => e.target.select()}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 2))}
      onBlur={() => onChange(String(clampDay(value)))}
    />
  );
}
