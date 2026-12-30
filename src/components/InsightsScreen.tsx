import { useMemo, useState, type CSSProperties } from "react";
import { ArrowLeftIcon, PlusIcon, TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";
import { format, parseISO } from "date-fns";
import type { AppData, BudgetProjection } from "../types";
import { formatExact, formatMoney, formatShort } from "../lib/finance";
import { chartTop, spendingPatterns, type Range } from "../lib/insights";
import Segmented from "./Segmented";

const RANGES = [
  { value: "week" as const, label: "Week" },
  { value: "month" as const, label: "Month" },
];
const PERIOD = {
  week: { now: "Spent in the last 7 days", before: "the week before" },
  month: { now: "Spent in the last 4 weeks", before: "the 4 weeks before" },
};

/** One line that sets what you spend a day against what is safe a day. */
function advice(average: number, p: BudgetProjection): string {
  const spent = `You averaged ${formatMoney(average)} a day.`;
  const safe = formatMoney(p.dailyAllowance);
  if (p.safeToSpend < 0) return `${spent} You are short by ${formatMoney(-p.safeToSpend)} until ${p.paydayLabel}.`;
  if (average <= p.dailyAllowance) return `${spent} Your safe amount is ${safe} a day, so you have room.`;
  if (p.dailyAllowance === 0) return `${spent} You have ${formatMoney(p.safeToSpend)} until ${p.paydayLabel}.`;
  return `${spent} Staying under ${safe} gets you to ${p.paydayLabel}.`;
}

interface InsightsScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onBack: () => void;
  onAddSpend: () => void;
}

export default function InsightsScreen({ data, projection, onBack, onAddSpend }: InsightsScreenProps) {
  const [range, setRange] = useState<Range>("week");
  const [picked, setPicked] = useState<number | null>(null);

  const { bars, total, prevTotal, days } = useMemo(
    () => spendingPatterns(data.oneOffs, range, data.weekStart),
    [data.oneOffs, range, data.weekStart]
  );
  const at = picked ?? bars.length - 1;
  const bar = bars[at];
  const top = chartTop(Math.max(...bars.map((b) => b.amount)));
  const change = total - prevTotal;
  const Trend = change < 0 ? TrendDownIcon : TrendUpIcon;

  const head = (
    <div className="head">
      <button type="button" onClick={onBack} className="ibtn" style={{ marginLeft: -12 }} aria-label="Back to menu">
        <ArrowLeftIcon />
      </button>
      <h1 className="h2" style={{ marginLeft: 4 }}>
        Spending patterns
      </h1>
    </div>
  );

  if (!data.oneOffs.some((e) => e.type === "spend")) {
    return (
      <>
        {head}
        <p className="muted" style={{ margin: "0 6px 20px" }}>
          Log your first spend and it shows up here.
        </p>
        <button type="button" className="btn" onClick={onAddSpend}>
          <PlusIcon weight="bold" />
          Add a spend
        </button>
      </>
    );
  }

  return (
    <>
      {head}
      <Segmented
        label="Period"
        options={RANGES}
        value={range}
        onChange={(r) => {
          setRange(r);
          setPicked(null);
        }}
      />

      <div style={{ padding: "24px 6px 0" }}>
        <p className="muted">{PERIOD[range].now}</p>
        <p className="total num" style={{ "--len": formatMoney(total).length } as CSSProperties}>
          {formatMoney(total)}
        </p>
        {prevTotal > 0 && change !== 0 && (
          <p className={change < 0 ? "change" : "change change--more"}>
            <Trend weight="bold" />
            {formatMoney(Math.abs(change))} {change < 0 ? "less" : "more"} than {PERIOD[range].before}
          </p>
        )}
      </div>

      <div className="chart">
        {[0, 0.5, 1].map((g) => (
          <div key={g} className="grid" style={{ bottom: 28 + 168 * g }} aria-hidden="true">
            <em className="num">{formatShort(top * g)}</em>
          </div>
        ))}
        <div className="cols" role="group" aria-label={range === "week" ? "Days" : "Weeks"}>
          {bars.map((b, i) => (
            <button
              key={`${range}-${i}`}
              type="button"
              aria-pressed={i === at}
              aria-label={`${b.title}, ${formatMoney(b.amount)}`}
              onClick={() => setPicked(i)}
            >
              <i style={{ "--h": (b.amount / top) * 100 } as CSSProperties} />
              <em>{b.label}</em>
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite">
        <div className="sect" style={{ marginTop: 22 }}>
          <h2>{bar.title}</h2>
          <span className="val num">{formatMoney(bar.amount)}</span>
        </div>
        {bar.spends.length > 0 && (
          <ul className="list">
            {bar.spends.map((s) => (
              <li key={s.id}>
                <div className="li li--slim">
                  <span className="grow">
                    <b>{s.name}</b>
                    {range === "month" && <span>{format(parseISO(s.date), "EEE, MMM d")}</span>}
                  </span>
                  <span className="val num">{formatExact(s.amount)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="effect" style={{ marginTop: 14 }}>
        {advice(Math.round(total / days), projection)}
      </p>
    </>
  );
}
