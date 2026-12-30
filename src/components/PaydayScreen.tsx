import { useEffect, useMemo, type CSSProperties } from "react";
import type { AppData, BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";
import { columnsFor } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import { stage } from "../stage/stage";
import AnimatedNumber from "./AnimatedNumber";

interface PaydayScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onDismiss: () => void;
}

export default function PaydayScreen({ data, projection, onDismiss }: PaydayScreenProps) {
  const mark = useStageView("payday");
  const columns = useMemo(() => columnsFor(projection, data.balance), [projection, data.balance]);
  useStageScene(columns, "clear");

  useEffect(() => {
    stage.rain();
    const t = setTimeout(() => stage.hop(), 2600);
    return () => clearTimeout(t);
  }, []);

  const shown = Math.max(0, projection.safeToSpend);
  return (
    <div className="screen" role="main">
      <section className="sky-part on-sky" style={{ flex: 1, minHeight: 480 }}>
        <h1 className="title" style={{ fontSize: 44 }}>
          It's payday
        </h1>
        <p style={{ fontWeight: 600, marginTop: 20 }}>Safe to spend until {projection.paydayLabel}</p>
        <AnimatedNumber
          value={shown}
          format={formatMoney}
          className="figure"
          style={{ "--len": Math.max(5, formatMoney(shown).length), margin: "6px 0 0 -4px" } as CSSProperties}
        />
        <div ref={mark} className="ground-mark" />
      </section>
      <div className="ground-part" style={{ flex: "none", paddingTop: 12, paddingBottom: "calc(var(--safe-b) + 24px)" }}>
        <button type="button" onClick={onDismiss} className="btn">
          Go to Home
        </button>
      </div>
    </div>
  );
}
