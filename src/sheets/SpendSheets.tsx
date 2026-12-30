import { useRef, useState } from "react";
import { addSpend, changeSpend, deleteSpend } from "../logic/changes";
import { shape } from "../shape/shape";
import { mix } from "../shape/spring.js";
import { Button } from "../ui/Basics";
import { Icon } from "../ui/Icon";
import { SPENDS } from "../ui/icons";
import { AmountStep, preview } from "./AmountStep";
import type { SheetProps } from "./kinds";

export function AddSpend({ data, today, act, onSaved }: SheetProps & { onSaved: () => void }) {
  const [name, setName] = useState("Food");
  const typing = useRef(false);

  return (
    <AmountStep
      title="Add spend"
      quietTitle
      ok="Add spend"
      chips={
        <div className="chips" role="group" aria-label="What was it?">
          {Object.entries(SPENDS).map(([n, icon]) => (
            <button key={n} type="button" className={`chip ${n === name ? "on" : ""}`} aria-pressed={n === name} onClick={() => setName(n)}>
              <Icon name={icon} />
              {n}
            </button>
          ))}
        </div>
      }
      live={(n) => {
        const a = preview(addSpend(data, name, n, today), today);
        if (typing.current) shape.nudge();
        typing.current = true;
        // It gets smaller as there is less left.
        shape.seat({ size: mix(0.8, 1, Math.max(0, Math.min(1, a.left / Math.max(1, a.limit)))) });
      }}
      onDone={(n) => {
        onSaved();
        act(`${name} added`, addSpend(data, name, n, today));
      }}
    />
  );
}

export function EditSpend({ data, today, act, id }: SheetProps & { id: string }) {
  const spend = data.oneOffs.find((e) => e.id === id);
  if (!spend) return null;
  return (
    <AmountStep
      title={spend.name}
      start={spend.amount}
      ok="Save"
      live={(n) => preview(changeSpend(data, id, n), today)}
      onDone={(n) => act(`${spend.name} changed`, changeSpend(data, id, n))}
      extra={
        <Button kind="text" wide onClick={() => act(`${spend.name} deleted`, deleteSpend(data, id))}>
          Delete
        </Button>
      }
    />
  );
}
