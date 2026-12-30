import { PlusIcon } from "@phosphor-icons/react";
import type { AppData, BudgetProjection, UpcomingBill } from "../types";
import { formatMoney } from "../lib/finance";
import { OFTEN } from "./EntrySheet";
import { FREQUENCIES } from "./Fields";
import Row, { DateTile } from "./Row";

interface PlanScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onBalance: () => void;
  onPaycheck: () => void;
  onBill: (bill: UpcomingBill) => void;
  onAddBill: () => void;
}

export default function PlanScreen({ data, projection, onBalance, onPaycheck, onBill, onAddBill }: PlanScreenProps) {
  const { upcomingBills, laterBills, nextPayday, totalBillsBeforePayday } = projection;
  const often = FREQUENCIES.find((f) => f.value === data.payFrequency)?.label;

  const list = (bills: UpcomingBill[]) => (
    <ul className="list">
      {bills.map((bill) => (
        <li key={bill.id}>
          <Row
            lead={<DateTile date={bill.date} />}
            title={bill.name || "Unnamed bill"}
            sub={bill.oneOff ? OFTEN.once : OFTEN.monthly}
            value={formatMoney(bill.amount)}
            onClick={() => onBill(bill)}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="head">
        <h1>Plan</h1>
      </div>

      <ul className="list">
        <li>
          <Row title="In your account" value={formatMoney(data.balance)} onClick={onBalance} />
        </li>
        <li>
          <Row
            lead={<DateTile date={nextPayday} />}
            title="Paycheck"
            sub={often}
            value={formatMoney(data.payAmount)}
            onClick={onPaycheck}
          />
        </li>
      </ul>

      <div className="sect">
        <h2>Bills before payday</h2>
        <span className="val num">{formatMoney(totalBillsBeforePayday)}</span>
      </div>
      {upcomingBills.length > 0 && list(upcomingBills)}
      <button
        type="button"
        className="btn btn--soft"
        style={{ marginTop: upcomingBills.length ? 14 : 0 }}
        onClick={onAddBill}
      >
        <PlusIcon weight="bold" />
        Add a bill
      </button>

      {laterBills.length > 0 && (
        <>
          <div className="sect">
            <h2>After payday</h2>
          </div>
          {list(laterBills)}
        </>
      )}
    </>
  );
}
