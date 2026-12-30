import type { BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";

interface PaydayScreenProps {
  projection: BudgetProjection;
  onDismiss: () => void;
}

export default function PaydayScreen({ projection, onDismiss }: PaydayScreenProps) {
  const shown = formatMoney(Math.max(0, projection.safeToSpend));
  return (
    <>
      <div className="head">
        <h1>It's payday</h1>
      </div>
      <p style={{ fontSize: 17, fontWeight: 500 }}>Safe to spend until {projection.paydayLabel}</p>
      <p className="big num" style={{ margin: "8px 0 28px -4px" }}>{shown}</p>
      <button type="button" onClick={onDismiss} className="btn">
        Go to Home
      </button>
    </>
  );
}
