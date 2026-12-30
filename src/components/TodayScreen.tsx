import { useMemo, type CSSProperties, type ReactNode } from "react";
import { format } from "date-fns";
import { motion, useScroll, useTransform } from "framer-motion";
import type { AppData, BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";
import { billIcon } from "../lib/billIcon";
import { timeGreeting } from "../lib/greeting";
import { WEATHER, columnsFor, MAX_BILL_STACKS } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import AnimatedNumber from "./AnimatedNumber";
import Row, { CoinIcon } from "./Row";
import StackTouch from "./StackTouch";
import TopBar from "./TopBar";

interface TodayScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onEditBalance: () => void;
  banner?: ReactNode;
}

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

export default function TodayScreen({ data, projection, onEditBalance, banner }: TodayScreenProps) {
  const { safeToSpend, dailyAllowance, daysUntilPayday, upcomingBills, paydayLabel, status } = projection;
  const mark = useStageView("home");
  const columns = useMemo(() => columnsFor(projection, data.balance), [projection, data.balance]);
  useStageScene(columns, WEATHER[status]);

  const { scrollY } = useScroll();
  const headY = useTransform(scrollY, [0, 300], [0, 96]);
  const headFade = useTransform(scrollY, [40, 190], [1, 0]);

  const short = safeToSpend < 0;
  const label = short ? `Short before ${paydayLabel}` : `Safe to spend until ${paydayLabel}`;
  const shown = short ? -safeToSpend : safeToSpend;
  const perDay = `${formatMoney(dailyAllowance)} a day for ${days(daysUntilPayday)}`;
  const summary = short
    ? "Bills come to more than your balance."
    : status === "over"
      ? "A bill lands before you can cover it."
      : status === "tight"
        ? `Getting tight: ${perDay}.`
        : `On track: ${perDay}.`;

  const describe = (key: string) => {
    if (key.startsWith("gold")) return `${formatMoney(safeToSpend)} is yours`;
    const i = Number(key.split("-")[1]);
    if (i === MAX_BILL_STACKS - 1 && upcomingBills.length > MAX_BILL_STACKS) {
      const rest = upcomingBills.slice(i);
      return `${rest.length} more bills, ${formatMoney(rest.reduce((s, b) => s + b.amount, 0))}`;
    }
    const b = upcomingBills[i];
    return b ? `${b.name}, ${formatMoney(b.amount)}` : "";
  };

  return (
    <>
      <TopBar label={label} value={formatMoney(shown)} />

      <section className="sky-part on-sky" style={{ height: "clamp(470px, 66svh, 600px)" }}>
        <StackTouch describe={describe} />
        <motion.div style={{ y: headY, opacity: headFade, pointerEvents: "none" }}>
          <p style={{ fontWeight: 500 }}>
            {timeGreeting()}. It's {format(new Date(), "EEEE, MMM d")}.
          </p>
          <h1 style={{ font: "650 19px/1.3 var(--text)", marginTop: 22 }}>{label}</h1>
          <AnimatedNumber
            value={shown}
            format={formatMoney}
            className="figure"
            style={{ "--len": formatMoney(shown).length, margin: "8px 0 14px -4px" } as CSSProperties}
          />
          <p style={{ fontWeight: 550 }}>{summary}</p>
        </motion.div>
        <div ref={mark} className="ground-mark" />
      </section>

      <div className="ground-part ground-part--tabs">
        <div className="legend">
          <span>
            <i className="dot dot--gold" />
            <b>{formatMoney(Math.max(0, safeToSpend))}</b> yours
          </span>
          <span>
            <i className="dot" />
            <b>{formatMoney(projection.totalBillsBeforePayday)}</b> for bills
          </span>
        </div>

        {banner && <div style={{ marginTop: 20 }}>{banner}</div>}

        <section style={{ marginTop: 28 }}>
          <Row
            icon={<CoinIcon gold name="account_balance_wallet" />}
            title="In your account"
            sub="Tap to update"
            value={formatMoney(data.balance)}
            onClick={onEditBalance}
          />
        </section>

        <section style={{ marginTop: 32 }}>
          <h2 className="section-title">Due before payday</h2>
          {upcomingBills.length === 0 ? (
            <p className="note" style={{ fontSize: 16, marginTop: 8 }}>
              Nothing due before {paydayLabel}. It's all yours.
            </p>
          ) : (
            <ul>
              {upcomingBills.map((bill, i) => (
                <li key={`${bill.name}-${bill.dateLabel}-${i}`}>
                  <Row
                    icon={<CoinIcon name={billIcon(bill.name)} />}
                    title={bill.name}
                    sub={format(bill.date, "EEEE, MMM d")}
                    value={formatMoney(bill.amount)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
