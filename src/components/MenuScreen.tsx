import { useRef, useState } from "react";
import type { AppData, BudgetProjection, CurrencyCode, WeekStart } from "../types";
import { type NotifyState, needsInstallForNotify } from "../lib/notify";
import { CURRENCIES } from "../lib/finance";
import { Icon } from "../lib/icons";
import { WEATHER } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import Row, { Glyph } from "./Row";
import Segmented from "./Segmented";
import TopBar from "./TopBar";

const APP_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0";

interface MenuScreenProps {
  data: AppData;
  projection: BudgetProjection;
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
}

const DEMOS = [
  { id: "healthy" as const, label: "Healthy cycle", icon: "clear_day" as const },
  { id: "tight" as const, label: "Tight cycle", icon: "partly_cloudy_day" as const },
  { id: "danger" as const, label: "Over budget", icon: "rainy" as const },
];

export default function MenuScreen(props: MenuScreenProps) {
  const { data, projection, notifPerm } = props;
  const mark = useStageView("menu");
  useStageScene(null, WEATHER[projection.status]);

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
      <TopBar label="Menu" from={60} />
      <header
        className="sky-part on-sky"
        style={{ height: 330, userSelect: "none" }}
        onPointerDown={() => {
          pressTimer.current = setTimeout(() => setShowDemos((v) => !v), 600);
        }}
        onPointerUp={() => clearTimeout(pressTimer.current)}
        onPointerLeave={() => clearTimeout(pressTimer.current)}
        onPointerCancel={() => clearTimeout(pressTimer.current)}
      >
        <h1 className="title">Menu</h1>
        <div ref={mark} className="ground-mark" />
      </header>

      <div className="ground-part ground-part--tabs">
        <Row
          icon={<Glyph name="bar_chart" />}
          title="Spending patterns"
          sub="See where your money has gone"
          onClick={props.onOpenInsights}
        />

        {showDemos && (
          <section style={{ marginTop: 32 }}>
            <h2 className="section-title">Demo data</h2>
            <p className="note">Replaces what's in the app now.</p>
            {DEMOS.map((d) => (
              <Row key={d.id} icon={<Glyph name={d.icon} />} title={d.label} onClick={() => props.onLoadDemo(d.id)} />
            ))}
            <Row icon={<Glyph name="redeem" />} title="Preview payday" onClick={props.onPreviewPayday} />
          </section>
        )}

        {(needsInstall || notifPerm !== "unsupported") && (
          <section style={{ marginTop: 32 }}>
            <h2 className="section-title">Alerts</h2>
            {needsInstall ? (
              <Row
                icon={<Glyph name="notifications" />}
                title="Low balance alerts"
                sub="On iPhone, first tap Share, then Add to Home Screen. Open Headroom from there to turn alerts on."
              />
            ) : (
              <Row
                icon={<Glyph name="notifications" />}
                title="Low balance alerts"
                sub={
                  alertsOn
                    ? "Checked whenever you open Headroom"
                    : notifPerm === "denied"
                      ? "Blocked. Allow them in your browser settings."
                      : "Turn on to hear about a dip before it happens"
                }
                onClick={props.onEnableNotifications}
                disabled={alertsOn}
                trailing={alertsOn ? <span style={{ fontWeight: 650, color: "var(--blue)" }}>On</span> : undefined}
              />
            )}
            {!needsInstall && alertsOn && (
              <Row
                icon={<Glyph name="science" />}
                title="Send a test alert"
                sub="Check that it shows on this phone"
                onClick={props.onTestNotification}
              />
            )}
          </section>
        )}

        <section style={{ marginTop: 32 }}>
          <h2 className="section-title">Preferences</h2>
          <p className="field-label" style={{ marginTop: 14 }}>
            Currency
          </p>
          <Segmented
            label="Currency"
            options={CURRENCIES.map((c) => ({ value: c.code, label: c.symbol, name: c.label }))}
            value={data.currency}
            onChange={props.onSetCurrency}
          />
          <p className="field-label" style={{ marginTop: 20 }}>
            Week starts on
          </p>
          <Segmented
            label="Week starts on"
            options={[
              { value: "monday", label: "Monday" },
              { value: "sunday", label: "Sunday" },
            ]}
            value={data.weekStart}
            onChange={props.onSetWeekStart}
          />
        </section>

        <section style={{ marginTop: 32 }}>
          <h2 className="section-title">Your data</h2>
          <p className="note" style={{ marginBottom: 6 }}>
            It lives only on this device. There's no account and no server, so clearing your browser data or
            removing the app deletes it. Keep a backup.
          </p>
          <Row
            icon={<Glyph name="download" />}
            title="Export a backup"
            sub="Saves your data as a file"
            onClick={props.onExport}
          />
          <Row
            icon={<Glyph name="upload" />}
            title="Restore a backup"
            sub="Replaces what's here with a saved file"
            onClick={() => fileInput.current?.click()}
          />
          <Row
            icon={<Glyph name="delete" danger />}
            title="Delete everything"
            sub="Clears your data and starts setup again"
            danger
            onClick={props.onReset}
          />
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            onChange={onFile}
            hidden
            aria-label="Backup file"
          />
        </section>

        <p className="note" style={{ marginTop: 28, display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="shield_lock" size={18} />
          Headroom {APP_VERSION}
        </p>
      </div>
    </>
  );
}
