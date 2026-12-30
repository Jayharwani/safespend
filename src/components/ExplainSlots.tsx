import { useEffect, useLayoutEffect, useRef } from "react";
import type { BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";

interface ExplainSlotsProps {
  on: boolean;
  balance: number;
  projection: BudgetProjection;
  onDone: () => void;
  /** Tells the stack where the sentence ends, so they never touch. */
  onSentence: (end: number) => void;
}

/** How it adds up: one sentence over the spread-out stack. */
export default function ExplainSlots({ on, balance, projection, onDone, onSentence }: ExplainSlotsProps) {
  const slot = on ? "slot on" : "slot";
  const sentence = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (on) sentence.current?.focus({ preventScroll: true });
  }, [on]);
  const top = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = top.current;
    if (!el) return;
    const watch = new ResizeObserver(() => onSentence(el.offsetTop + el.offsetHeight));
    watch.observe(el);
    return () => watch.disconnect();
  }, [onSentence]);

  return (
    <>
      <div ref={top} className={slot} style={{ top: "calc(var(--safe-t) + 14px)", padding: "0 6px" }} inert={!on}>
        <h1 ref={sentence} tabIndex={-1} style={{ outline: "none" }}>
          {formatMoney(balance)} in your account, minus {formatMoney(projection.totalBillsBeforePayday)} for bills, leaves{" "}
          {formatMoney(projection.safeToSpend)}.
        </h1>
      </div>
      <div className={`${slot} slot--bottom`} inert={!on}>
        <button type="button" className="btn" onClick={onDone}>
          Done
        </button>
      </div>
    </>
  );
}
