import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, format } from "date-fns";
import { ArrowLeftIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import type { AppData, Bill, PayFrequency } from "../types";
import { generateId } from "../lib/storage";
import { BigMoneyInput, clampDay, DateInput, DayInput, Field, FREQUENCY_OPTIONS, MoneyInput, TextInput } from "./Fields";
import Segmented from "./Segmented";

interface SetupFlowProps {
  onComplete: (data: Partial<AppData>) => void;
}

interface DraftBill {
  id: string;
  name: string;
  amount: string;
  day: string;
}

const TITLES = ["What's in your account?", "When is payday?", "Which bills are coming?"];
const EXAMPLES = ["Rent", "Wifi", "Phone", "Insurance", "Car"];

const draft = (): DraftBill => ({ id: generateId(), name: "", amount: "", day: "1" });

export default function SetupFlow({ onComplete }: SetupFlowProps) {
  const [step, setStep] = useState(0);
  const [balance, setBalance] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [nextPayday, setNextPayday] = useState(format(addDays(new Date(), 14), "yyyy-MM-dd"));
  const [payFrequency, setPayFrequency] = useState<PayFrequency>("fortnightly");
  const [drafts, setDrafts] = useState<DraftBill[]>(() => [draft()]);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const bills: Bill[] = useMemo(
    () =>
      drafts
        .filter((b) => b.name.trim() && Number(b.amount) > 0)
        .map((b) => ({ id: b.id, name: b.name.trim(), amount: Number(b.amount), dayOfMonth: clampDay(b.day) })),
    [drafts]
  );

  const ready = [
    balance !== "" && Number(balance) >= 0,
    Number(payAmount) > 0 && nextPayday !== "",
    true,
  ][step];

  // Read the new question out when the step changes, but not on first load.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (n: number) => {
    moved.current = true;
    setStep(n);
  };

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    if (step < 2) go(step + 1);
    else onComplete({ balance: Number(balance), payAmount: Number(payAmount), nextPayday, payFrequency, bills });
  };

  const patch = (id: string, p: Partial<DraftBill>) =>
    setDrafts((all) => all.map((b) => (b.id === id ? { ...b, ...p } : b)));

  return (
    <form className="screen screen--full" role="main" onSubmit={next}>
      <div className="head">
        {step > 0 && (
          <button
            type="button"
            className="ibtn"
            style={{ marginLeft: -12 }}
            onClick={() => go(step - 1)}
            aria-label="Back"
          >
            <ArrowLeftIcon />
          </button>
        )}
        <div className="bars" role="img" aria-label={`Step ${step + 1} of 3`}>
          {TITLES.map((t, i) => (
            <i key={t} className={i <= step ? "d" : undefined} />
          ))}
        </div>
      </div>

      <div key={step} className="enter">
        <h1 ref={heading} tabIndex={-1} style={{ outline: "none" }}>
          {TITLES[step]}
        </h1>

        {step === 0 && (
          <>
            <p className="muted" style={{ margin: "6px 0 14px" }}>
              A rough number is fine.
            </p>
            <BigMoneyInput label="Account balance" value={balance} onChange={setBalance} autoFocus />
          </>
        )}

        {step === 1 && (
          <>
            <div className="row2" style={{ marginTop: 20 }}>
              <Field label="Payday">{(id) => <DateInput id={id} value={nextPayday} onChange={setNextPayday} />}</Field>
              <Field label="Amount">
                {(id) => <MoneyInput id={id} value={payAmount} onChange={setPayAmount} placeholder="2400" />}
              </Field>
            </div>
            <div style={{ marginTop: 16 }}>
              <p className="label">How often</p>
              <Segmented label="How often" options={FREQUENCY_OPTIONS} value={payFrequency} onChange={setPayFrequency} />
            </div>
          </>
        )}

        {step === 2 && (
          <div style={{ display: "grid", gap: 20, marginTop: 20 }}>
            {drafts.map((b, i) => (
              <div key={b.id} role="group" aria-label={b.name || `Bill ${i + 1}`} style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", gap: 4 }}>
                  <TextInput
                    label="Bill name"
                    placeholder={EXAMPLES[i % EXAMPLES.length]}
                    value={b.name}
                    onChange={(v) => patch(b.id, { name: v })}
                  />
                  {drafts.length > 1 && (
                    <button
                      type="button"
                      className="ibtn"
                      style={{ height: 58 }}
                      aria-label={`Remove ${b.name || `bill ${i + 1}`}`}
                      onClick={() => setDrafts(drafts.filter((d) => d.id !== b.id))}
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
                <div className="row2">
                  <Field label="Amount">
                    {(id) => <MoneyInput id={id} value={b.amount} onChange={(v) => patch(b.id, { amount: v })} />}
                  </Field>
                  <Field label="Day of month">
                    {(id) => <DayInput id={id} value={b.day} onChange={(v) => patch(b.id, { day: v })} />}
                  </Field>
                </div>
              </div>
            ))}
            <button type="button" className="btn2" onClick={() => setDrafts([...drafts, draft()])}>
              <PlusIcon weight="bold" />
              Add another bill
            </button>
          </div>
        )}
      </div>

      <div style={{ marginTop: "auto", paddingTop: 24 }}>
        <button type="submit" disabled={!ready} className="btn">
          {step < 2 ? "Continue" : "Finish"}
        </button>
      </div>
    </form>
  );
}
