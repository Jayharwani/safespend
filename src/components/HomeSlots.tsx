import { format } from "date-fns";
import { PlusIcon } from "@phosphor-icons/react";
import type { AppData, BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";
import { DateTile } from "./Row";
import { plateCount } from "./Stack";

interface HomeSlotsProps {
  on: boolean;
  data: AppData;
  projection: BudgetProjection;
  onAddBill: () => void;
  onPlan: () => void;
}

/** What sits above and below the stack on Home. */
export default function HomeSlots({ on, data, projection, onAddBill, onPlan }: HomeSlotsProps) {
  const { upcomingBills, laterBills, nextPayday, daysUntilPayday: days, status } = projection;
  const when = days === 0 ? "today" : days === 1 ? "in 1 day" : `in ${days} days`;
  const slot = on ? "slot on" : "slot";
  const stackHeight = 252 + (plateCount(upcomingBills) - 1) * 64;
  return (
    <>
      <div className={`${slot} slot--bar`} style={{ padding: "0 6px" }} inert={!on}>
        {format(new Date(), "EEEE, MMMM d")}
      </div>
      <div className={slot} style={{ top: `calc(var(--safe-t) + 52px + ${stackHeight + 16}px)` }} inert={!on}>
        {upcomingBills.length === 0 && laterBills.length === 0 && (
          <button type="button" className="btn btn--soft" style={{ marginBottom: 10 }} onClick={onAddBill}>
            <PlusIcon weight="bold" />
            Add your bills so this is right
          </button>
        )}
        {status === "over" && upcomingBills.length > 0 && (
          <button type="button" className="btn" style={{ marginBottom: 8 }} onClick={onPlan}>
            Review your bills
          </button>
        )}
        <button type="button" className="payrow" onClick={onPlan}>
          <DateTile date={nextPayday} />
          <span className="grow">
            <b>Next paycheck</b>
            <span>
              {format(nextPayday, "EEE")}, {when}
            </span>
          </span>
          <span className="val num">+{formatMoney(data.payAmount)}</span>
        </button>
        <div style={{ height: "calc(var(--nav) + var(--safe-b) + 14px)" }} />
      </div>
    </>
  );
}
