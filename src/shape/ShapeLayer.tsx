import { useLayoutEffect, useRef } from "react";
import { shape } from "./shape";

/** Where the one shape lives. Mounted once, and never rendered again. */
export function ShapeLayer() {
  const body = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLParagraphElement>(null);
  const mounted = useRef(false);

  useLayoutEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    shape.mount({
      phone: body.current!.closest<HTMLElement>(".phone")!, body: body.current!, shade: shade.current!, tags: tags.current!,
      glass: glass.current!, num: num.current!, live: live.current!,
    });
  }, []);

  return (
    <>
      <div aria-hidden="true">
        <div id="shade" ref={shade} />
        <div className="body" ref={body} />
        <div id="tags" ref={tags} />
        <div id="glass" ref={glass}>
          <div id="num" ref={num}>
            <div className="big" />
            <div className="cap" />
          </div>
        </div>
      </div>
      <p className="aloud" aria-live="polite" ref={live} />
    </>
  );
}
