import type { PayFrequency, WeekStart } from "../types";
import { calendarDays, daysBetween, weekday } from "../logic/dates";
import { Group } from "./Basics";

interface Props {
  today: Date;
  weekStart: WeekStart;
  picked: Date | null;
  /** The first day that can be chosen, counted from today. */
  from?: number;
  onPick: (d: Date) => void;
}

/** This week and the weeks after it. Days that have passed cannot be chosen. */
export function Calendar({ today, weekStart, picked, from = 1, onPick }: Props) {
  const days = calendarDays(today, weekStart);
  return (
    <div className={`cal ${days.length > 35 ? "six" : ""}`}>
      {days.slice(0, 7).map((d) => (
        <small key={d.getDay()} aria-hidden="true">
          {weekday(d, "short")[0]}
        </small>
      ))}
      {days.map((d) => {
        const n = daysBetween(today, d);
        const on = picked !== null && daysBetween(picked, d) === 0;
        return (
          <button
            key={d.getTime()}
            type="button"
            disabled={n < from}
            className={`${n === 0 ? "now" : ""} ${on ? "on" : ""}`}
            aria-pressed={on}
            aria-label={d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            onClick={() => onPick(d)}
          >
            {d.getDate() === 1 ? <span className="small">{d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span> : d.getDate()}
          </button>
        );
      })}
    </div>
  );
}

const EVERY: [PayFrequency, string][] = [["weekly", "Weekly"], ["fortnightly", "2 weeks"], ["monthly", "Monthly"]];
export const Every = ({ value, onChange }: { value: PayFrequency; onChange: (v: PayFrequency) => void }) => (
  <Group label="How often you are paid" value={value} options={EVERY} onChange={onChange} />
);

/** The day of the month a bill is due. */
export function MonthDays({ picked, onPick }: { picked?: number; onPick: (day: number) => void }) {
  return (
    <div className="cal">
      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
        <button key={d} type="button" className={d === picked ? "on" : ""} aria-pressed={d === picked} aria-label={`Day ${d}`} onClick={() => onPick(d)}>
          {d}
        </button>
      ))}
    </div>
  );
}

