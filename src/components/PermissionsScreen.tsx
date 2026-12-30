import { useMemo } from "react";
import { moneyColumns } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";

interface PermissionsScreenProps {
  onAllow: () => void;
  onSkip: () => void;
}

export default function PermissionsScreen({ onAllow, onSkip }: PermissionsScreenProps) {
  const mark = useStageView("welcome");
  // One bill the balance can't quite cover: the thing the alert is for.
  const columns = useMemo(
    () =>
      moneyColumns(9, -7, [
        { name: "Phone", amount: 3 },
        { name: "Rent", amount: 13 },
      ]),
    []
  );
  useStageScene(columns, "dusk");

  return (
    <div className="screen" role="main">
      <section className="sky-part on-sky" style={{ flex: 1, minHeight: 440 }}>
        <h1 className="title">Hear about a dip before it happens</h1>
        <p className="lede">
          Headroom can alert you when a bill is about to take you below zero. It checks each time you open the
          app, and stays quiet the rest of the time.
        </p>
        <div ref={mark} className="ground-mark" />
      </section>
      <div className="ground-part" style={{ flex: "none", paddingTop: 12, paddingBottom: "calc(var(--safe-b) + 16px)" }}>
        <button type="button" onClick={onAllow} className="btn">
          Turn on alerts
        </button>
        <button type="button" onClick={onSkip} className="btn btn--quiet" style={{ marginTop: 4 }}>
          Not now
        </button>
      </div>
    </div>
  );
}
