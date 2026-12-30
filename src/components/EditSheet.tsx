import { useState } from "react";
import type { Bill, OneOffEntry, PayFrequency } from "../types";
import { BigMoneyInput, clampDay, DateInput, DayInput, Field, FREQUENCY_OPTIONS, TextInput } from "./Fields";
import Segmented from "./Segmented";
import Sheet from "./Sheet";

export type EditTarget =
  | { kind: "balance"; balance: number }
  | { kind: "paycheck"; payAmount: number; payFrequency: PayFrequency; nextPayday: string }
  | { kind: "bill"; bill: Bill }
  | { kind: "oneOff"; entry: OneOffEntry };

interface EditSheetProps {
  target: EditTarget | null;
  onClose: () => void;
  onSaveBalance: (balance: number) => void;
  onSavePaycheck: (p: { payAmount: number; payFrequency: PayFrequency; nextPayday: string }) => void;
  onSaveBill: (bill: Bill) => void;
  onDeleteBill: (id: string) => void;
  onSaveOneOff: (entry: OneOffEntry) => void;
  onDeleteOneOff: (id: string) => void;
}

function titleFor(t: EditTarget): string {
  if (t.kind === "balance") return "Your balance";
  if (t.kind === "paycheck") return "Your paycheck";
  return t.kind === "oneOff" || t.bill.id ? "Edit bill" : "Add a bill";
}

export default function EditSheet({ target, onClose, ...save }: EditSheetProps) {
  return (
    <Sheet open={!!target} title={target ? titleFor(target) : ""} onClose={onClose}>
      {target && <EditForm target={target} onClose={onClose} {...save} />}
    </Sheet>
  );
}

function EditForm({
  target,
  onClose,
  onSaveBalance,
  onSavePaycheck,
  onSaveBill,
  onDeleteBill,
  onSaveOneOff,
  onDeleteOneOff,
}: EditSheetProps & { target: EditTarget }) {
  const bill = target.kind === "bill" ? target.bill : null;
  const pay = target.kind === "paycheck" ? target : null;
  const oneOff = target.kind === "oneOff" ? target.entry : null;
  const start = target.kind === "balance" ? target.balance : (pay?.payAmount ?? bill?.amount ?? oneOff!.amount);

  const [amount, setAmount] = useState(start ? String(start) : "");
  const [name, setName] = useState(bill?.name ?? oneOff?.name ?? "");
  const [day, setDay] = useState(String(bill?.dayOfMonth ?? 1));
  const [freq, setFreq] = useState<PayFrequency>(pay?.payFrequency ?? "fortnightly");
  const [date, setDate] = useState(pay?.nextPayday ?? oneOff?.date ?? "");

  const valid = bill || oneOff
    ? name.trim() !== "" && Number(amount) > 0
    : amount !== "" && Number.isFinite(Number(amount)) && (!pay || date !== "");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    if (bill) onSaveBill({ id: bill.id, name: name.trim(), amount: Number(amount), dayOfMonth: clampDay(day) });
    else if (oneOff) onSaveOneOff({ ...oneOff, name: name.trim(), amount: Number(amount), date });
    else if (pay) onSavePaycheck({ payAmount: Number(amount), payFrequency: freq, nextPayday: date });
    else onSaveBalance(Number(amount));
    onClose();
  };

  return (
    <form onSubmit={submit}>
      <BigMoneyInput label="Amount" value={amount} onChange={setAmount} autoFocus={!bill || !!bill.id} />

      {bill && (
        <>
          <Field label="Name">
            {(id) => (
              <TextInput id={id} value={name} onChange={setName} placeholder="Rent" autoFocus={!bill.id} />
            )}
          </Field>
          <Field label="Day of the month it's due" hint="Any day from 1 to 31.">
            {(id) => <DayInput id={id} value={day} onChange={setDay} />}
          </Field>
        </>
      )}

      {oneOff && (
        <div className="row2">
          <Field label="Name">{(id) => <TextInput id={id} value={name} onChange={setName} />}</Field>
          <Field label="Due">{(id) => <DateInput id={id} value={date} onChange={setDate} short />}</Field>
        </div>
      )}

      {pay && (
        <>
          <div>
            <p className="label">How often</p>
            <Segmented label="How often" options={FREQUENCY_OPTIONS} value={freq} onChange={setFreq} />
          </div>
          <Field label="Next payday">{(id) => <DateInput id={id} value={date} onChange={setDate} />}</Field>
        </>
      )}

      <div>
        <button type="submit" disabled={!valid} className="btn">
          {bill && !bill.id ? "Add bill" : "Save"}
        </button>
        {(bill?.id || oneOff) && (
          <button
            type="button"
            className="btn2 btn2--short"
            style={{ marginTop: 4 }}
            onClick={() => {
              if (oneOff) onDeleteOneOff(oneOff.id);
              else onDeleteBill(bill!.id);
              onClose();
            }}
          >
            Remove bill
          </button>
        )}
      </div>
    </form>
  );
}
