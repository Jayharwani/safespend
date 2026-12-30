import { sampleData } from "../lib/sample";

export const INTRO = sampleData();

const LINES = [
  "Your bank shows you this.",
  "But bills have already claimed some.",
  "Headroom shows what you can really spend.",
];

interface IntroSlotsProps {
  on: boolean;
  beat: number;
  onStart: () => void;
  onSample: () => void;
}

export default function IntroSlots({ on, beat, onStart, onSample }: IntroSlotsProps) {
  const slot = on ? "slot on" : "slot";
  return (
    <>
      <div className={slot} style={{ top: "calc(var(--safe-t) + 20px)" }} inert={!on}>
        <h1 className="cap" aria-label={LINES[2]}>
          {LINES.map((line, i) => (
            <span key={line} className={i === beat ? "on" : undefined} aria-hidden="true">
              {line}
            </span>
          ))}
        </h1>
      </div>
      <div className={`${slot} slot--bottom`} inert={!on}>
        <button type="button" className="btn" onClick={onStart}>
          Get started
        </button>
        <button type="button" className="btn2" onClick={onSample}>
          Try it with sample numbers
        </button>
      </div>
    </>
  );
}
