import { format } from "date-fns";
import { PlusIcon } from "@phosphor-icons/react";
import type { AppData, Bill, BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";
import type { EditTarget } from "./EditSheet";
import { FREQUENCIES } from "./Fields";
import Row, { DateTile } from "./Row";

interface PlanScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onEdit: (target: EditTarget) => void;
}

const ordinal = (day: number) => format(new Date(2024, 0, day), "do");

export default function PlanScreen({ data, projection, onEdit }: PlanScreenProps) {
  const often = FREQUENCIES.find((f) => f.value === data.payFrequency)?.label ?? "";
  const monthly = data.bills.reduce((s, b) => s + b.amount, 0);
  const newBill = (): Bill => ({ id: "", name: "", amount: 0, dayOfMonth: 1 });

  return (
    <>
      <div className="head">
        <h1>Plan</h1>
      </div>

      <ul className="list">
        <li>
          <Row
            title="In your account"
            value={formatMoney(data.balance)}
            onClick={() => onEdit({ kind: "balance", balance: data.balance })}
          />
        </li>
        <li>
          <Row
            lead={<DateTile date={projection.nextPayday} />}
            title="Paycheck"
            sub={often}
            value={formatMoney(data.payAmount)}
            onClick={() =>
              onEdit({
                kind: "paycheck",
                payAmount: data.payAmount,
                payFrequency: data.payFrequency,
                nextPayday: format(projection.nextPayday, "yyyy-MM-dd"),
              })
            }
          />
        </li>
      </ul>

      <div className="sect">
        <h2>Monthly bills</h2>
        {data.bills.length > 0 && <span className="val num">{formatMoney(monthly)}</span>}
      </div>
      {data.bills.length === 0 ? (
        <p className="muted" style={{ margin: "0 8px" }}>
          Add the regulars, like rent, phone and insurance. Headroom sets that money aside before telling you
          what's safe.
        </p>
      ) : (
        <ul className="list">
          {data.bills.map((bill) => (
            <li key={bill.id}>
              <Row
                title={bill.name || "Unnamed bill"}
                sub={`Due on the ${ordinal(bill.dayOfMonth)}`}
                value={formatMoney(bill.amount)}
                onClick={() => onEdit({ kind: "bill", bill })}
              />
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="btn btn--soft"
        style={{ marginTop: 14 }}
        onClick={() => onEdit({ kind: "bill", bill: newBill() })}
      >
        <PlusIcon weight="bold" />
        Add a bill
      </button>
    </>
  );
}
