import { typed } from "../logic/money";
import { Icon } from "./Icon";
import { KEYS, type Key } from "./useKeypad";

export function Keypad({ onKey, className = "", style }: { onKey: (k: Key) => void; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`keys ${className}`} style={style}>
      {KEYS.map((k) => (
        <button key={k} type="button" className={`key ${k === "<" ? "alt" : ""}`} aria-label={k === "<" ? "Delete" : k === "." ? "Point" : k} onClick={() => onKey(k)}>
          {k === "<" ? <Icon name="backspace" /> : k}
        </button>
      ))}
    </div>
  );
}

/** The amount being typed. */
export function Sum({ value, style }: { value: string; style?: React.CSSProperties }) {
  const text = typed(value);
  return (
    <p className={`sum ${value ? "" : "zero"} ${text.length > 9 ? "long" : ""}`} style={style} role="status">
      {text}
    </p>
  );
}
