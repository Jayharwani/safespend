import type { ReactNode } from "react";
import { format } from "date-fns";
import { CaretRightIcon } from "@phosphor-icons/react";

export function DateTile({ date }: { date: Date }) {
  return (
    <span className="date">
      <small>{format(date, "MMM")}</small>
      <b className="num">{format(date, "d")}</b>
    </span>
  );
}

interface RowProps {
  lead?: ReactNode;
  title: string;
  sub?: string;
  value?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export default function Row({ lead, title, sub, value, danger, disabled, onClick }: RowProps) {
  const className = danger ? "li li--short" : "li";
  const body = (
    <>
      {lead}
      <span className="grow">
        <b>{title}</b>
        {sub && <span>{sub}</span>}
      </span>
      {value && <span className="val num">{value}</span>}
      {onClick && !disabled && <CaretRightIcon size={18} className="caret" />}
    </>
  );
  return onClick ? (
    <button type="button" className={className} onClick={onClick} disabled={disabled}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}
