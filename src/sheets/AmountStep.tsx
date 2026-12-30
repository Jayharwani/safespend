import { useEffect, type ReactNode } from "react";
import { calc } from "../logic/today";
import { amount as amountOf } from "../logic/words";
import { shape } from "../shape/shape";
import type { AppData } from "../types";
import { Button } from "../ui/Basics";
import { Keypad, Sum } from "../ui/Keypad";
import { useKeypad } from "../ui/useKeypad";
import { Pull } from "../ui/Sheet";

/** The shape shows what today would be with this change, before it is saved. */
export function preview(next: AppData, today: Date) {
  const a = calc(next, today);
  shape.show(amountOf(a), a.state === "short" ? "short" : "left today", true);
  shape.dress(a.state);
  shape.seat();
  return a;
}

interface Props {
  title: string;
  /** The title is only for screen readers when the sheet speaks for itself. */
  quietTitle?: boolean;
  start?: number;
  ok: string;
  /** An account can be at zero, a spend cannot. */
  allowZero?: boolean;
  chips?: ReactNode;
  extra?: ReactNode;
  live?: (n: number) => void;
  onDone: (n: number) => void;
}

/** One step for every amount: a spend, a bill, the balance, the pay. */
export function AmountStep({ title, quietTitle, start = 0, ok, allowZero, chips, extra, live, onDone }: Props) {
  const done = () => ready && onDone(amount);
  const { value, amount, hit } = useKeypad(start, () => done());
  const ready = amount > 0 || (!!allowZero && value !== "");

  useEffect(() => {
    if (live) live(amount);
    else shape.seat();
    // Only when the amount changes. The rest stays the same while the sheet is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount]);

  return (
    <>
      <Pull>
        <h2 id="sheet-title" className={quietTitle ? "aloud" : "head-s"}>
          {title}
        </h2>
        <Sum value={value} />
      </Pull>
      {chips}
      <Keypad onKey={hit} />
      <Button wide disabled={!ready} onClick={done}>
        {ok}
      </Button>
      {extra}
    </>
  );
}
