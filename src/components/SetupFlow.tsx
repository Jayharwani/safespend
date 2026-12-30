import { useEffect, useRef, useState, type FormEvent } from "react";
import { format } from "date-fns";
import { ArrowLeftIcon, PlusIcon } from "@phosphor-icons/react";
import type { AppData, PayFrequency } from "../types";
import { generateId } from "../lib/storage";
import { billDate } from "../lib/finance";
import { BigMoneyInput, clampDay, DateInput, DayInput, Field, FREQUENCY_OPTIONS, MoneyInput, today } from "./Fields";
import Segmented from "./Segmented";

export type SetupStep = 1 | 2 | 3;

/** What's been typed so far. The stack above the form shows it live. */
export interface SetupDraft {
  balance: string;
  payAmount: string;
  nextPayday: string;
  payFrequency: PayFrequency;
  bills: AppData["bills"];
}

interface SetupFlowProps {
  /** null while setup isn't showing, including as it fades out. */
  step: SetupStep | null;
  draft: SetupDraft;
  setDraft: (patch: Partial<SetupDraft>) => void;
  nextPayday: Date;
  /** Little room (see isLow), so the stack above is small. */
  low: boolean;
  onStep: (step: SetupStep | 0) => void;
  onFinish: (bills: AppData["bills"]) => void;
}

const TITLES = { 1: "What’s in your account?", 2: "When is payday?", 3: "Which bills are coming?" };
const COMMON = ["Rent", "Wifi", "Phone", "Insurance", "Car"];

export default function SetupFlow({ step, draft, setDraft, nextPayday, low, onStep, onFinish }: SetupFlowProps) {
  const shown = useRef<SetupStep>(1);
  if (step) shown.current = step;
  const at = shown.current;

  const [name, setName] = useState(COMMON[0]);
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("");
  const [said, setSaid] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const billRow = useRef<HTMLDivElement>(null);

  // Read each new question out, without opening the keyboard over it.
  useEffect(() => {
    if (step) heading.current?.focus({ preventScroll: true });
  }, [step]);

  // Keep the field being typed in above the keyboard.
  useEffect(() => {
    if (step && low) document.activeElement?.scrollIntoView({ block: "nearest" });
  }, [low, step]);

  const ready =
    at === 1
      ? draft.balance !== "" && Number(draft.balance) >= 0
      : at === 2
        ? Number(draft.payAmount) > 0
        : true;

  const toAmount = () => billRow.current?.querySelector("input")?.focus();

  const withBill = () => {
    if (!(Number(amount) > 0)) return null;
    const bill = {
      id: draft.bills.find((b) => b.name === name)?.id ?? generateId(),
      name,
      amount: Number(amount),
      dayOfMonth: clampDay(day),
    };
    return { bill, bills: [...draft.bills.filter((b) => b.name !== name), bill] };
  };

  const addBill = () => {
    const next = withBill();
    if (!next) {
      toAmount();
      return;
    }
    const due = billDate(next.bill.dayOfMonth);
    setDraft({ bills: next.bills });
    setSaid(
      due < nextPayday
        ? `${name} set aside for ${format(due, "MMM d")}`
        : `${name} saved. It is due after payday, so it does not count yet.`
    );
    setAmount("");
    setDay("");
    // Move on, so typing the next bill doesn't replace this one.
    setName(COMMON.find((n) => !next.bills.some((b) => b.name === n)) ?? name);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!step || !ready) return;
    if (step < 3) onStep((step + 1) as SetupStep);
    // A bill that was typed but not added yet still counts.
    else onFinish(withBill()?.bills ?? draft.bills);
  };

  const slot = step ? "slot on" : "slot";
  return (
    <form style={{ display: "contents" }} onSubmit={submit} aria-label="Setup" inert={!step} noValidate>
      <div className={`${slot} slot--bar`}>
        <button
          type="button"
          className="ibtn"
          style={{ marginLeft: -12 }}
          onClick={() => onStep((at - 1) as SetupStep | 0)}
          aria-label="Back"
        >
          <ArrowLeftIcon />
        </button>
        <div className="bars" role="img" aria-label={`Step ${at} of 3`}>
          {[1, 2, 3].map((n) => (
            <i key={n} className={step && n <= at ? "d" : undefined} />
          ))}
        </div>
      </div>

      <div className={`${slot} slot--form`} style={{ top: `calc(var(--safe-t) + ${low ? 150 : 282}px)` }}>
        <h1 ref={heading} tabIndex={-1} style={{ outline: "none" }}>
          {TITLES[at]}
        </h1>

        {at === 1 && (
          <>
            <p className="muted" style={{ margin: "6px 0 14px" }}>
              A rough number is fine.
            </p>
            <BigMoneyInput label="Account balance" value={draft.balance} onChange={(balance) => setDraft({ balance })} />
          </>
        )}

        {at === 2 && (
          <>
            <div className="row2" style={{ marginTop: 20 }}>
              <Field label="Payday">
                {(id) => (
                  <DateInput id={id} value={draft.nextPayday} onChange={(d) => setDraft({ nextPayday: d })} min={today()} />
                )}
              </Field>
              <Field label="Amount">
                {(id) => (
                  <MoneyInput
                    id={id}
                    value={draft.payAmount}
                    onChange={(payAmount) => setDraft({ payAmount })}
                    placeholder="2400"
                  />
                )}
              </Field>
            </div>
            <div style={{ marginTop: 16 }}>
              <p className="label">How often</p>
              <Segmented
                label="How often"
                options={FREQUENCY_OPTIONS}
                value={draft.payFrequency}
                onChange={(payFrequency) => setDraft({ payFrequency })}
              />
            </div>
          </>
        )}

        {at === 3 && (
          <>
            <div className="chips" role="group" aria-label="Bill" style={{ marginTop: 18, marginBottom: 16 }}>
              {COMMON.map((n) => (
                <button key={n} type="button" aria-pressed={n === name}
                  onClick={() => {
                    setName(n);
                    toAmount();
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="row2" ref={billRow}>
              <Field label={`${name} amount`}>{(id) => <MoneyInput id={id} value={amount} onChange={setAmount} />}</Field>
              <Field label="Day of month">{(id) => <DayInput id={id} value={day} onChange={setDay} />}</Field>
            </div>
            <button type="button" className="btn2" style={{ marginTop: 8 }} onClick={addBill}>
              <PlusIcon weight="bold" />
              Add this bill
            </button>
            <p className="muted small" role="status" style={{ textAlign: "center", minHeight: 21 }}>
              {said}
            </p>
          </>
        )}
      </div>

      <div className={`${slot} slot--bottom`}>
        <button type="submit" disabled={!ready} className="btn">
          {at === 3 ? "Finish" : "Continue"}
        </button>
      </div>
    </form>
  );
}
