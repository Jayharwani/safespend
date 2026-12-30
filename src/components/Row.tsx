import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Icon, type IconName } from "../lib/icons";

/** A coin that turns to face you as it scrolls into view. */
export function CoinIcon({ name, gold = false }: { name: IconName; gold?: boolean }) {
  return (
    <motion.span
      className={gold ? "coin coin--gold" : "coin"}
      initial={{ rotateY: -200 }}
      whileInView={{ rotateY: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={{ type: "spring", stiffness: 70, damping: 13 }}
      style={{ transformPerspective: 300 }}
    >
      <Icon name={name} filled size={24} />
    </motion.span>
  );
}

export function Glyph({ name, danger = false }: { name: IconName; danger?: boolean }) {
  return (
    <span className={danger ? "glyph glyph--danger" : "glyph"}>
      <Icon name={name} filled size={24} />
    </span>
  );
}

interface RowProps {
  icon: ReactNode;
  title: string;
  sub?: string;
  value?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  trailing?: ReactNode;
}

export default function Row({ icon, title, sub, value, danger, disabled, onClick, trailing }: RowProps) {
  const body = (
    <>
      {icon}
      <span className="row-main">
        <span className="row-title" style={danger ? { color: "var(--over)" } : undefined}>
          {title}
        </span>
        {sub && <span className="row-sub">{sub}</span>}
      </span>
      {value && <span className="row-value">{value}</span>}
      {trailing}
      {onClick && !disabled && <Icon name="chevron_right" />}
    </>
  );
  return onClick ? (
    <button type="button" className="row" onClick={onClick} disabled={disabled}>
      {body}
    </button>
  ) : (
    <div className="row">{body}</div>
  );
}
