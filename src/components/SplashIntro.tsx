import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { easeOut, prefersReducedMotion } from "../lib/motion";
import { stage } from "../stage/stage";
import { goldColumns } from "../stage/layout";
import type { Column } from "../stage/types";

/**
 * The opening: payday lands, bills take their share, what's left is yours.
 * Same coins, same sky as the app behind it, so when it ends the camera just
 * flies on into your own money. No numbers, by design.
 */
const silver = (key: string, count: number, x: number, z: number, icon: Column["icon"]): Column => ({
  key,
  count,
  metal: "silver",
  x,
  z,
  icon,
});
const PAYDAY = goldColumns(26);
const AFTER_BILLS: Column[] = [
  ...goldColumns(12, -1.15),
  silver("bill-0", 7, 0.5, 0.5, "cottage"),
  silver("bill-1", 4, 1.3, -0.45, "bolt"),
  silver("bill-2", 3, 2.05, 0.5, "call"),
];

const LINES = ["Payday lands", "Bills take their share", "What's left is yours"];
type Beat = "loading" | 0 | 1 | 2 | "brand";

export default function SplashIntro({ onDone }: { onDone: () => void }) {
  const [beat, setBeat] = useState<Beat>("loading");
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, f: () => void) => timers.push(setTimeout(() => alive && f(), ms));

    stage.setWeather("clear");
    stage.setView("intro", Math.round(window.innerHeight * 0.72), true);

    stage.whenReady(7000).then((status) => {
      if (!alive) return;
      if (status !== "ready" || prefersReducedMotion()) {
        setBeat("brand");
        stage.setColumns(AFTER_BILLS, { instant: true });
        at(1700, () => done.current());
        return;
      }
      setBeat(0);
      stage.setColumns(PAYDAY, { stagger: 0.075 });
      at(3000, () => {
        setBeat(1);
        stage.setColumns(AFTER_BILLS, { stagger: 0.11 });
      });
      at(5900, () => {
        setBeat(2);
        ["gold-0", "gold-1", "gold-2"].forEach((k) => stage.hop(k));
      });
      at(7800, () => setBeat("brand"));
      at(9700, () => done.current());
    });

    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <motion.div
      className="intro"
      onClick={() => done.current()}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      {beat === "loading" && (
        <div className="loader" role="status" aria-label="Loading Headroom">
          <div className="loader-coin" />
          <div className="loader-shadow" />
        </div>
      )}
      <AnimatePresence>
        {typeof beat === "number" && (
          <motion.p
            key={beat}
            className="intro-line"
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.8, ease: easeOut, delay: 0.25 } }}
            exit={{ opacity: 0, y: -18, transition: { duration: 0.35 } }}
          >
            {LINES[beat]}
          </motion.p>
        )}
        {beat === "brand" && (
          <motion.div
            key="brand"
            className="intro-brand"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: easeOut, delay: 0.15 }}
          >
            <h1>Headroom</h1>
            <p>Know what's safe to spend</p>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        className="intro-skip"
        aria-label="Skip intro"
        onClick={(e) => {
          e.stopPropagation();
          done.current();
        }}
      >
        Skip
      </button>
    </motion.div>
  );
}
