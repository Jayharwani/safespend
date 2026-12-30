import { useEffect, useRef, useState } from "react";
import { stage } from "../stage/stage";

/**
 * Lets you handle the money: drag sideways to walk around it, tap a stack to
 * hear what it is. A shortcut only; the same facts are in the list below it.
 */
export default function StackTouch({ describe }: { describe: (key: string) => string }) {
  const [key, setKey] = useState<string | null>(null);
  const tag = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!key) return;
    const place = () => {
      const p = stage.above(key);
      if (!p || !tag.current) return;
      const half = tag.current.offsetWidth / 2;
      const x = Math.min(window.innerWidth - half - 12, Math.max(half + 12, p.x));
      tag.current.style.transform = `translate(${x - half}px, ${p.y - 46}px)`;
    };
    place();
    stage.onFrame(place);
    const t = setTimeout(() => setKey(null), 2200);
    return () => {
      stage.onFrame(null);
      clearTimeout(t);
    };
  }, [key]);

  const end = (x: number, y: number) => {
    const s = start.current;
    start.current = null;
    stage.setDrag(0);
    if (!s || s.moved) return;
    const hit = stage.pick(x, y);
    setKey(hit);
    if (hit) stage.hop(hit);
  };

  return (
    <>
      <div
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, touchAction: "pan-y", cursor: "grab" }}
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 6 || Math.abs(e.clientY - s.y) > 6) s.moved = true;
          if (s.moved) stage.setDrag(dx);
        }}
        onPointerUp={(e) => end(e.clientX, e.clientY)}
        onPointerCancel={() => {
          start.current = null;
          stage.setDrag(0);
        }}
      />
      {key && (
        <div ref={tag} className="stack-tag" aria-hidden="true">
          {describe(key)}
        </div>
      )}
    </>
  );
}
