import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { shape } from "../shape/shape";

interface Props {
  /** Null when closed. A new key means new content in the same sheet. */
  name: string | null;
  children: ReactNode;
  onClose: () => void;
}

/** The one bottom sheet. It rises, the page clears, and the shape sits above it. */
export function Sheet({ name, children, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const pull = useRef<{ y: number; t: number; by: number } | null>(null);
  const open = name !== null;

  // The content stays while the sheet slides away.
  const [kept, setKept] = useState<ReactNode>(null);
  useEffect(() => {
    if (open) return setKept(children);
    const t = setTimeout(() => setKept(null), 500);
    return () => clearTimeout(t);
  }, [open, children]);

  useLayoutEffect(() => {
    const el = box.current!;
    if (!open) return shape.sheetHeight(0);
    shape.sheetHeight(el.offsetHeight);
    const watch = new ResizeObserver(() => shape.sheetHeight(el.offsetHeight));
    watch.observe(el);
    return () => watch.disconnect();
  }, [open]);

  // Focus goes in, and back to where it was. The rest of the page is inert meanwhile.
  useLayoutEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    opener.current = before instanceof HTMLElement && before !== document.body ? before : null;
    return () => {
      const back = opener.current;
      requestAnimationFrame(() => back?.isConnected && back.focus({ preventScroll: true }));
    };
  }, [open]);
  useEffect(() => {
    const el = box.current!;
    if (open && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  });
  useEffect(() => {
    if (open) box.current!.scrollTop = 0;
  }, [open, name]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  // Pulled down by its top.
  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest("button, .chips")) return;
    if (!(e.target as Element).closest(".pull")) return;
    pull.current = { y: e.clientY, t: e.timeStamp, by: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const p = pull.current;
    if (!p) return;
    p.by = Math.max(0, e.clientY - p.y);
    box.current!.classList.add("held");
    box.current!.style.transform = `translateY(${p.by}px)`;
  };
  const up = (e: PointerEvent) => {
    const p = pull.current;
    if (!p) return;
    pull.current = null;
    box.current!.classList.remove("held");
    box.current!.style.transform = "";
    const fast = p.by > 24 && p.by / Math.max(1, e.timeStamp - p.t) > 0.5;
    if (p.by > 110 || fast) onClose();
  };

  return (
    <>
      <div className={`scrim ${open ? "on" : ""}`} onClick={onClose} aria-hidden="true" />
      <div
        ref={box}
        className={`sheet ${open ? "on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        tabIndex={-1}
        inert={!open}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {open ? children : kept}
      </div>
    </>
  );
}

/** The top of a sheet, with the handle. Pulling here closes it. */
export const Pull = ({ children }: { children?: ReactNode }) => (
  <div className="pull">
    <div className="grab" />
    {children}
  </div>
);
