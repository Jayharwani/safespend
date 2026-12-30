import { useEffect, useRef, useState } from "react";

export type Key = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "." | "<";
export const KEYS = [..."123456789.0<"] as Key[];

/** What is typed after one more key. `fresh` means the amount was already there, so a digit replaces it. */
export function press(v: string, key: Key, fresh = false): string {
  if (key === "<") return v.slice(0, -1);
  if (fresh) v = "";
  if (key === ".") return v.includes(".") ? v : `${v || "0"}.`;
  const [whole, part] = v.split(".");
  if (part !== undefined) return part.length < 2 ? v + key : v;
  if (v === "0") return key;
  return whole.length < 7 ? v + key : v;
}

/** An amount as it would have been typed. */
export const asTyped = (n: number) => (n ? (Number.isInteger(n) ? String(n) : n.toFixed(2)) : "");

/** The amount being typed, with the keys on the screen and the ones on a laptop. */
export function useKeypad(start: number, onEnter: () => void, onKey?: (v: string) => void) {
  const [value, setValue] = useState(() => asTyped(start));
  const fresh = useRef(start > 0);
  const now = useRef(value);

  const hit = (key: Key) => {
    now.current = press(now.current, key, fresh.current);
    fresh.current = false;
    navigator.vibrate?.(4);
    setValue(now.current);
    onKey?.(now.current);
  };

  const latest = useRef({ hit, onEnter });
  latest.current = { hit, onEnter };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key === "Backspace" ? "<" : /^[0-9.]$/.test(e.key) ? (e.key as Key) : null;
      if (key) {
        e.preventDefault();
        latest.current.hit(key);
      } else if (e.key === "Enter" && document.activeElement?.tagName !== "BUTTON") {
        latest.current.onEnter();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  return { value, amount: Number(value) || 0, hit };
}
