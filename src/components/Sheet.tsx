import { Fragment, useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { Icon } from "../lib/icons";
import { springSoft } from "../lib/motion";

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function Sheet({ open, title, onClose, children }: SheetProps) {
  // Each opening gets fresh contents, even if the last one is still sliding
  // away; otherwise what was typed there would carry over.
  const opening = useRef(0);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current) opening.current += 1;
  wasOpen.current = open;

  return (
    <AnimatePresence>
      {open && (
        <SheetBody title={title} onClose={onClose}>
          <Fragment key={opening.current}>{children}</Fragment>
        </SheetBody>
      )}
    </AnimatePresence>
  );
}

function SheetBody({ title, onClose, children }: Omit<SheetProps, "open">) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const el = panel.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab" || !el) return;
      const stops = el.querySelectorAll<HTMLElement>("button:not(:disabled), input");
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === el)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = "";
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="sheet-wrap">
      <motion.div
        className="scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className="sheet"
        style={{ outline: "none" }}
        drag="y"
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => (info.offset.y > 120 || info.velocity.y > 600) && onClose()}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={springSoft}
      >
        <div className="sheet-head" style={{ touchAction: "none" }} onPointerDown={(e) => drag.start(e)}>
          <h2 id={id} className="section-title" style={{ margin: 0, fontSize: 24 }}>
            {title}
          </h2>
          <button type="button" onClick={onClose} className="round-btn" aria-label="Close">
            <Icon name="close" size={22} />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}
