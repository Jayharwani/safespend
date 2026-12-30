import type { AppData } from "../types";
import type { Answer, Due } from "../logic/today";

/** Every sheet there is. */
export type SheetName =
  | { kind: "spend" }
  | { kind: "editSpend"; id: string }
  | { kind: "why" }
  | { kind: "balance" }
  | { kind: "payday" }
  | { kind: "pay" }
  | { kind: "bill"; name?: string }
  | { kind: "editBill"; bill: Pick<Due, "id" | "once"> }
  | { kind: "currency" }
  | { kind: "week" }
  | { kind: "wipe" };

export interface SheetProps {
  data: AppData;
  today: Date;
  answer: Answer;
  /** Saves, closes the sheet and says what happened, with Undo. */
  act: (text: string, next: AppData) => void;
  /** Another sheet in place of this one. */
  open: (sheet: SheetName) => void;
  close: () => void;
}
