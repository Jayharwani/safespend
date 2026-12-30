import { useEffect, useRef, useState } from "react";
import { isStill, shape } from "../shape/shape";
import { Button } from "../ui/Basics";

const LINES = ["This is your money.", "Some of it is already for bills.", "Headroom keeps that part aside.", "The rest is yours to spend."];
/** Each line stays until it has been read. A tap moves on. */
const READ = [2100, 2500, 2500];
const LAST = 3;

interface Props {
  on: boolean;
  /** Watched again from Settings. */
  again: boolean;
  /** The real result for the sample money. */
  number: string;
  onStart: () => void;
  onSample: () => void;
}

export function Intro({ on, again, number, onStart, onSample }: Props) {
  const [beat, setBeat] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on) return;
    let left = false;
    shape.introStart();
    void shape.ready.then(() => !left && setBeat(isStill() ? LAST : 0));
    return () => {
      left = true;
      setBeat(-1);
    };
  }, [on]);

  const answer = useRef(number);
  answer.current = number;
  useEffect(() => {
    if (beat < 0) return;
    // With less motion there is only the last step, and it is there at once.
    if (isStill()) for (let i = 0; i < beat; i++) shape.intro(i, answer.current);
    shape.intro(beat, answer.current);
    if (beat === LAST) return;
    const t = setTimeout(() => setBeat(beat + 1), READ[beat]);
    return () => clearTimeout(t);
  }, [beat]);

  const end = beat === LAST;
  return (
    <main
      className={`ui ${on ? "on" : ""} ${end ? "end" : ""}`}
      id="intro"
      ref={box}
      tabIndex={-1}
      inert={!on}
      onClick={(e) => !(e.target as Element).closest("button") && beat >= 0 && !end && setBeat(beat + 1)}
    >
      <div className="brand">Headroom</div>
      <Button kind="text" className="skip hot" onClick={() => setBeat(LAST)} inert={end}>
        Skip
      </Button>
      <div className="lines display">
        {LINES.map((line, i) => (
          <p key={line} className={i === beat ? "on" : ""} aria-hidden="true">
            {line.split(" ").map((word, k) => (
              <span key={k} style={{ "--k": k } as React.CSSProperties}>
                {word}
              </span>
            ))}
          </p>
        ))}
      </div>
      <h1 className="aloud" aria-live="polite">
        {LINES[beat]}
        {end && ` ${number} to spend today.`}
      </h1>
      <p className="more quiet" aria-hidden={!end}>
        Headroom shows you one number: what you can spend today.
      </p>
      <div className="foot" inert={!end}>
        <Button wide className="hot" onClick={onStart}>
          {again ? "Done" : "Get started"}
        </Button>
        {!again && (
          <Button kind="text" wide className="hot" onClick={onSample}>
            Look around with sample money
          </Button>
        )}
      </div>
    </main>
  );
}
