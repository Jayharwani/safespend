import { useState } from "react";
import { format } from "date-fns";
import type { EntryType } from "../types";
import { BigMoneyInput, DateInput, Field } from "./Fields";
import Segmented from "./Segmented";
import Sheet from "./Sheet";

export interface SheetEntry {
  name: string;
  amount: number;
  date: string;
  type: EntryType;
}

interface EntrySheetProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (entry: SheetEntry) => void;
}

const COPY: Record<EntryType, { label: string; title: string; example: string; date: string; action: string }> = {
  spend: { label: "Spend", title: "Log a spend", example: "Groceries", date: "When", action: "Log spend" },
  bill: { label: "Bill", title: "Add a one-time bill", example: "Car repair", date: "Due", action: "Add bill" },
  income: { label: "Income", title: "Add income", example: "Refund", date: "When", action: "Add income" },
};
const TYPES = (Object.keys(COPY) as EntryType[]).map((value) => ({ value, label: COPY[value].label }));

export default function EntrySheet({ open, onClose, onSubmit }: EntrySheetProps) {
  const [type, setType] = useState<EntryType>("spend");
  return (
    <Sheet open={open} title={COPY[type].title} onClose={onClose}>
      <EntryForm type={type} setType={setType} onClose={onClose} onSubmit={onSubmit} />
    </Sheet>
  );
}

function EntryForm({
  type,
  setType,
  onClose,
  onSubmit,
}: Omit<EntrySheetProps, "open"> & { type: EntryType; setType: (t: EntryType) => void }) {
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const copy = COPY[type];
  const valid = name.trim() !== "" && Number(amount) > 0 && date !== "";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({ name: name.trim(), amount: Number(amount), date, type });
        setType("spend");
        onClose();
      }}
    >
      <Segmented label="What are you adding?" options={TYPES} value={type} onChange={setType} />
      <BigMoneyInput label="Amount" value={amount} onChange={setAmount} autoFocus />
      <Field label="Name">
        {(id) => (
          <input
            id={id}
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={copy.example}
          />
        )}
      </Field>
      <Field label={copy.date}>{(id) => <DateInput id={id} value={date} onChange={setDate} />}</Field>
      <button type="submit" disabled={!valid} className="btn">
        {copy.action}
      </button>
    </form>
  );
}
