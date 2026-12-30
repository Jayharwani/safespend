import { useEffect, useState } from "react";
import { addBill, changeBill, deleteBill } from "../logic/changes";
import { fromDay } from "../logic/dates";
import type { Due } from "../logic/today";
import { shape } from "../shape/shape";
import type { AppData } from "../types";
import { Button } from "../ui/Basics";
import { Calendar, MonthDays } from "../ui/Calendar";
import { Icon } from "../ui/Icon";
import { BILLS } from "../ui/icons";
import { Pull } from "../ui/Sheet";
import { AmountStep, preview } from "./AmountStep";
import type { SheetProps } from "./kinds";

/** The bill's name inside a sentence. */
const inside = (name: string) => (name === "Other" ? "this bill" : BILLS[name] ? name.toLowerCase() : name);

function DayStep({ name, children }: { name: string; children: React.ReactNode }) {
  useEffect(() => shape.seat(), []);
  return (
    <>
      <Pull>
        <h2 id="sheet-title" className="head-s">
          Which day is {inside(name)} due?
        </h2>
      </Pull>
      {children}
    </>
  );
}

interface AddProps extends SheetProps {
  /** Picked already, in setup. */
  name?: string;
  /** Setup saves without a message, because the tile itself turns green. */
  save?: (next: AppData) => void;
}

/** Which bill, how much, which day. */
export function AddBill({ data, act, name: given, save }: AddProps) {
  const [name, setName] = useState(given);
  const [amount, setAmount] = useState<number | null>(null);
  // Rent is one bill, so picking it again changes it. Other can be many.
  const old = name === "Other" ? undefined : data.bills.find((b) => b.name === name);

  useEffect(() => {
    if (!name) shape.seat();
  }, [name]);

  if (!name) {
    return (
      <>
        <Pull>
          <h2 id="sheet-title" className="head-s">
            Which bill is it?
          </h2>
        </Pull>
        <div className="tiles">
          {Object.entries(BILLS).map(([n, icon]) => (
            <button key={n} type="button" className="tile" onClick={() => setName(n)}>
              <Icon name={icon} />
              {n}
            </button>
          ))}
        </div>
      </>
    );
  }

  const finish = (text: string, next: AppData) => (save ? save(next) : act(text, next));
  if (amount === null) {
    return (
      <AmountStep
        title={`How much is ${inside(name)}?`}
        start={old?.amount}
        ok="Next"
        onDone={setAmount}
        extra={
          save && old && (
            <Button kind="text" wide onClick={() => save(deleteBill(data, { id: old.id, once: false }))}>
              Delete
            </Button>
          )
        }
      />
    );
  }
  return (
    <DayStep name={name}>
      <MonthDays
        picked={old?.dayOfMonth}
        onPick={(day) =>
          old
            ? finish(`${name} changed`, changeBill(data, { id: old.id, once: false }, { amount, day }))
            : finish(`${name} added`, addBill(data, name, amount, day))
        }
      />
    </DayStep>
  );
}

export function EditBill({ data, today, act, bill }: SheetProps & { bill: Pick<Due, "id" | "once"> }) {
  const [choosing, setChoosing] = useState(false);
  const monthly = data.bills.find((b) => !bill.once && b.id === bill.id);
  const once = data.oneOffs.find((e) => bill.once && e.id === bill.id);
  const it = monthly ?? once;
  if (!it) return null;

  const changed = (change: Parameters<typeof changeBill>[2]) => act(`${it.name} changed`, changeBill(data, bill, change));
  if (choosing) {
    return (
      <DayStep name={it.name}>
        {monthly ? (
          <MonthDays picked={monthly.dayOfMonth} onPick={(day) => changed({ day })} />
        ) : (
          <Calendar today={today} weekStart={data.weekStart} picked={fromDay(once!.date)} from={0} onPick={(day) => changed({ day })} />
        )}
      </DayStep>
    );
  }
  return (
    <AmountStep
      title={it.name}
      start={it.amount}
      ok="Save"
      live={(n) => preview(changeBill(data, bill, { amount: n }), today)}
      onDone={(amount) => changed({ amount })}
      extra={
        <div className="duo">
          <Button kind="text" onClick={() => setChoosing(true)}>
            Change day
          </Button>
          <Button kind="text" onClick={() => act(`${it.name} deleted`, deleteBill(data, bill))}>
            Delete
          </Button>
        </div>
      }
    />
  );
}
