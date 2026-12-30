/** The small Material parts: no state of their own. */
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: "main" | "tonal" | "text" | "danger";
  icon?: IconName;
  wide?: boolean;
};

export function Button({ kind = "main", icon, wide, className = "", children, ...rest }: ButtonProps) {
  const look = [kind !== "main" && kind, wide ? "wide" : !icon && "plain", className].filter(Boolean).join(" ");
  return (
    <button type="button" className={`btn ${look}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** The Material shapes behind small icons, with the same maths as the 3D shape. */
export function Blob({ sides, wave, fill, children }: { sides: number; wave: number; fill: string; children: ReactNode }) {
  let d = "";
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = 25.5 * (1 + wave * Math.cos(sides * a));
    d += `${i ? "L" : "M"}${(28 + r * Math.sin(a)).toFixed(1)} ${(28 - r * Math.cos(a)).toFixed(1)}`;
  }
  return (
    <span className="blob">
      <svg viewBox="0 0 56 56" aria-hidden="true">
        <path d={`${d}Z`} fill={fill} />
      </svg>
      {children}
    </span>
  );
}

/** Rows in one group, with 2px between them. */
export const List = ({ children }: { children: ReactNode }) => <div className="list">{children}</div>;

interface RowProps {
  icon?: IconName;
  title: string;
  note?: ReactNode;
  /** On the right: an amount, a switch or an icon. */
  end?: ReactNode;
  on?: boolean;
  onClick?: () => void;
  role?: string;
  "aria-checked"?: boolean;
}

export function Row({ icon, title, note, end, on, onClick, ...aria }: RowProps) {
  const inside = (
    <>
      {icon && <Icon name={icon} />}
      <span className="grow">
        <span className={onClick ? "label" : undefined}>{title}</span>
        {note && <span className="quiet small" style={{ display: "block", lineHeight: "24px" }}>{note}</span>}
      </span>
      {end}
    </>
  );
  if (!onClick) return <div className="row">{inside}</div>;
  return (
    <button type="button" className={`row ${on ? "on" : ""}`} onClick={onClick} {...aria}>
      {inside}
    </button>
  );
}

export const Go = () => <Icon name="chevron_right" className="quiet" />;
export const SwitchMark = ({ on }: { on: boolean }) => (
  <span className={`switch ${on ? "on" : ""}`} aria-hidden="true">
    <i />
  </span>
);

/** Connected buttons: one is always chosen. */
export function Group<T extends string>({ label, value, options, onChange, style }: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  style?: CSSProperties;
}) {
  return (
    <div className="group" role="group" aria-label={label} style={style}>
      {options.map(([v, text]) => (
        <button key={v} type="button" className={v === value ? "on" : ""} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Setup progress: the part that is done is wavy. */
export function Wavy({ step }: { step: number }) {
  const W = 240;
  const end = (W * step) / 3;
  let d = "M2 7";
  for (let x = 0, i = 0; x < end - 8; x += 10, i++) d += ` q5 ${i % 2 ? 8 : -8} 10 0`;
  return (
    <svg viewBox={`0 0 ${W} 14`} preserveAspectRatio="none" role="img" aria-label={`Question ${step} of 3`} fill="none" strokeWidth="4" strokeLinecap="round">
      {step < 3 && <path d={`M${end + 6} 7H${W - 2}`} stroke="var(--secondary-container)" />}
      <path d={d} stroke="var(--primary)" />
    </svg>
  );
}
