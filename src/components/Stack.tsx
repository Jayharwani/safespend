import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { format } from "date-fns";
import { CheckIcon, StackIcon, WarningIcon } from "@phosphor-icons/react";
import type { BudgetProjection, UpcomingBill } from "../types";
import { formatMoney, whyShort } from "../lib/finance";

/**
 * The stack of plates: your balance at the bottom, bills on it, and what's
 * left on top. It is mounted once for the whole app and only changes pose, so
 * the intro, setup and Home are all the same object.
 */
export type Pose = "intro" | "s1" | "s2" | "s3" | "home" | "explain";
export type PlateTap = { kind: "safe" } | { kind: "account" } | { kind: "more" } | { kind: "bill"; bill: UpcomingBill };

interface StackProps {
  balance: number;
  projection: BudgetProjection;
  pose: Pose;
  /** How far the intro has got: account, then bills, then the green plate. */
  beat: number;
  /** The phone area. Its height drops when the keyboard opens. */
  width: number;
  height: number;
  /** Where the sentence on How it adds up ends. */
  sentenceEnd: number;
  onTap: (tap: PlateTap) => void;
}

type PlateData =
  | { id: "safe"; kind: "safe" }
  | { id: "acct"; kind: "acct" }
  | { id: "more"; kind: "more"; bills: UpcomingBill[] }
  | { id: string; kind: "bill"; bill: UpcomingBill };

const FILLS = [
  ["#A6DBBD", "#6DB48F"],
  ["#BDE5CC", "#86C4A2"],
  ["#D3EFDE", "#9DD1B4"],
];
const STRIP = 64;
const LAND_MS = 760;
const EDGES = Array.from({ length: 7 }, (_, i) => -(i + 1) * 1.6);

const total = (bills: UpcomingBill[]) => bills.reduce((sum, b) => sum + b.amount, 0);

/** Up to three bill plates; past that, the third one holds the rest. */
function billPlates(bills: UpcomingBill[]): PlateData[] {
  const plate = (bill: UpcomingBill): PlateData => ({ id: bill.id, kind: "bill", bill });
  if (bills.length <= 3) return bills.map(plate);
  return [...bills.slice(0, 2).map(plate), { id: "more", kind: "more", bills: bills.slice(2) }];
}

export const plateCount = (bills: UpcomingBill[]) => Math.min(3, bills.length) + 2;

/**
 * Too short for the full setup stack: the keyboard is open, or it's a small
 * phone. 700 is what the bills step needs to show all of itself.
 */
export const isLow = (h: number) => h < 700;

interface Placement {
  top: string;
  s: number;
  dy: number;
}

/** Where the stack sits and how big it is, per screen. From the reference. */
function placement(pose: Exclude<Pose, "explain">, h: number): Placement {
  const low = isLow(h);
  const setup = "calc(var(--safe-t) + 34px)";
  switch (pose) {
    case "intro": {
      const mid = Math.max(150, (h - 300) / 2 + 10);
      return h < 720 ? { top: `${mid + 34}px`, s: 0.62, dy: 20 } : { top: `${mid}px`, s: 0.82, dy: 26 };
    }
    case "s1":
      return low ? { top: "-24px", s: 0.27, dy: 0 } : { top: setup, s: 0.58, dy: 8 };
    case "s2":
      return low ? { top: "-24px", s: 0.27, dy: 6 } : { top: setup, s: 0.52, dy: 22 };
    case "s3":
      return low ? { top: "-24px", s: 0.25, dy: 10 } : { top: setup, s: 0.5, dy: 38 };
    case "home":
      return { top: "calc(var(--safe-t) + 52px)", s: 1, dy: 0 };
  }
}

const SPREAD = 66;

/**
 * How it adds up: the reference's place and size, unless the sentence is long
 * or the phone is short. Then the stack moves down and shrinks to fit between
 * the sentence and the button.
 */
function spread(count: number, w: number, h: number, sentenceEnd: number): Placement {
  const [turn, tip] = [(36 * Math.PI) / 180, (54 * Math.PI) / 180];
  const NEARER = 1.08; // the top plates are closer to you, so they look bigger
  const plate = ((w - 32) * Math.sin(turn) + 252 * Math.cos(turn)) * Math.cos(tip) * NEARER;
  const rise = (count - 1) * SPREAD * Math.sin(tip) * NEARER;

  const from = sentenceEnd + 14;
  const to = h - 74 - 14; // the Done button
  const s = Math.min(0.84, (to - from) / (plate + rise));
  const dy = 34;
  const middle = 126 + dy;
  const usual = (h - 260) / 2 + 24;
  const highest = from + s * (plate / 2 + rise) - middle;
  const lowest = to - (s * plate) / 2 - middle;
  return { top: `${Math.min(Math.max(usual, highest), lowest)}px`, s, dy };
}

