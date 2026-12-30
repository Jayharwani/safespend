import { useMemo, useState } from "react";
import { exact, money } from "../logic/money";
import { fromDay, weekday } from "../logic/dates";
import { spending } from "../logic/spending";
import type { SheetName } from "../sheets/kinds";
import type { AppData } from "../types";
import { Group, List, Row } from "../ui/Basics";
import { spendIcon } from "../ui/icons";

type Range = "week" | "month";

/** One total, one line of words, one chart. Tap a bar to see that day. */
export function Spending({ on, covered, data, today, open }: { on: boolean; covered: boolean; data: AppData; today: Date; open: (s: SheetName) => void }) {
  const [range, setRange] = useState<Range>("week");
  const [picked, setPicked] = useState<number | null>(null);
  const s = useMemo(() => spending(data, range, today), [data, range, today]);

  // Until a bar is tapped: this week, or the last day something was spent.
  const lastDay = s.bars.findLastIndex((b) => b.spends.length > 0);
  const pick = picked ?? (range === "month" || lastDay < 0 ? s.bars.length - 1 : lastDay);
  const bar = s.bars[pick];
  const most = Math.max(1, ...s.bars.map((b) => b.total));
  const total = money(s.total);

  return (
    <main className={`scr plain ${on ? "on" : ""}`} id="spending" tabIndex={-1} inert={!on || covered}>
      <h1 className="headline" style={{ height: 60 }}>
        Spending
      </h1>
      {s.empty ? (
        <p className="quiet" style={{ padding: 8 }}>
          What you add shows up here, day by day.
        </p>
      ) : (
        <>
          <Group
            label="Show"
            value={range}
            options={[["week", "Week"], ["month", "Month"]]}
            onChange={(r) => {
              setRange(r);
              setPicked(null);
            }}
            style={{ margin: "4px 0 24px" }}
          />
          <p className={`total nums ${total.length > 9 ? "long" : ""}`}>{total}</p>
          <p className="quiet" style={{ padding: "0 8px" }}>
            {s.words}
          </p>
          <div className="chart" style={{ "--n": s.bars.length } as React.CSSProperties}>
            {s.bars.map((b, i) => (
              <button key={i} type="button" className={i === pick ? "on" : ""} aria-pressed={i === pick} aria-label={`${b.long}, ${money(b.total)}`} onClick={() => setPicked(i)}>
                <i style={{ "--h": b.total ? Math.max(8, (b.total / most) * 160) : 3 } as React.CSSProperties} />
                <span className="small">{b.short}</span>
              </button>
            ))}
          </div>
          <h2 className="title picked">
            <span>{bar.long}</span>
            <span className="nums">{exact(bar.total)}</span>
          </h2>
          {bar.spends.length ? (
            <List>
              {bar.spends.map((e) => (
                <Row
                  key={e.id}
                  icon={spendIcon(e.name)}
                  title={e.name}
                  note={range === "month" && weekday(fromDay(e.date))}
                  end={<span className="nums">{exact(e.amount)}</span>}
                  onClick={() => open({ kind: "editSpend", id: e.id })}
                />
              ))}
            </List>
          ) : (
            <p className="quiet" style={{ padding: "0 8px" }}>
              Nothing spent.
            </p>
          )}
        </>
      )}
    </main>
  );
}
