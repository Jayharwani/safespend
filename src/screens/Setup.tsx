import { useEffect, useRef, type ReactNode } from "react";
import { setPayday } from "../logic/changes";
import { calendarDays, fromDay } from "../logic/dates";
import { pieces } from "../logic/pieces";
import type { SheetName } from "../sheets/kinds";
import { shape } from "../shape/shape";
import type { AppData } from "../types";
import { Button, Wavy } from "../ui/Basics";
import { Calendar, Every } from "../ui/Calendar";
import { Icon } from "../ui/Icon";
import { BILLS } from "../ui/icons";
import { Keypad, Sum } from "../ui/Keypad";
import { asTyped, useKeypad } from "../ui/useKeypad";

export type Step = 1 | 2 | 3;

interface Props {
  /** The question on the screen. It stays the last one while setup fades out. */
  step: Step;
  on: boolean;
  covered: boolean;
  data: AppData;
  today: Date;
  size: string;
  save: (next: AppData) => void;
  open: (s: SheetName) => void;
  onStep: (n: 0 | Step) => void;
  onDone: () => void;
}

/** Three questions. The shape sits above each one and reacts to every answer. */
export function Setup({ step, on, covered, data, onStep, ...rest }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (on) box.current!.focus({ preventScroll: true });
  }, [on, step]);
  const Question = [Balance, Payday, Bills][step - 1];
  return (
    <main className={`ui ${on ? "on" : ""}`} id="setup" ref={box} tabIndex={-1} inert={!on || covered}>
      <div className="prog">
        <Button kind="text" className="hot" style={{ padding: "0 12px" }} aria-label="Back" onClick={() => onStep((step - 1) as 0 | Step)}>
          <Icon name="arrow_back" />
        </Button>
        <Wavy step={step} />
      </div>
      <Question key={step} active={on && !covered} data={data} onStep={onStep} {...rest} />
    </main>
  );
}

type QuestionProps = Omit<Props, "step" | "on" | "covered"> & { active: boolean };

const Foot = ({ children }: { children: ReactNode }) => <div className="foot">{children}</div>;

function Balance({ active, data, size, save, onStep }: QuestionProps) {
  const next = () => {
    if (!active || value === "") return;
    save({ ...data, balance: amount, setupStep: 2 });
    onStep(2);
  };
  const digits = (v: string) => v.replace(".", "").length;
  const { value, amount, hit } = useKeypad(data.balance, () => next(), (v) => shape.grow(digits(v)));
  useEffect(() => {
    if (active) shape.question(1, { digits: digits(asTyped(data.balance)) });
    // Typing is handled as it happens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, size]);
  return (
    <>
      <div className="ask">
        <h1 className="head-s">How much is in your account?</h1>
        <Sum value={value} style={{ marginTop: 8 }} />
      </div>
      <Foot>
        <Keypad className="hot" style={{ margin: "0 0 6px" }} onKey={hit} />
        <Button wide className="hot" disabled={value === ""} onClick={next}>
          Next
        </Button>
      </Foot>
    </>
  );
}

function Payday({ active, data, today, size, save, onStep }: QuestionProps) {
  const day = fromDay(data.nextPayday);
  const picked = day > today ? day : null;
  useEffect(() => {
    if (active) shape.question(2, { six: calendarDays(today, data.weekStart).length > 35 });
  }, [active, size, today, data.weekStart]);
  return (
    <>
      <div className="ask">
        <h1 className="head-s">When is your next payday?</h1>
        <div className="hot">
          <Calendar
            today={today}
            weekStart={data.weekStart}
            picked={picked}
            onPick={(d) => {
              save(setPayday(data, d, data.payFrequency));
              shape.turnDay();
            }}
          />
          <Every value={data.payFrequency} onChange={(payFrequency) => save({ ...data, payFrequency })} />
        </div>
      </div>
      <Foot>
        <Button
          wide
          className="hot"
          disabled={!picked}
          onClick={() => {
            save({ ...data, setupStep: 3 });
            onStep(3);
          }}
        >
          Next
        </Button>
      </Foot>
    </>
  );
}

function Bills({ active, data, size, open, onDone }: QuestionProps) {
  useEffect(() => {
    if (active) shape.question(3, { pieces: pieces(data.balance, data.bills) });
  }, [active, size, data.balance, data.bills]);
  return (
    <>
      <div className="ask">
        <h1 className="head-s">Which bills do you pay?</h1>
        <div className="tiles hot">
          {Object.entries(BILLS).map(([name, icon]) => {
            const has = data.bills.some((b) => b.name === name);
            return (
              <button key={name} type="button" className={`tile ${has ? "on" : ""}`} onClick={() => open({ kind: "bill", name })}>
                <Icon name={icon} fill={has} />
                {name}
                {has && (
                  <>
                    <Icon name="check" className="ok" />
                    <span className="aloud">added</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <Foot>
        <Button wide className="hot" onClick={onDone}>
          {data.bills.length ? "Done" : "I have no bills"}
        </Button>
      </Foot>
    </>
  );
}
