import { useLayoutEffect, useRef, type ReactNode } from "react";

/** A screen that slides in over the stack. While it's off it isn't re-drawn. */
export default function Screen({ on, children }: { on: boolean; children: ReactNode }) {
  const el = useRef<HTMLElement>(null);
  const shown = useRef<ReactNode>(null);
  if (on) shown.current = children;

  useLayoutEffect(() => {
    if (on) el.current?.scrollTo(0, 0);
  }, [on]);

  return (
    <section ref={el} className={on ? "screen on" : "screen"} inert={!on}>
      {shown.current}
    </section>
  );
}
