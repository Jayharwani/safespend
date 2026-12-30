import type { BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";

interface ExplainSlotsProps {
  on: boolean;
  balance: number;
  projection: BudgetProjection;
  onDone: () => void;
}

/** How it adds up: one sentence over the spread-out stack. */
export default function ExplainSlots({ on, balance, projection, onDone }: ExplainSlotsProps) {
  const slot = on ? "slot on" : "slot";
  return (
    <>
      <div className={slot} style={{ top: "calc(var(--safe-t) + 14px)", padding: "0 6px" }} inert={!on}>
        <h1>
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
