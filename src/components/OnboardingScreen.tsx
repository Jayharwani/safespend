import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Icon } from "../lib/icons";
import { easeOut } from "../lib/motion";
import { goldColumns, moneyColumns } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import type { Column, Weather } from "../stage/types";

const BILLS = [
  { name: "Rent", amount: 8 },
  { name: "Electricity", amount: 4 },
  { name: "Phone", amount: 3 },
];

const SLIDES: { title: string; body: string; weather: Weather; columns: () => Column[] }[] = [
  {
    title: "Your balance isn't all yours",
    body: "Some of it already belongs to bills you haven't paid yet. That's how people get caught short.",
    weather: "clear",
    columns: () => goldColumns(26),
  },
  {
    title: "Headroom sets the bills aside",
    body: "Silver is spoken for. Gold is what you can really spend before payday, worked out for you every day.",
    weather: "clear",
    columns: () => moneyColumns(26, 11, BILLS),
  },
  {
    title: "You'll see trouble coming",
    body: "When money gets tight the sky changes, so you know before a bill lands and not after.",
    weather: "dusk",
    columns: () => moneyColumns(18, 3, BILLS),
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
  onSkip: () => void;
}

export default function OnboardingScreen({ onComplete, onSkip }: OnboardingScreenProps) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;
  const mark = useStageView("welcome");
  const columns = useMemo(() => slide.columns(), [slide]);
  useStageScene(columns, slide.weather, 0.05);
  const swipe = useRef<number | null>(null);

  const next = () => (last ? onComplete() : setIndex(index + 1));

  return (
    <div
      className="screen"
      role="main"
      style={{ touchAction: "pan-y" }}
      onPointerDown={(e) => {
        swipe.current = e.clientX;
      }}
      onPointerUp={(e) => {
        const dx = e.clientX - (swipe.current ?? e.clientX);
        swipe.current = null;
        if (dx < -56 && !last) setIndex(index + 1);
        if (dx > 56 && index > 0) setIndex(index - 1);
      }}
    >
      <section className="sky-part on-sky" style={{ flex: 1, minHeight: 470 }}>
        <div className="steps" role="img" aria-label={`Page ${index + 1} of 3`} style={{ flex: "none" }}>
          {SLIDES.map((_, i) => (
            <span key={i} className={i <= index ? "done" : ""} />
          ))}
        </div>
        <motion.div
          key={index}
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: easeOut }}
          style={{ marginTop: 28 }}
          aria-live="polite"
        >
          <h1 className="title">{slide.title}</h1>
          <p className="lede">{slide.body}</p>
        </motion.div>
        <div ref={mark} className="ground-mark" />
      </section>

      <div className="ground-part" style={{ flex: "none", paddingTop: 12, paddingBottom: "calc(var(--safe-b) + 16px)" }}>
        <button type="button" onClick={next} className="btn">
          {last ? "Get started" : "Next"}
          {!last && <Icon name="chevron_right" size={22} />}
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="btn btn--quiet"
          style={{ marginTop: 4, visibility: last ? "hidden" : undefined }}
        >
          Skip
        </button>
      </div>
    </div>
  );
}
