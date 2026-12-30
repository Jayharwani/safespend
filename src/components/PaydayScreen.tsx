import type { BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";

interface PaydayScreenProps {
  projection: BudgetProjection;
  onDismiss: () => void;
}

export default function PaydayScreen({ projection, onDismiss }: PaydayScreenProps) {
  const shown = formatMoney(Math.max(0, projection.safeToSpend));
  return (
    <main className="screen screen--full">
      <div className="head">
        <h1>It's payday</h1>
      </div>
      <p style={{ fontSize: 17, fontWeight: 500 }}>Safe to spend until {projection.paydayLabel}</p>
      <p className={shown.length > 6 ? "big big--long num" : "big num"}>{shown}</p>
      <button type="button" onClick={onDismiss} className="btn" style={{ marginTop: "auto" }}>
        Go to Home
      </button>
    </main>
  );
}
