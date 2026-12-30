import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, format } from "date-fns";
import { motion } from "framer-motion";
import type { AppData, Bill, PayFrequency } from "../types";
import { generateId } from "../lib/storage";
import { formatMoney } from "../lib/finance";
import { Icon } from "../lib/icons";
import { easeOut } from "../lib/motion";
import { moneyColumns } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import { BigMoneyInput, clampDay, DateInput, DayInput, Field, FREQUENCIES, MoneyInput } from "./Fields";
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

const STEPS = [
  { title: "What's in your account?", sub: "A rough number is fine. You can change it any time." },
  { title: "When do you get paid?", sub: "Your money has to last until then." },
  { title: "What are your regular bills?", sub: "Silver means it's already spoken for." },
];

const draft = (): DraftBill => ({ id: generateId(), name: "", amount: "", day: "1" });

export default function SetupFlow({ onComplete }: SetupFlowProps) {
  const [step, setStep] = useState(0);
  const [balance, setBalance] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [nextPayday, setNextPayday] = useState(format(addDays(new Date(), 14), "yyyy-MM-dd"));
  const [payFrequency, setPayFrequency] = useState<PayFrequency>("fortnightly");
  const [drafts, setDrafts] = useState<DraftBill[]>(() => [draft()]);
  const mark = useStageView("setup");
  const heading = useRef<HTMLHeadingElement>(null);

  const bills: Bill[] = useMemo(
    () =>
      drafts
        .filter((b) => b.name.trim() && Number(b.amount) > 0)
        .map((b) => ({ id: b.id, name: b.name.trim(), amount: Number(b.amount), dayOfMonth: clampDay(b.day) })),
    [drafts]
  );
  const total = bills.reduce((s, b) => s + b.amount, 0);

  // Coins land as you type, once you pause.
  const live = useMemo(
    () => (Number(balance) > 0 ? moneyColumns(Number(balance), Number(balance) - total, bills) : []),
    [balance, total, bills]
  );
  const [columns, setColumns] = useState(live);
  useEffect(() => {
    const t = setTimeout(() => setColumns(live), 350);
    return () => clearTimeout(t);
  }, [live]);
  useStageScene(columns, "clear");

  const ready = [
    balance !== "" && Number(balance) >= 0,
    Number(payAmount) > 0 && nextPayday !== "",
    true,
  ][step];

  const go = (n: number) => {
    setStep(n);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    if (step < 2) go(step + 1);
    else onComplete({ balance: Number(balance), payAmount: Number(payAmount), nextPayday, payFrequency, bills, welcomeSeen: true });
  };

  const patch = (id: string, p: Partial<DraftBill>) =>
    setDrafts((all) => all.map((b) => (b.id === id ? { ...b, ...p } : b)));

  return (
    <form className="screen" role="main" onSubmit={next}>
      <section className="sky-part on-sky" style={{ paddingTop: "calc(var(--safe-t) + 16px)", height: step === 0 ? "clamp(460px, 68svh, 620px)" : 400 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, height: 48 }}>
          {step > 0 && (
            <button type="button" className="round-btn" style={{ marginLeft: -8 }} onClick={() => go(step - 1)} aria-label="Back">
              <Icon name="arrow_back" />
            </button>
          )}
          <div className="steps" role="img" aria-label={`Step ${step + 1} of 3`}>
            {STEPS.map((_, i) => (
              <span key={i} className={i <= step ? "done" : ""} />
            ))}
          </div>
        </div>

        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: easeOut }}
          style={{ marginTop: 22 }}
        >
          <h1 ref={heading} tabIndex={-1} className="title" style={{ outline: "none", fontSize: 32 }}>
            {STEPS[step].title}
          </h1>
          <p className="lede" style={{ marginTop: 8 }}>{STEPS[step].sub}</p>
          {step === 0 && (
            <div style={{ marginTop: 14 }}>
              <BigMoneyInput label="Account balance" value={balance} onChange={setBalance} autoFocus />
            </div>
          )}
        </motion.div>
        <div ref={mark} className="ground-mark" />
      </section>

      <div className="ground-part" style={{ display: "flex", flexDirection: "column", paddingBottom: "calc(var(--safe-b) + 20px)" }}>
        {step === 1 && (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 20, paddingTop: 12 }}>
            <Field label="Paycheck, after tax">
              {(id) => <MoneyInput id={id} value={payAmount} onChange={setPayAmount} placeholder="2400" />}
            </Field>
            <Field label="Next payday">
              {(id) => <DateInput id={id} value={nextPayday} onChange={setNextPayday} />}
            </Field>
            <div>
              <p className="field-label">How often</p>
              <Segmented label="How often" options={FREQUENCIES} value={payFrequency} onChange={setPayFrequency} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24, paddingTop: 12 }}>
            {drafts.map((b, i) => (
              <div key={b.id} role="group" aria-label={b.name || `Bill ${i + 1}`} style={{ display: "grid", gap: 8 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    className="input"
                    aria-label="Bill name"
                    placeholder={["Rent", "Phone", "Electricity", "Car insurance"][i % 4]}
                    value={b.name}
                    onChange={(e) => patch(b.id, { name: e.target.value })}
                  />
                  {drafts.length > 1 && (
                    <button
                      type="button"
                      className="round-btn"
                      style={{ width: 58, height: 58, borderRadius: 18 }}
                      aria-label={`Remove ${b.name || `bill ${i + 1}`}`}
                      onClick={() => setDrafts(drafts.filter((d) => d.id !== b.id))}
                    >
                      <Icon name="delete" size={22} />
                    </button>
                  )}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 132px", gap: 8 }}>
                  <MoneyInput label="Amount" placeholder="Amount" value={b.amount} onChange={(v) => patch(b.id, { amount: v })} />
                  <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 18, top: 0, lineHeight: "58px", color: "var(--ink-faint)", pointerEvents: "none" }}>
                      Day
                    </span>
                    <div className="day-pad">
                      <DayInput label="Day of the month it's due" value={b.day} onChange={(v) => patch(b.id, { day: v })} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn--soft" onClick={() => setDrafts([...drafts, draft()])}>
              <Icon name="add" />
              Add another bill
            </button>
          </div>
        )}

        <div style={{ marginTop: "auto", paddingTop: 24 }}>
          {step === 2 && bills.length > 0 && (
            <p style={{ textAlign: "center", marginBottom: 14, color: "var(--ink-soft)" }}>
              <b className="num" style={{ color: "var(--ink)", fontWeight: 650 }}>{formatMoney(total)}</b> in bills each month
            </p>
          )}
          <button type="submit" disabled={!ready} className="btn">
            {step < 2 ? "Continue" : "See my number"}
          </button>
          <p className="note" style={{ textAlign: "center", marginTop: 14 }}>
            Everything stays on this device.
          </p>
        </div>
      </div>
    </form>
  );
}