export default function Stack({
  balance,
  projection,
  pose,
  beat,
  width,
  height,
  sentenceEnd,
  onTap,
}: StackProps) {
  const flat = pose === "home";
  const { upcomingBills } = projection;
  const deck = useRef<HTMLDivElement>(null);

  const showBills = pose !== "intro" || beat >= 1;
  const showSafe = pose !== "s1" && (pose !== "intro" || beat >= 2);
  const plates = useMemo<PlateData[]>(
    () => [
      ...(showSafe ? [{ id: "safe", kind: "safe" } as const] : []),
      ...(showBills ? billPlates(upcomingBills) : []),
      { id: "acct", kind: "acct" },
    ],
    [showSafe, showBills, upcomingBills]
  );

  // Plates that were just taken away stay a moment longer, to lift off.
  const [prev, setPrev] = useState(plates);
  const [leaving, setLeaving] = useState<PlateData[]>([]);
  if (prev !== plates) {
    const here = new Set(plates.map((p) => p.id));
    setPrev(plates);
    setLeaving([...leaving, ...prev].filter((p, i, all) => !here.has(p.id) && all.findIndex((q) => q.id === p.id) === i));
  }
  useEffect(() => {
    if (!leaving.length) return;
    const t = setTimeout(() => setLeaving([]), 700);
    return () => clearTimeout(t);
  }, [leaving]);

  // The solid edges only exist while the stack is tilted.
  const [solid, setSolid] = useState(!flat);
  if (!flat && !solid) setSolid(true);
  useEffect(() => {
    if (!flat) return;
    const t = setTimeout(() => setSolid(false), LAND_MS);
    return () => clearTimeout(t);
  }, [flat]);

  const lean = (x: number, y: number, held: boolean) => {
    const style = deck.current?.style;
    if (!style) return;
    style.transitionDuration = held ? "90ms" : "";
    style.setProperty("--ry", `${x * 5}deg`);
    style.setProperty("--rx", `${-y * 4}deg`);
    style.setProperty("--gx", String(x * 26));
    style.setProperty("--gy", String(y * 18));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!flat) return;
    const r = e.currentTarget.getBoundingClientRect();
    const at = (v: number) => Math.max(-1, Math.min(1, v * 2 - 1));
    lean(at((e.clientX - r.left) / r.width), at((e.clientY - r.top) / r.height), true);
  };
  const release = () => lean(0, 0, false);

  const count = plates.length;
  const { top, s, dy } = pose === "explain" ? spread(count, width, height, sentenceEnd) : placement(pose, height);
  const gap = pose === "explain" ? SPREAD : 54;

  const content = (p: PlateData): ReactNode => {
    if (p.kind === "safe") return <SafeFace projection={projection} balance={balance} onTap={() => onTap({ kind: "safe" })} />;
    if (p.kind === "acct") {
      const amount = formatMoney(balance);
      const alone = count === 1;
      return (
        <>
          <span
            className={amount.length > 6 ? "solo big--long num" : "solo num"}
            style={{ opacity: alone ? 1 : 0, "--len": amount.length } as CSSProperties}
            aria-hidden="true"
          >
            {amount}
          </span>
          <Strip title="In your account" amount={amount} hideAmount={alone} onTap={() => onTap({ kind: "account" })} />
        </>
      );
    }
    if (p.kind === "more") {
      const last = p.bills[p.bills.length - 1];
      return (
        <Strip
          title={`${p.bills.length} more bills`}
          sub={`by ${last.dateLabel}`}
          amount={formatMoney(-total(p.bills))}
          onTap={() => onTap({ kind: "more" })}
        />
      );
    }
    const { bill } = p;
    return (
      <Strip
        title={bill.name}
        sub={format(bill.date, "EEE, MMM d")}
        amount={formatMoney(-bill.amount)}
        onTap={() => onTap({ kind: "bill", bill })}
      />
    );
  };

  const firstBill = plates.findIndex((p) => p.kind === "bill" || p.kind === "more");
  const tone = (p: PlateData, i: number) => {
    if (p.kind === "acct") return { className: "p-acct" };
    if (p.kind === "safe") {
      const state = projection.status === "healthy" ? "" : projection.status === "tight" ? " tight" : " short";
      return { className: `p-safe${state}` };
    }
    const [fill, side] = FILLS[Math.max(0, Math.min(2, i - firstBill))];
    return { className: "", style: { "--fill": fill, "--side": side } as CSSProperties };
  };

  return (
    <div
      className="view"
      style={{ top }}
      inert={!flat}
      onPointerMove={onMove}
      onPointerLeave={release}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div ref={deck} className={flat ? "deck" : "deck iso"} style={{ "--s": s, "--dy": `${dy}px` } as CSSProperties}>
        {plates.map((p, i) => (
          <Plate
            key={p.id}
            {...tone(p, i)}
            y={flat ? i * STRIP : 0}
            z={flat ? -i * 5 : (count - 1 - i) * gap}
            delay={(count - 1 - i) * 70}
            solid={solid}
          >
            {content(p)}
          </Plate>
        ))}
        {leaving.map((p) => (
          <Plate key={p.id} {...tone(p, 0)} y={0} z={0} delay={0} solid={solid} gone>
            {content(p)}
          </Plate>
        ))}
      </div>
    </div>
  );
}

