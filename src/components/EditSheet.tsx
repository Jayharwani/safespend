import { useState, type FormEvent } from "react";
import { parseISO } from "date-fns";
import type { AppData, Bill, OneOffEntry, PayFrequency } from "../types";
import { billDate, projectBudget } from "../lib/finance";
import Effect from "./Effect";
import type { Save } from "./EntrySheet";
import {
  BigMoneyInput,
  clampDay,
  DateInput,
  DayInput,
  Field,
  FREQUENCY_OPTIONS,
  isoDay,
  TextInput,
  today,
} from "./Fields";
import Segmented from "./Segmented";
import Sheet from "./Sheet";

export type EditTarget =
  | { kind: "balance" }
  | { kind: "paycheck" }
  | { kind: "bill"; bill: Bill }
  | { kind: "oneOff"; entry: OneOffEntry };

interface EditSheetProps {
  target: EditTarget | null;
  data: AppData;
  onClose: () => void;
  onSave: Save;
}

const TITLES: Record<EditTarget["kind"], string> = {
  balance: "Your balance",
  paycheck: "Your paycheck",
  bill: "Edit bill",
  oneOff: "Edit bill",
};

export default function EditSheet({ target, ...rest }: EditSheetProps) {
  return (
    <Sheet open={!!target} title={target ? TITLES[target.kind] : ""} onClose={rest.onClose}>
      {target?.kind === "balance" && <BalanceForm {...rest} />}
      {target?.kind === "paycheck" && <PaycheckForm {...rest} />}
      {target?.kind === "bill" && <BillForm bill={target.bill} {...rest} />}
      {target?.kind === "oneOff" && <BillForm entry={target.entry} {...rest} />}
    </Sheet>
  );
}

type FormProps = Omit<EditSheetProps, "target">;

function BalanceForm({ data, onClose, onSave }: FormProps) {
  const [amount, setAmount] = useState(String(data.balance));
  const valid = amount !== "" && Number.isFinite(Number(amount));
  const patch = valid ? { balance: Number(amount) } : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!patch) return;
    onSave(patch, "Balance updated");
    onClose();
  };
  return (
    <form onSubmit={submit} noValidate>
      <div className="sheet-body">
        <BigMoneyInput label="In your account" value={amount} onChange={setAmount} />
      </div>
      <Foot data={data} patch={patch} />
    </form>
  );
}

function PaycheckForm({ data, onClose, onSave }: FormProps) {
  const [amount, setAmount] = useState(String(data.payAmount || ""));
  const [payFrequency, setFrequency] = useState<PayFrequency>(data.payFrequency);
  const [nextPayday, setPayday] = useState(() => isoDay(projectBudget(data).nextPayday));
  const patch = Number(amount) > 0 ? { payAmount: Number(amount), payFrequency, nextPayday } : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!patch) return;
    onSave(patch, "Paycheck updated");
    onClose();
  };
  return (
    <form onSubmit={submit} noValidate>
      <div className="sheet-body">
        <BigMoneyInput label="Amount" value={amount} onChange={setAmount} />
        <Field label="Payday">
          {(id) => <DateInput id={id} value={nextPayday} onChange={setPayday} min={today()} />}
        </Field>
        <div>
          <p className="label">How often</p>
          <Segmented label="How often" options={FREQUENCY_OPTIONS} value={payFrequency} onChange={setFrequency} />
        </div>
      </div>
      <Foot data={data} patch={patch} />
    </form>
  );
}

/** A monthly bill has a day of the month; a one-time bill has a date. */
function BillForm({ bill, entry, data, onClose, onSave }: FormProps & { bill?: Bill; entry?: OneOffEntry }) {
  const was = (bill ?? entry)!;
  const [amount, setAmount] = useState(String(was.amount));
  const [name, setName] = useState(was.name);
  const [day, setDay] = useState(String(bill?.dayOfMonth ?? ""));
  const [date, setDate] = useState(entry?.date ?? "");

  const called = name.trim() || was.name || "Bill";
  const value = Number(amount);
  const patch: Partial<AppData> | null = !(value > 0)
    ? null
    : bill
      ? {
          bills: data.bills.map((b) =>
            b.id === bill.id ? { ...b, name: called, amount: value, dayOfMonth: clampDay(day) } : b
          ),
        }
      : { oneOffs: data.oneOffs.map((e) => (e.id === was.id ? { ...e, name: called, amount: value, date } : e)) };
  const due = bill ? billDate(clampDay(day)) : parseISO(date);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!patch) return;
    onSave(patch, `${called} updated`);
    onClose();
  };
  const remove = () => {
    onSave(
      bill
        ? { bills: data.bills.filter((b) => b.id !== bill.id) }
        : { oneOffs: data.oneOffs.filter((e) => e.id !== was.id) },
      `${was.name || "Bill"} removed`
    );
    onClose();
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="sheet-body">
        <BigMoneyInput label="Amount" value={amount} onChange={setAmount} />
        <div className="row2">
          <Field label="Name">{(id) => <TextInput id={id} value={name} onChange={setName} />}</Field>
          {bill ? (
            <Field label="Day of month">{(id) => <DayInput id={id} value={day} onChange={setDay} />}</Field>
          ) : (
            <Field label="Due">
              {(id) => <DateInput id={id} value={date} onChange={setDate} short min={today()} />}
            </Field>
          )}
        </div>
      </div>
      <Foot data={data} patch={patch} late={due >= projectBudget(data).nextPayday} onRemove={remove} />
    </form>
  );
}

interface FootProps {
  data: AppData;
  patch: Partial<AppData> | null;
  late?: boolean;
  onRemove?: () => void;
}

function Foot({ data, patch, late, onRemove }: FootProps) {
  return (
    <div className="sheet-foot">
      <Effect data={data} patch={patch} late={late} />
      <button type="submit" disabled={!patch} className="btn">
        Save
      </button>
      {onRemove && (
        <button type="button" className="btn2 btn2--short" style={{ marginBottom: -10 }} onClick={onRemove}>
          Remove
        </button>
      )}
    </div>
  );
}
