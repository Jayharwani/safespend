import { useState, type FormEvent } from "react";
import { addDays, addMonths, parseISO, subDays } from "date-fns";
import type { AppData, EntryType } from "../types";
import { billDate, formatExact, projectBudget, toCents } from "../lib/finance";
import { generateId } from "../lib/storage";
import Effect from "./Effect";
import { BigMoneyInput, DateInput, Field, isoDay, TextInput, today } from "./Fields";
import Segmented from "./Segmented";
import Sheet from "./Sheet";

export type Save = (patch: Partial<AppData>, message: string) => void;

interface EntrySheetProps {
  /** Which kind is being added, or null when closed. */
  type: EntryType | null;
  data: AppData;
  onType: (type: EntryType) => void;
  onClose: () => void;
  onSave: Save;
}

const COPY: Record<EntryType, { label: string; title: string; example: string; date: string; action: string }> = {
  spend: { label: "Spend", title: "Log a spend", example: "Groceries", date: "When", action: "Log spend" },
  bill: { label: "Bill", title: "Add a bill", example: "Phone", date: "Due", action: "Add bill" },
  income: { label: "Income", title: "Add income", example: "Refund", date: "When", action: "Add income" },
};
const TYPES = (Object.keys(COPY) as EntryType[]).map((value) => ({ value, label: COPY[value].label }));

type Often = "monthly" | "once";
export const OFTEN: Record<Often, string> = { monthly: "Every month", once: "One time" };
const OFTEN_OPTIONS = (Object.keys(OFTEN) as Often[]).map((value) => ({ value, label: OFTEN[value] }));

export default function EntrySheet({ type, ...rest }: EntrySheetProps) {
  return (
    <Sheet open={!!type} title={type ? COPY[type].title : ""} onClose={rest.onClose}>
      {type && <EntryForm type={type} {...rest} />}
    </Sheet>
  );
}

function EntryForm({ type, data, onType, onClose, onSave }: EntrySheetProps & { type: EntryType }) {
  const [id] = useState(generateId);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [often, setOften] = useState<Often>("monthly");

  const copy = COPY[type];
  const isBill = type === "bill";
  const monthly = isBill && often === "monthly";
  const date = picked ?? (isBill ? isoDay(addDays(new Date(), 7)) : today());
  // Bills are still to come. Spends and income have already happened.
  const range = isBill
    ? { min: today(), max: monthly ? isoDay(subDays(addMonths(new Date(), 1), 1)) : undefined }
    : { max: today() };

  const value = Number(amount);
  const called = name.trim() || copy.label;
  const day = parseISO(date);

  let patch: Partial<AppData> | null = null;
  if (value > 0) {
    patch = monthly
      ? { bills: [...data.bills, { id, name: called, amount: value, dayOfMonth: day.getDate() }] }
      : { oneOffs: [...data.oneOffs, { id, name: called, amount: value, date, type }] };
    if (!isBill) patch.balance = toCents(data.balance + (type === "spend" ? -value : value));
  }
  const due = monthly ? billDate(day.getDate()) : day;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!patch) return;
    onSave(patch, isBill ? `${called} added` : `${formatExact(value)} ${type === "spend" ? "logged" : "added"}`);
    onClose();
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="sheet-body">
        <Segmented
          label="What are you adding?"
          options={TYPES}
          value={type}
          onChange={(t) => {
            onType(t);
            setPicked(null);
          }}
        />
        <BigMoneyInput label="Amount" value={amount} onChange={setAmount} />
        <div className="row2">
          <Field label="Name">
            {(field) => <TextInput id={field} value={name} onChange={setName} placeholder={copy.example} />}
          </Field>
          <Field label={copy.date}>
            {(field) => <DateInput id={field} value={date} onChange={setPicked} short {...range} />}
          </Field>
        </div>
        {isBill && (
          <div>
            <p className="label">How often</p>
            <Segmented
              label="How often"
              options={OFTEN_OPTIONS}
              value={often}
              onChange={(o) => {
                setOften(o);
                setPicked(null);
              }}
            />
          </div>
        )}
      </div>
      <div className="sheet-foot">
        <Effect data={data} patch={patch} late={isBill && due >= projectBudget(data).nextPayday} />
        <button type="submit" disabled={!patch} className="btn">
          {copy.action}
        </button>
      </div>
    </form>
  );
}
