import { Icon } from "../lib/icons";
import type { HeadsUp } from "../lib/headsup";

interface HeadsUpBannerProps {
  headsUp: HeadsUp;
  onAdjust?: () => void;
  onDismiss: () => void;
}

export default function HeadsUpBanner({ headsUp, onAdjust, onDismiss }: HeadsUpBannerProps) {
  const tone = headsUp.level === "payday" ? "" : ` notice--${headsUp.level}`;
  return (
    <div role="status" className={`notice${tone}`}>
      <Icon name={headsUp.level === "payday" ? "payments" : "warning"} filled size={22} />
      <div>
        <p>{headsUp.message}</p>
        {headsUp.level === "over" && onAdjust && (
          <button type="button" onClick={onAdjust} className="link" style={{ marginBottom: -10 }}>
            Adjust in Plan
          </button>
        )}
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="close">
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
