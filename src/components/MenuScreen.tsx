import { useMemo, useRef, type ChangeEvent } from "react";
import {
  BellIcon,
  CaretRightIcon,
  ChartBarIcon,
  DownloadSimpleIcon,
  StackIcon,
  TrashIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";
import type { AppData, CurrencyCode, WeekStart } from "../types";
import { type NotifyState, needsInstallForNotify } from "../lib/notify";
import { CURRENCIES, formatMoney } from "../lib/finance";
import { spendingPatterns } from "../lib/insights";
import InstallRow from "./InstallRow";
import Row from "./Row";
import Segmented from "./Segmented";

interface MenuScreenProps {
  data: AppData;
  alerts: NotifyState;
  onOpenPatterns: () => void;
  onClearSample: () => void;
  onAlerts: () => void;
  onExport: () => void;
  onImport: (text: string) => void;
  onReset: () => void;
  onCurrency: (c: CurrencyCode) => void;
  onWeekStart: (w: WeekStart) => void;
}

const ALERTS: Record<NotifyState, string> = {
  granted: "On. Checked when you open Headroom",
  denied: "Blocked in your browser settings",
  default: "Off",
  unsupported: "Not available in this browser",
};
const WEEK_STARTS = [
  { value: "monday" as const, label: "Monday" },
  { value: "sunday" as const, label: "Sunday" },
];

function weekInOneLine(data: AppData): string {
  const { total, prevTotal } = spendingPatterns(data.oneOffs, "week", data.weekStart);
  const change = total - prevTotal;
  const spent = `${formatMoney(total)} in the last 7 days`;
  if (!prevTotal || !change) return spent;
  return `${spent}, ${change < 0 ? "down" : "up"} ${formatMoney(Math.abs(change))}`;
}

export default function MenuScreen(props: MenuScreenProps) {
  const { data, alerts } = props;
  const fileInput = useRef<HTMLInputElement>(null);
  const summary = useMemo(() => weekInOneLine(data), [data]);
  const installFirst = needsInstallForNotify();

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    file?.text().then(props.onImport);
  };

  return (
    <>
      <div className="head">
        <h1>Menu</h1>
      </div>

      <button type="button" className="panel" onClick={props.onOpenPatterns}>
        <ChartBarIcon weight="fill" />
        <span className="grow">
          <b>Spending patterns</b>
          <span>{summary}</span>
        </span>
        <CaretRightIcon weight="bold" />
      </button>

      <ul className="list" style={{ marginTop: 14 }}>
        {data.sample && (
          <li>
            <Row
              lead={<StackIcon />}
              title="Clear sample numbers"
              sub="Start again with your own"
              onClick={props.onClearSample}
            />
          </li>
        )}
        <InstallRow />
        <li>
          <Row
            lead={<BellIcon />}
            title="Low balance alerts"
            sub={
              installFirst
                ? "On iPhone, first tap Share, then Add to Home Screen. Open Headroom from there to turn alerts on."
                : ALERTS[alerts]
            }
            onClick={!installFirst && alerts === "default" ? props.onAlerts : undefined}
          />
        </li>
        <li>
          <Row
            lead={<DownloadSimpleIcon />}
            title="Save a backup"
            sub="Downloads a file to this phone"
            onClick={props.onExport}
          />
        </li>
        <li>
          <Row
            lead={<UploadSimpleIcon />}
            title="Restore a backup"
            sub="Replaces what is here now"
            onClick={() => fileInput.current?.click()}
          />
        </li>
        <li>
          <Row
            lead={<TrashIcon />}
            title="Delete everything"
            sub="Clears your numbers and starts again"
            danger
            onClick={props.onReset}
          />
        </li>
      </ul>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        onChange={onFile}
        hidden
        aria-label="Backup file"
      />

      <div style={{ margin: "22px 6px 0" }}>
        <p className="label">Currency</p>
        <Segmented
          label="Currency"
          options={CURRENCIES.map((c) => ({ value: c.code, label: c.symbol, name: c.label }))}
          value={data.currency}
          onChange={props.onCurrency}
        />
      </div>
      <div style={{ margin: "16px 6px 0" }}>
        <p className="label">Week starts on</p>
        <Segmented label="Week starts on" options={WEEK_STARTS} value={data.weekStart} onChange={props.onWeekStart} />
      </div>

      <p className="muted small" style={{ margin: "22px 6px" }}>
        Your numbers stay on this phone. There is no account and nothing is uploaded.
      </p>
    </>
  );
}
