import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { stage } from "./stage";
import type { Column, ViewName, Weather } from "./types";

/**
 * Point the camera for this screen. Attach the returned ref to an element whose
 * top edge is where the ground should meet the page.
 */
export function useStageView(view: ViewName) {
  const mark = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    stage.setScroll(0);
    let ground = -1;
    const measure = () => {
      if (!mark.current) return;
      const y = Math.round(mark.current.getBoundingClientRect().top + window.scrollY);
      if (y === ground) return;
      ground = y;
      stage.setView(view, y);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (mark.current?.parentElement) ro.observe(mark.current.parentElement);
    const onScroll = () => stage.setScroll(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [view]);

  return mark;
}

/** Put these stacks, under this sky, on stage while the screen is up. */
export function useStageScene(columns: Column[] | null, weather: Weather, stagger?: number) {
  useEffect(() => {
    if (columns) stage.setColumns(columns, { stagger });
  }, [columns, stagger]);
  useEffect(() => stage.setWeather(weather), [weather]);
}

/** False once we know this device can't draw the 3D scene. */
export function useHas3D() {
  const [on, setOn] = useState(stage.status !== "off");
  useEffect(() => {
    let alive = true;
    stage.whenReady(20000).then((s) => alive && setOn(s !== "off"));
    return () => {
      alive = false;
    };
  }, []);
  return on;
}
