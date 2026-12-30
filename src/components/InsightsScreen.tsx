import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { AppData } from "../types";
import { formatMoney } from "../lib/finance";
import { aggregateSpends } from "../lib/insights";
import { Icon } from "../lib/icons";
import { chartColumns, chartStep } from "../stage/layout";
import { useHas3D, useStageScene, useStageView } from "../stage/hooks";
import Segmented from "./Segmented";

type Range = "week" | "month";

/** Your spending as a bar chart, where every bar is a stack of real coins. */
export default function InsightsScreen({ data, onBack }: { data: AppData; onBack: () => void }) {
  const [range, setRange] = useState<Range>("week");
  const [selected, setSelected] = useState<number | null>(null);
  const [width, setWidth] = useState(window.innerWidth);
  const has3D = useHas3D();
  const mark = useStageView("insights");

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const agg = useMemo(() => aggregateSpends(data.oneOffs, range), [data.oneOffs, range]);
  const active = selected ?? agg.bars.length - 1;
  const columns = useMemo(() => chartColumns(agg.bars.map((b) => b.amount), active), [agg, active]);
  useStageScene(columns, "clear", 0.02);

  const max = Math.max(...agg.bars.map((b) => b.amount), 1);
  const step = chartStep(agg.bars.length, width);
  const delta = agg.total - agg.prevTotal;
  const amount = selected === null ? agg.total : agg.bars[active].amount;
  const empty = agg.total === 0 && agg.prevTotal === 0;

  const compare =
    agg.prevTotal === 0
      ? `Nothing was logged in ${agg.prevLabel}, so there's no comparison yet.`
      : delta === 0
        ? `The same as ${agg.prevLabel}.`
        : `${formatMoney(Math.abs(delta))} ${delta < 0 ? "less" : "more"} than ${agg.prevLabel}.`;
  const advice =
    agg.prevTotal === 0 || delta === 0
      ? ""
      : delta > 0
        ? "A quiet day or two would even it out."
        : "You've got a little more room.";

  return (
    <div className="screen" role="main">
      <section className="sky-part on-sky" style={{ height: 530, paddingTop: "calc(var(--safe-t) + 16px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginLeft: -8 }}>
          <button type="button" onClick={onBack} className="round-btn" aria-label="Back to menu">
            <Icon name="arrow_back" />
          </button>
          <h1 style={{ font: "650 19px/1.2 var(--text)" }}>Spending patterns</h1>
        </div>

        <div aria-live="polite" style={{ marginTop: 20 }}>
          <p style={{ fontWeight: 550 }}>
            {selected === null ? `Spent ${agg.periodLabel}` : `Spent ${agg.bars[active].sublabel}`}
          </p>
          <p
            className="figure"
            style={{ "--len": Math.max(5, formatMoney(amount).length), marginTop: 6 } as CSSProperties}
          >
            {formatMoney(amount)}
          </p>
        </div>

        <div ref={mark} className="ground-mark" style={{ bottom: 64 }} />

        <div className="chart" style={{ "--step": `${step}px` } as CSSProperties}>
          {agg.bars.map((bar, i) => (
            <button
              key={`${range}-${i}`}
              type="button"
              aria-pressed={selected === i}
              aria-label={`${bar.sublabel}: ${formatMoney(bar.amount)}`}
              onClick={() => setSelected(selected === i ? null : i)}
            >
              {!has3D && <i style={{ height: `${(bar.amount / max) * 60}%` }} data-active={i === active} />}
              <span className="chart-day">{bar.label}</span>
              <span className="chart-amt num">{bar.amount > 0 ? formatMoney(bar.amount) : "\u00a0"}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="ground-part" style={{ paddingTop: 20, paddingBottom: "calc(var(--safe-b) + 32px)" }}>
        <Segmented
          label="Period"
          options={[
            { value: "week", label: "7 days" },
            { value: "month", label: "4 weeks" },
          ]}
          value={range}
          onChange={(r) => {
            setRange(r);
            setSelected(null);
          }}
        />
        {empty ? (
          <p className="lede" style={{ marginTop: 24 }}>
            Nothing logged yet. Add a spend from Home and it stacks up here.
          </p>
        ) : (
          <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 26 }}>
            <span className="glyph">
              <Icon name={agg.prevTotal === 0 ? "bar_chart" : delta > 0 ? "trending_up" : "trending_down"} />
            </span>
            <p style={{ flex: 1 }}>
              <b style={{ fontWeight: 650 }}>{compare}</b>{" "}
              {advice}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
