import { useEffect, useState } from "react";
import { receivePay, setPayday } from "../logic/changes";
import { daysBetween, fromDay } from "../logic/dates";
import { CURRENCIES, exact, money, symbol } from "../logic/money";
import { pieces } from "../logic/pieces";
import { amount } from "../logic/words";
import { shape } from "../shape/shape";
import type { WeekStart } from "../types";
import { Button, List, Row } from "../ui/Basics";
import { Calendar, Every } from "../ui/Calendar";
import { Icon } from "../ui/Icon";
import { Pull } from "../ui/Sheet";
import { AmountStep, preview } from "./AmountStep";
import type { SheetProps } from "./kinds";

/** What is in the account, in words when it is below zero. */
export const account = (balance: number) => (balance < 0 ? `${money(balance)} below zero` : money(balance));

export const ChangeBalance = ({ data, today, act }: SheetProps) => (
  <AmountStep
    title="How much is in your account?"
    start={Math.max(0, data.balance)}
    ok="Save"
    allowZero
    live={(n) => preview({ ...data, balance: n }, today)}
    onDone={(balance) => act("Balance changed", { ...data, balance })}
  />
);

export function ChangePayday({ data, today, answer, act }: SheetProps) {
  const [day, setDay] = useState(answer.payday);
  const [every, setEvery] = useState(data.payFrequency);
  const next = setPayday(data, day, every);
  useEffect(() => {
    preview(next, today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);
  return (
    <>
      <Pull>
        <h2 id="sheet-title" className="head-s">
          When is your next payday?
        </h2>
      </Pull>
      <Calendar today={today} weekStart={data.weekStart} picked={day} onPick={setDay} />
      <Every value={every} onChange={setEvery} />
      <Button wide style={{ marginTop: 16 }} disabled={daysBetween(today, day) < 1} onClick={() => act("Payday changed", next)}>
        Save
      </Button>
    </>
  );
}

/** Payday has come. What came in goes on the balance, and payday moves on. */
export function PayCameIn({ data, today, act }: SheetProps) {
  const payday = fromDay(data.nextPayday);
  const late = daysBetween(payday, today) > 0;
  return (
    <AmountStep
      title={`${late ? `Payday was ${payday.toLocaleDateString("en-US", { weekday: "long" })}.` : "It is payday."} How much came in?`}
      start={data.payAmount}
      ok="Save"
      live={(n) => preview(receivePay(data, n, today), today)}
      onDone={(n) => act("Pay added", receivePay(data, n, today))}
    />
  );
}

/** Tap the shape: it opens, the bills slide out, and a few plain lines explain the number. */
export function Why({ data, answer: a, close, open }: SheetProps) {
  const short = a.state === "short";
  useEffect(() => {
    shape.hideNumber();
    shape.seat({ tilt: -0.62, turn: 0 });
    shape.split(pieces(data.balance, a.due));
    shape.move({ rx: -0.62, ry: 0, rz: 0 }, 150, 0.8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const line = (icon: Parameters<typeof Icon>[0]["name"], text: string, value: string | number) => (
    <Row icon={icon} title={text} end={<span className="label nums">{value}</span>} />
  );
  return (
    <>
      <Pull>
        <h2 id="sheet-title" className="head-s left">
          {short ? `Why you are ${amount(a)} short` : `Where ${amount(a)} comes from`}
        </h2>
      </Pull>
      <List>
        {line("account_balance_wallet", "In your account", account(data.balance))}
        {line("receipt_long", "Kept for bills", money(a.kept))}
        {a.spent > 0 && !short && line("shopping_bag", "Spent today", exact(a.spent))}
        {!short && line("calendar_month", "Days until payday", a.days)}
      </List>
      <p className="quiet">
        {!short
          ? "What is left after bills is shared evenly across the days until payday."
          : a.first
            ? "Your bills before payday add up to more than you have."
            : "Your account is below zero."}
      </p>
      <Button wide onClick={close}>
        Got it
      </Button>
      <Button kind="text" wide onClick={() => { shape.heal(true); open({ kind: "balance" }); }}>
        Change my balance
      </Button>
    </>
  );
}

function Choice<T extends string>({ title, value, options, onPick }: { title: string; value: T; options: [T, string, string?][]; onPick: (v: T, text: string) => void }) {
  return (
    <>
      <Pull>
        <h2 id="sheet-title" className="head-s left">
          {title}
        </h2>
      </Pull>
      <div role="radiogroup" aria-labelledby="sheet-title">
        <List>
          {options.map(([v, text, mark]) => (
            <Row
              key={v}
              title={text}
              on={v === value}
              role="radio"
              aria-checked={v === value}
              end={v === value ? <Icon name="check" /> : <span className="quiet">{mark}</span>}
              onClick={() => onPick(v, text)}
            />
          ))}
        </List>
      </div>
    </>
  );
}

export function ChooseCurrency({ data, today, act, close }: SheetProps) {
  useEffect(() => void preview(data, today), [data, today]);
  return (
    <Choice
      title="Which currency do you use?"
      value={data.currency}
      options={CURRENCIES.map((c) => [c.code, c.name, symbol(c.code)])}
      onPick={(currency) => (currency === data.currency ? close() : act("Currency changed", { ...data, currency }))}
    />
  );
}

export function ChooseWeekStart({ data, today, act, close }: SheetProps) {
  useEffect(() => void preview(data, today), [data, today]);
  const options: [WeekStart, string][] = [["monday", "Monday"], ["sunday", "Sunday"]];
  return (
    <Choice
      title="Which day does your week start?"
      value={data.weekStart}
      options={options}
      onPick={(weekStart) => (weekStart === data.weekStart ? close() : act("Week start changed", { ...data, weekStart }))}
    />
  );
}

export function DeleteEverything({ data, today, close, onDelete }: SheetProps & { onDelete: () => void }) {
  useEffect(() => void preview(data, today), [data, today]);
  return (
    <>
      <Pull>
        <h2 id="sheet-title" className="head-s left" style={{ paddingBottom: 4 }}>
          Delete everything?
        </h2>
      </Pull>
      <p className="quiet" style={{ paddingBottom: 20 }}>
        Your money, bills and spending are removed from this phone. You cannot undo this.
      </p>
      <Button kind="danger" wide onClick={onDelete}>
        Delete everything
      </Button>
      <Button kind="text" wide onClick={close}>
        Keep it
      </Button>
    </>
  );
}
