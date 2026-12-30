import { Fragment, useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useDragControls, useIsPresent } from "framer-motion";
import { XIcon } from "@phosphor-icons/react";
import { slide } from "../lib/motion";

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
  const present = useIsPresent();
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = panel.current;
    el?.focus({ preventScroll: true });

    // Only once it has slid in, so the keyboard doesn't push it around.
    const settled = setTimeout(() => {
      const field = el?.querySelector<HTMLInputElement>("input[data-first]");
      if (!field || document.activeElement !== el) return;
      field.focus();
      field.select();
    }, 420);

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
    // The keyboard opening makes the sheet shorter: keep the field in view.
    const onResize = () => {
      const at = document.activeElement;
      if (at?.tagName === "INPUT" && el?.contains(at)) at.scrollIntoView({ block: "nearest" });
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(settled);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    // Out of reach while it slides away, so a second tap can't save twice.
    <div className="sheet-wrap" inert={!present}>
      <motion.div
        className="scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.26 }}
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
        drag="y"
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => (info.offset.y > 120 || info.velocity.y > 600) && onClose()}
        initial={{ y: "104%" }}
        animate={{ y: 0 }}
        exit={{ y: "104%" }}
        transition={slide}
      >
        <div className="sheet-top" onPointerDown={(e) => drag.start(e)}>
          <div className="grab" />
          <div className="sheet-head">
            <h2 id={id}>{title}</h2>
            <button type="button" onClick={onClose} className="ibtn" aria-label="Close">
              <XIcon />
            </button>
          </div>
        </div>
        {children}
      </motion.div>
    </div>
  );
}
