import type { ReactNode } from "react";
import { format } from "date-fns";
import type { AppData, BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";
import Row, { DateTile } from "./Row";

interface TodayScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onEditBalance: () => void;
  banner?: ReactNode;
}

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

export default function TodayScreen({ data, projection, onEditBalance, banner }: TodayScreenProps) {
  const { safeToSpend, dailyAllowance, daysUntilPayday, upcomingBills, paydayLabel, status } = projection;

  const short = safeToSpend < 0;
  const shown = formatMoney(Math.abs(safeToSpend));
  const perDay = `${formatMoney(dailyAllowance)} a day for ${days(daysUntilPayday)}`;
  const summary = short
    ? "Bills come to more than your balance."
    : status === "over"
      ? "A bill lands before you can cover it."
      : status === "tight"
        ? `Getting tight: ${perDay}.`
        : `On track: ${perDay}.`;

  return (
    <>
      <p className="head" style={{ fontSize: 17, fontWeight: 600, padding: "0 6px" }}>
        {format(new Date(), "EEEE, MMMM d")}
      </p>

      <section style={{ padding: "0 6px" }}>
        <h1 style={{ fontSize: 17, fontWeight: 500, letterSpacing: 0 }}>
          {short ? "You are short by" : `Safe to spend until ${paydayLabel}`}
        </h1>
        <p className={shown.length > 6 ? "big big--long num" : "big num"}>{shown}</p>
        <p style={{ fontSize: 17, fontWeight: 500 }}>{summary}</p>
      </section>

      <div style={{ display: "grid", gap: 10, margin: "22px 0 10px" }}>{banner}</div>

      <ul className="list">
        <li>
          <Row title="In your account" value={formatMoney(data.balance)} onClick={onEditBalance} />
        </li>
        {upcomingBills.map((bill, i) => (
          <li key={`${bill.name}-${bill.dateLabel}-${i}`}>
            <Row
              lead={<DateTile date={bill.date} />}
              title={bill.name}
              sub={format(bill.date, "EEEE")}
              value={formatMoney(-bill.amount)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
