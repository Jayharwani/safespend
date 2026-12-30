import { useEffect, useRef } from "react";

export interface Snack {
  text: string;
  undo?: () => void;
}

/** Says what happened, for four seconds. The region stays on the page so it is read out. */
export function Snackbar({ snack, onDone }: { snack: Snack | null; onDone: () => void }) {
  const last = useRef<Snack | null>(null); // keeps the words while it fades
  if (snack) last.current = snack;
  const shown = last.current;

  useEffect(() => {
    if (!snack) return;
    const t = setTimeout(onDone, 4000);
    return () => clearTimeout(t);
  }, [snack, onDone]);

  return (
    <div className={`snack ${snack ? "on" : ""}`} role="status">
      <span>{shown?.text}</span>
      {shown?.undo && (
        <button type="button" tabIndex={snack ? 0 : -1} onClick={() => { shown.undo!(); onDone(); }}>
          Undo
        </button>
      )}
    </div>
  );
}