interface PlateProps {
  className: string;
  style?: CSSProperties;
  y: number;
  z: number;
  delay: number;
  solid: boolean;
  gone?: boolean;
  children: ReactNode;
}

function Plate({ className, style, y, z, delay, solid, gone = false, children }: PlateProps) {
  // Starts high up and see-through, then drops into place once it's painted.
  const [landed, setLanded] = useState(false);
  const [fresh, setFresh] = useState(true);
  // While it leaves it keeps showing exactly what it last showed.
  const last = useRef({ className, style, y, children });
  if (!gone) last.current = { className, style, y, children };
  const show = last.current;

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setLanded(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);
  useEffect(() => {
    if (!landed) return;
    const t = setTimeout(() => setFresh(false), LAND_MS + 300);
    return () => clearTimeout(t);
  }, [landed]);

  const up = gone || !landed;
  return (
    <div
      className={`plate ${show.className}${up ? " gone" : ""}`}
      style={
        {
          ...show.style,
          "--y": `${show.y}px`,
          "--z": `${up ? 260 : z}px`,
          transitionDelay: fresh && !gone ? `${delay}ms` : "0ms",
        } as CSSProperties
      }
    >
      {solid && EDGES.map((d) => <div key={d} className="edge" style={{ transform: `translateZ(${d}px)` }} />)}
      <div className="face">{show.children}</div>
    </div>
  );
}

interface StripProps {
  title: string;
  sub?: string;
  amount: string;
  hideAmount?: boolean;
  onTap: () => void;
}

function Strip({ title, sub, amount, hideAmount = false, onTap }: StripProps) {
  return (
    <button type="button" className="strip" onClick={onTap}>
      <span className="what">
        <b>{title}</b>
        {sub && <small>&ensp;{sub}</small>}
      </span>
      <span className="amt num" style={{ opacity: hideAmount ? 0 : 1 }}>
        {amount}
      </span>
    </button>
  );
}

function SafeFace({ projection, balance, onTap }: { projection: BudgetProjection; balance: number; onTap: () => void }) {
  const { safeToSpend, dailyAllowance, daysUntilPayday, paydayLabel, status, upcomingBills } = projection;
  const short = safeToSpend < 0;
  const amount = formatMoney(Math.abs(safeToSpend));
  const label = short ? "You are short by" : `Safe to spend until ${paydayLabel}`;
  const spoken = short ? `You are short by ${amount}` : `Safe to spend: ${amount} until ${paydayLabel}`;

  return (
    <>
      <div className="gloss" />
      <button type="button" className="safe" onClick={onTap} aria-label={`${spoken}. Show how this adds up.`}>
        <span className="lab">
          <span>{label}</span>
          <StackIcon size={26} />
        </span>
        <span
          className={amount.length > 6 ? "big big--long num" : "big num"}
          style={{ "--len": amount.length } as CSSProperties}
        >
          <Roll text={amount} />
        </span>
        <span className="foot">
          <span>
            {short
              ? whyShort(balance, upcomingBills)
              : `${formatMoney(dailyAllowance)} a day for ${daysUntilPayday <= 1 ? "1 day" : `${daysUntilPayday} days`}`}
          </span>
          {!short && (
            <span className="tag">
              {status === "healthy" ? <CheckIcon size={17} weight="bold" /> : <WarningIcon size={17} weight="bold" />}
              {status === "healthy" ? "On track" : "Getting tight"}
            </span>
          )}
        </span>
      </button>
    </>
  );
}

const DIGITS = Array.from({ length: 10 }, (_, n) => <u key={n}>{n}</u>);

/**
 * An amount whose digits roll to their new value. The first value is simply
 * there: nothing ever counts up from zero.
 */
function Roll({ text }: { text: string }) {
  return [...text].map((c, i) =>
    /\d/.test(c) ? (
      <span key={`${text.length}-${i}-digit`} className="roll">
        <i style={{ "--d": c } as CSSProperties}>{DIGITS}</i>
      </span>
    ) : (
      <span key={`${text.length}-${i}-${c}`}>{c}</span>
    )
  );
}
