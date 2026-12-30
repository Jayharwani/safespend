import { useMemo, useState, type CSSProperties } from "react";
import { ArrowLeftIcon, TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";
import type { AppData } from "../types";
import { formatMoney } from "../lib/finance";
import { aggregateSpends } from "../lib/insights";
import Segmented from "./Segmented";

type Range = "week" | "month";

export default function InsightsScreen({ data, onBack }: { data: AppData; onBack: () => void }) {
  const [range, setRange] = useState<Range>("week");
  const [selected, setSelected] = useState<number | null>(null);

  const agg = useMemo(() => aggregateSpends(data.oneOffs, range), [data.oneOffs, range]);
  const active = selected ?? agg.bars.length - 1;
  const max = Math.max(...agg.bars.map((b) => b.amount), 1);
  const delta = agg.total - agg.prevTotal;
  const amount = formatMoney(selected === null ? agg.total : agg.bars[active].amount);
  const empty = agg.total === 0 && agg.prevTotal === 0;

  const compare =
    agg.prevTotal === 0
      ? `Nothing was logged in ${agg.prevLabel}, so there's no comparison yet.`
      : delta === 0
        ? `The same as ${agg.prevLabel}`
        : `${formatMoney(Math.abs(delta))} ${delta < 0 ? "less" : "more"} than ${agg.prevLabel}`;

  return (
    <main className="screen screen--full">
      <div className="head">
        <button type="button" onClick={onBack} className="ibtn" style={{ marginLeft: -12 }} aria-label="Back to menu">
          <ArrowLeftIcon />
        </button>
        <h1 style={{ fontSize: 20, letterSpacing: "-0.012em", marginLeft: 4 }}>Spending patterns</h1>
      </div>

      <Segmented
        label="Period"
        options={[
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
        ]}
        value={range}
        onChange={(r) => {
          setRange(r);
          setSelected(null);
        }}
      />

      <div aria-live="polite" style={{ padding: "24px 6px 0" }}>
        <p className="muted">
          {selected === null ? `Spent ${agg.periodLabel}` : `Spent ${agg.bars[active].sublabel}`}
        </p>
        <p className="num" style={{ fontSize: 60, fontWeight: 600, letterSpacing: "-0.05em", lineHeight: 1.05 }}>
          {amount}
        </p>
        {empty ? (
          <p>Nothing logged yet. Log a spend from Home and it shows up here.</p>
        ) : (
          <p
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              marginTop: 4,
              fontWeight: 600,
              color: delta > 0 && agg.prevTotal > 0 ? "var(--tight-1)" : "var(--green-700)",
            }}
          >
            {agg.prevTotal > 0 && delta < 0 && <TrendDownIcon weight="bold" />}
            {agg.prevTotal > 0 && delta > 0 && <TrendUpIcon weight="bold" />}
            {compare}
          </p>
        )}
      </div>

      <div className="chart">
        {agg.bars.map((bar, i) => (
          <button
            key={`${range}-${i}`}
            type="button"
            data-active={i === active}
            aria-pressed={selected === i}
            aria-label={`${bar.sublabel}: ${formatMoney(bar.amount)}`}
            onClick={() => setSelected(selected === i ? null : i)}
          >
            <i style={{ "--h": (bar.amount / max) * 100 } as CSSProperties} />
            <em>{bar.label}</em>
          </button>
        ))}
      </div>
    </main>
  );
}
