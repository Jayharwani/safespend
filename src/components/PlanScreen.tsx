import { useMemo } from "react";
import { format } from "date-fns";
import type { AppData, Bill, BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";
import { billIcon } from "../lib/billIcon";
import { Icon } from "../lib/icons";
import { WEATHER, columnsFor } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import type { EditTarget } from "./EditSheet";
import { FREQUENCIES } from "./Fields";
import Row, { CoinIcon } from "./Row";
import TopBar from "./TopBar";

interface PlanScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onEdit: (target: EditTarget) => void;
}

const ordinal = (day: number) => format(new Date(2024, 0, day), "do");

export default function PlanScreen({ data, projection, onEdit }: PlanScreenProps) {
  const mark = useStageView("plan");
  const columns = useMemo(() => columnsFor(projection, data.balance), [projection, data.balance]);
  useStageScene(columns, WEATHER[projection.status]);

  const often = FREQUENCIES.find((f) => f.value === data.payFrequency)?.label ?? "";
  const monthly = data.bills.reduce((s, b) => s + b.amount, 0);
  const newBill = (): Bill => ({ id: "", name: "", amount: 0, dayOfMonth: 1 });

  return (
    <>
      <TopBar label="Plan" from={60} />
      <header className="sky-part on-sky" style={{ height: 310 }}>
        <h1 className="title">Plan</h1>
        <div ref={mark} className="ground-mark" style={{ bottom: 100 }} />
      </header>

      <div className="ground-part ground-part--tabs">
        <section>
          <h2 className="section-title">Money in</h2>
          <Row
            icon={<CoinIcon gold name="account_balance_wallet" />}
            title="Balance"
            sub="In your account now"
            value={formatMoney(data.balance)}
            onClick={() => onEdit({ kind: "balance", balance: data.balance })}
          />
          <Row
            icon={<CoinIcon gold name="payments" />}
            title="Paycheck"
            sub={`${often}, next on ${projection.paydayLabel}`}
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
        </section>

        <section style={{ marginTop: 32 }}>
          <h2 className="section-title">Monthly bills</h2>
          {data.bills.length === 0 ? (
            <p className="note" style={{ fontSize: 16, margin: "8px 0 16px" }}>
              Add the regulars, like rent, phone and insurance. Headroom sets that money aside before
              telling you what's safe.
            </p>
          ) : (
            <>
              <p className="note">{formatMoney(monthly)} a month in total</p>
              <ul style={{ marginTop: 6 }}>
                {data.bills.map((bill) => (
                  <li key={bill.id}>
                    <Row
                      icon={<CoinIcon name={billIcon(bill.name)} />}
                      title={bill.name || "Unnamed bill"}
                      sub={`Due on the ${ordinal(bill.dayOfMonth)}`}
                      value={formatMoney(bill.amount)}
                      onClick={() => onEdit({ kind: "bill", bill })}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            className="btn btn--soft"
            style={{ marginTop: 14 }}
            onClick={() => onEdit({ kind: "bill", bill: newBill() })}
          >
            <Icon name="add" />
            Add a bill
          </button>
        </section>
      </div>
    </>
  );
}
