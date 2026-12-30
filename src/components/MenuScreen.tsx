import { useRef, useState } from "react";
import { BellIcon, ChartBarIcon, DownloadSimpleIcon, StackIcon, TrashIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import type { AppData, CurrencyCode, WeekStart } from "../types";
import { type NotifyState, needsInstallForNotify } from "../lib/notify";
import { CURRENCIES } from "../lib/finance";
import InstallRow from "./InstallRow";
import Row from "./Row";
import Segmented from "./Segmented";

const APP_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0";

interface MenuScreenProps {
  data: AppData;
  onOpenInsights: () => void;
  onReset: () => void;
  onExport: () => void;
  onImport: (text: string) => void;
  notifPerm: NotifyState;
  onEnableNotifications: () => void;
  onTestNotification: () => void;
  onSetCurrency: (c: CurrencyCode) => void;
  onSetWeekStart: (w: WeekStart) => void;
  onLoadDemo: (scenario: "healthy" | "tight" | "danger") => void;
  onPreviewPayday: () => void;
  onClearSample: () => void;
}

const DEMOS = [
  { id: "healthy" as const, label: "Healthy cycle" },
  { id: "tight" as const, label: "Tight cycle" },
  { id: "danger" as const, label: "Over budget" },
];

export default function MenuScreen(props: MenuScreenProps) {
  const { data, notifPerm } = props;
  const [showDemos, setShowDemos] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const needsInstall = needsInstallForNotify();
  const alertsOn = notifPerm === "granted";

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    file?.text().then(props.onImport);
  };

  return (
    <>
      <div
        className="head"
        style={{ userSelect: "none" }}
        onPointerDown={() => {
          pressTimer.current = setTimeout(() => setShowDemos((v) => !v), 600);
        }}
        onPointerUp={() => clearTimeout(pressTimer.current)}
        onPointerLeave={() => clearTimeout(pressTimer.current)}
        onPointerCancel={() => clearTimeout(pressTimer.current)}
      >
        <h1>Menu</h1>
      </div>

      <ul className="list">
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
        <li>
          <Row
            lead={<ChartBarIcon />}
            title="Spending patterns"
            sub="See where your money has gone"
            onClick={props.onOpenInsights}
          />
        </li>
        <InstallRow />
        {needsInstall ? (
          <li>
            <Row
              lead={<BellIcon />}
              title="Low balance alerts"
              sub="On iPhone, first tap Share, then Add to Home Screen. Open Headroom from there to turn alerts on."
            />
          </li>
        ) : (
          notifPerm !== "unsupported" && (
            <li>
              <Row
                lead={<BellIcon />}
                title="Low balance alerts"
                sub={
                  alertsOn
                    ? "On. Checked whenever you open Headroom"
                    : notifPerm === "denied"
                      ? "Blocked. Allow them in your browser settings."
                      : "Off"
                }
                onClick={props.onEnableNotifications}
                disabled={alertsOn}
              />
            </li>
          )
        )}
        {!needsInstall && alertsOn && (
          <li>
            <Row
              lead={<BellIcon />}
              title="Send a test alert"
              sub="Check that it shows on this phone"
              onClick={props.onTestNotification}
            />
          </li>
        )}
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

      {showDemos && (
        <>
          <div className="sect">
            <h2>Demo data</h2>
          </div>
          <ul className="list">
            {DEMOS.map((d) => (
              <li key={d.id}>
                <Row title={d.label} sub="Replaces what is here now" onClick={() => props.onLoadDemo(d.id)} />
              </li>
            ))}
            <li>
              <Row title="Preview payday" onClick={props.onPreviewPayday} />
            </li>
          </ul>
        </>
      )}

      <div style={{ margin: "22px 6px 0" }}>
        <p className="label">Currency</p>
        <Segmented
          label="Currency"
          options={CURRENCIES.map((c) => ({ value: c.code, label: c.symbol, name: c.label }))}
          value={data.currency}
          onChange={props.onSetCurrency}
        />
      </div>
      <div style={{ margin: "16px 6px 0" }}>
        <p className="label">Week starts on</p>
        <Segmented
          label="Week starts on"
          options={[
            { value: "monday", label: "Monday" },
            { value: "sunday", label: "Sunday" },
          ]}
          value={data.weekStart}
          onChange={props.onSetWeekStart}
        />
      </div>

      <p className="muted small" style={{ margin: "22px 6px 0" }}>
        Your numbers stay on this phone. There is no account and nothing is uploaded.
      </p>
      <p className="muted small" style={{ margin: "8px 6px 0" }}>
        Version {APP_VERSION}
      </p>
    </>
  );
}
