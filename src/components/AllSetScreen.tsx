import { useMemo, type CSSProperties } from "react";
import type { AppData, BudgetProjection } from "../types";
import { formatMoney } from "../lib/finance";
import { WEATHER, columnsFor } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import AnimatedNumber from "./AnimatedNumber";

interface AllSetScreenProps {
  data: AppData;
  projection: BudgetProjection;
  onContinue: () => void;
}

export default function AllSetScreen({ data, projection, onContinue }: AllSetScreenProps) {
  const { safeToSpend, paydayLabel, totalBillsBeforePayday, status } = projection;
  const mark = useStageView("payday");
  const columns = useMemo(() => columnsFor(projection, data.balance), [projection, data.balance]);
  useStageScene(columns, WEATHER[status]);

  const short = safeToSpend < 0;
  const shown = Math.abs(safeToSpend);
  return (
    <div className="screen" role="main">
      <section className="sky-part on-sky" style={{ flex: 1, minHeight: 480 }}>
        <h1 style={{ font: "650 19px/1.35 var(--text)" }}>
          {short ? `You'll be short before ${paydayLabel} by` : `Until ${paydayLabel}, you can safely spend`}
        </h1>
        <AnimatedNumber
          value={shown}
          format={formatMoney}
          className="figure"
          style={{ "--len": formatMoney(shown).length, margin: "8px 0 14px -4px" } as CSSProperties}
        />
        <p className="lede" style={{ marginTop: 0 }}>
          {totalBillsBeforePayday > 0
            ? `${formatMoney(totalBillsBeforePayday)} is set aside for bills due before then.`
            : "No bills are due before then."}
        </p>
        <div ref={mark} className="ground-mark" />
      </section>
      <div className="ground-part" style={{ flex: "none", paddingTop: 12, paddingBottom: "calc(var(--safe-b) + 24px)" }}>
        <button type="button" onClick={onContinue} className="btn">
          Go to Home
        </button>
      </div>
    </div>
  );
}
