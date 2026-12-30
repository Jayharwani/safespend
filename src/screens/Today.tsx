import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { weekday, when } from "../logic/dates";
import { money } from "../logic/money";
import type { Answer, Due } from "../logic/today";
import { amount, caption, inBar, sentence, spoken } from "../logic/words";
import type { SheetName } from "../sheets/kinds";
import { isStill, shape } from "../shape/shape";
import { Blob, Button } from "../ui/Basics";
import { Icon } from "../ui/Icon";
import { billIcon } from "../ui/icons";

/** The shape behind each bill icon: sides, and how deep the waves are. */
const FORMS: [number, number][] = [[4, 0.1], [6, 0.062], [9, 0.042], [8, 0.05]];
const ROW = 84;

interface Props {
  on: boolean;
  /** A sheet is open, so the shape belongs to the sheet. */
  covered: boolean;
  answer: Answer;
  hasBills: boolean;
  payWaiting: boolean;
  today: Date;
  /** Changes with the size of the phone. */
  size: string;
  /** Goes up each time a spend is saved, to go back to the top. */
  toTop: number;
  open: (sheet: SheetName) => void;
  /** The main button has scrolled away, so the floating one takes over. */
  onFab: (on: boolean) => void;
}

export function Today({ on, covered, answer: a, hasBills, payWaiting, today, size, toTop, open, onFab }: Props) {
  const scr = useRef<HTMLElement>(null);
  const say = useRef<HTMLParagraphElement>(null);
  const own = useRef<HTMLDivElement>(null);
  const road = useRef<HTMLElement>(null);
  const day = useRef<HTMLHeadingElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const [hero, setHero] = useState(shape.hero);
  const [inTop, setInTop] = useState(false);
  const active = on && !covered;

  const noBills = !hasBills && a.state === "good";
  const words = noBills ? "Add your bills so this number is right." : sentence(a, today);

  // A long sentence takes its extra lines from the shape, so "Until payday" still shows.
  useLayoutEffect(() => {
    if (on) setHero(shape.measure(Math.max(0, say.current!.offsetHeight - 72)));
  }, [on, size, words]);

  const line = useMemo(() => {
    const height = a.due.length * ROW;
    let d = "M10 0";
    for (let y = 0; y < height; y += 14) d += ` q${(y / 14) % 2 ? -7 : 7} 7 0 14`;
    return { d, height };
  }, [a.due.length]);

  /** Scrolling rolls the shape into the top bar and draws the line down to payday. */
  const scrolled = useCallback(() => {
    if (!active) return;
    const { hero, TOP, H } = shape;
    const p = Math.max(0, Math.min(1, scr.current!.scrollTop / (hero.y + hero.d * 0.35)));
    shape.today(p);
    day.current!.style.opacity = String(1 - p * 3);
    setInTop(p > 0.93);
    const top = scr.current!.getBoundingClientRect().top;
    onFab(own.current!.getBoundingClientRect().bottom - top < TOP + 70);
    const seen = Math.max(0, H * 0.78 - (road.current!.getBoundingClientRect().top - top) - 110);
    const length = ink.current!.getTotalLength();
    ink.current!.style.strokeDasharray = String(length || 1);
    ink.current!.style.strokeDashoffset = String(Math.max(0, length * (1 - seen / (line.height || 1))));
    for (const stop of road.current!.querySelectorAll(".stop"))
      stop.classList.toggle("in", isStill() || stop.getBoundingClientRect().top - top < H - 96);
  }, [active, line, onFab]);

  useLayoutEffect(() => {
    scr.current!.scrollTop = 0;
  }, [toTop, on]);

  useEffect(() => {
    if (!active) return;
    shape.dress(a.state);
    shape.show(amount(a), caption(a));
    shape.heal();
  }, [active, a]);
  useEffect(scrolled, [scrolled, a, hero, toTop]);

  const lean = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    shape.lean((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  };
  const unlean = () => shape.unlean();

  const stop = (bill: Due, i: number) => {
    const bad = bill === a.first;
    const [sides, wave] = FORMS[i % 4];
    return (
      <button key={bill.key} type="button" className={`stop ${bad ? "bad" : ""}`} onClick={() => open({ kind: "editBill", bill })}>
        <Blob sides={sides} wave={wave} fill={bad ? "#FFDAD2" : "var(--secondary-container)"}>
          <Icon name={billIcon(bill.name)} fill />
        </Blob>
        <span className="grow">
          <span className="label">{bill.name}</span>
          <span className="quiet">
            {when(bill.date, today)}
            {bad && ", not enough"}
          </span>
        </span>
        <span className="amt nums">{money(bill.amount)}</span>
      </button>
    );
  };

  return (
    <>
      <main className={`scr ${on ? "on" : ""}`} id="today" ref={scr} tabIndex={-1} inert={!active} onScroll={scrolled}>
        <h1 className="day title" ref={day}>
          {weekday(today)}
        </h1>
        <button
          id="hit"
          type="button"
          aria-label={`${spoken(a)} See why.`}
          style={{ top: hero.y - hero.d / 2, width: hero.d, height: hero.d }}
          onClick={() => open({ kind: "why" })}
          onPointerMove={lean}
          onPointerLeave={unlean}
          onPointerUp={unlean}
          onPointerCancel={unlean}
        />
        <div className="say" style={{ paddingTop: hero.y + hero.d / 2 + hero.gap }}>
          <div className="headline">
            <p ref={say}>{words}</p>
          </div>
          <div ref={own}>
            {noBills ? (
              <Button icon="add" onClick={() => open({ kind: "bill" })}>
                Add a bill
              </Button>
            ) : a.state !== "short" ? (
              <Button icon="add" onClick={() => open({ kind: "spend" })}>
                Add spend
              </Button>
            ) : a.first ? (
              <Button
                onClick={() =>
                  scr.current!.scrollTo({ top: road.current!.offsetTop - shape.TOP - 64, behavior: isStill() ? "auto" : "smooth" })
                }
              >
                See my bills
              </Button>
            ) : (
              <Button onClick={() => open({ kind: "balance" })}>Change my balance</Button>
            )}
          </div>
        </div>
        <section className="road" ref={road} style={{ marginTop: hero.tail, minHeight: shape.H - shape.TOP - 64 }}>
          <h2 className="title">Until payday</h2>
          <svg className="wave" height={line.height} aria-hidden="true">
            <path d={line.d} stroke="var(--surface-high)" />
            <path d={line.d} stroke="var(--primary)" ref={ink} />
          </svg>
          {a.due.map(stop)}
          <button type="button" className="stop" onClick={() => open({ kind: payWaiting ? "pay" : "payday" })}>
            <Blob sides={9} wave={0.06} fill="var(--primary-container)">
              <Icon name="payments" fill />
            </Blob>
            <span className="grow">
              <span className="label">Payday</span>
              <span className="quiet">{when(a.payday, today)}</span>
            </span>
          </button>
          {a.later.length > 0 && (
            <>
              <h2 className="title later">After payday</h2>
              {a.later.map((b, i) => stop(b, a.due.length + i))}
            </>
          )}
          <Button kind="tonal" wide icon="add" style={{ marginTop: 18 }} onClick={() => open({ kind: "bill" })}>
            Add a bill
          </Button>
        </section>
      </main>
      <div className={`bar title ${active && inTop ? "on" : ""}`} aria-hidden="true">
        {inBar(a)}
      </div>
    </>
  );
}
