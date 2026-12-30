import { WarningIcon, XIcon } from "@phosphor-icons/react";
import type { HeadsUp } from "../lib/headsup";

interface HeadsUpBannerProps {
  headsUp: HeadsUp;
  onAdjust?: () => void;
  onDismiss: () => void;
}

export default function HeadsUpBanner({ headsUp, onAdjust, onDismiss }: HeadsUpBannerProps) {
  const over = headsUp.level === "over";
  return (
    <div role="status" className={over ? "notice notice--over" : "notice"}>
      {over && <WarningIcon />}
      <div className="grow">
        <p>{headsUp.message}</p>
        {over && onAdjust && (
          <button type="button" onClick={onAdjust} className="link">
            Adjust in Plan
          </button>
        )}
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="ibtn">
        <XIcon size={20} />
      </button>
    </div>
  );
}
