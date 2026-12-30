import { useRef } from "react";
import { when } from "../logic/dates";
import { CURRENCIES } from "../logic/money";
import type { Answer } from "../logic/today";
import type { SheetName } from "../sheets/kinds";
import { account } from "../sheets/MoneySheets";
import type { AppData, PayFrequency } from "../types";
import { Go, List, Row, SwitchMark } from "../ui/Basics";
import { useInstall } from "../ui/useInstall";

const EVERY: Record<PayFrequency, string> = { weekly: "then every week", fortnightly: "then every 2 weeks", monthly: "then every month" };

interface Props {
  on: boolean;
  covered: boolean;
  data: AppData;
  answer: Answer;
  today: Date;
  payWaiting: boolean;
  /** Why reminders cannot be switched on, if they cannot. */
  remindersNote: string;
  open: (s: SheetName) => void;
  onReminders: () => void;
  onHow: () => void;
  onOwnMoney: () => void;
  onSave: () => void;
  onRestore: (text: string) => void;
}

export function Settings({ on, covered, data, answer, today, payWaiting, remindersNote, open, onReminders, onHow, onOwnMoney, onSave, onRestore }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const install = useInstall();
  return (
    <main className={`scr plain ${on ? "on" : ""}`} id="settings" tabIndex={-1} inert={!on || covered}>
      <h1 className="headline" style={{ height: 72 }}>
        Settings
      </h1>
      <h2 className="sec">Your money</h2>
      <List>
        {data.sample && <Row icon="edit" title="Use my own money" note="You are looking at sample money" end={<Go />} onClick={onOwnMoney} />}
        <Row icon="account_balance_wallet" title="In your account" note={account(data.balance)} end={<Go />} onClick={() => open({ kind: "balance" })} />
        <Row
          icon="payments"
          title="Payday"
          note={`${when(answer.payday, today)}, ${EVERY[data.payFrequency]}`}
          end={<Go />}
          onClick={() => open({ kind: payWaiting && answer.payday <= today ? "pay" : "payday" })}
        />
        <Row icon="currency_exchange" title="Currency" note={CURRENCIES.find((c) => c.code === data.currency)?.name} end={<Go />} onClick={() => open({ kind: "currency" })} />
        <Row icon="calendar_month" title="Week starts on" note={data.weekStart === "monday" ? "Monday" : "Sunday"} end={<Go />} onClick={() => open({ kind: "week" })} />
      </List>
      <h2 className="sec">Reminders</h2>
      <List>
        <Row
          icon="notifications"
          title="Tell me before I run low"
          note={remindersNote}
          end={<SwitchMark on={data.reminders} />}
          role="switch"
          aria-checked={data.reminders}
          onClick={onReminders}
        />
      </List>
      <h2 className="sec">Help</h2>
      <List>
        <Row icon="lightbulb" title="How Headroom works" end={<Go />} onClick={onHow} />
        {install && <Row icon="mobile_arrow_down" title="Put Headroom on your home screen" end={<Go />} onClick={install} />}
      </List>
      <h2 className="sec">Your data</h2>
      <List>
        <Row icon="download" title="Save a backup" onClick={onSave} />
        <Row icon="upload" title="Restore a backup" onClick={() => file.current!.click()} />
        <Row icon="delete" title="Delete everything" onClick={() => open({ kind: "wipe" })} />
      </List>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const picked = e.target.files?.[0];
          e.target.value = ""; // so the same file can be picked again
          if (picked) onRestore(await picked.text());
        }}
      />
      <p className="quiet small" style={{ padding: "0 16px" }}>
        Your numbers stay on this phone. There is no account and nothing is uploaded.
      </p>
    </main>
  );
}
