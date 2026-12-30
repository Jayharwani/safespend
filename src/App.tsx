import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { addDays, format, isSameDay, parseISO } from "date-fns";
import { AnimatePresence } from "framer-motion";
import type { AppData, Bill, CurrencyCode, OneOffEntry, PayFrequency, TabId, WeekStart } from "./types";
import { defaultData, generateId } from "./lib/storage";
import { initData, persist, clearData, exportData, parseImport } from "./lib/db";
import { projectBudget, setCurrency } from "./lib/finance";
import { getDemoData } from "./lib/demos";
import { sampleData } from "./lib/sample";
import { getHeadsUp } from "./lib/headsup";
import { notifyState, requestNotify, sendTestNotification, sendHeadsUp, type NotifyState } from "./lib/notify";
import Stack, { isLow, type PlateTap, type Pose } from "./components/Stack";
import IntroSlots, { INTRO } from "./components/IntroSlots";
import SetupFlow, { type SetupDraft, type SetupStep } from "./components/SetupFlow";
import HomeSlots from "./components/HomeSlots";
import ExplainSlots from "./components/ExplainSlots";
import PlanScreen from "./components/PlanScreen";
import MenuScreen from "./components/MenuScreen";
import InsightsScreen from "./components/InsightsScreen";
import PaydayScreen from "./components/PaydayScreen";
import TabBar from "./components/TabBar";
import ConfirmSheet from "./components/ConfirmSheet";
import EntrySheet, { type SheetEntry } from "./components/EntrySheet";
import EditSheet, { type EditTarget } from "./components/EditSheet";
import Toast from "./components/Toast";

/** The first five are the stack in different poses; the rest slide over it. */
type Screen = Pose | "plan" | "menu" | "patterns" | "payday";
const POSES: Screen[] = ["intro", "s1", "s2", "s3", "home", "explain"];
const TAB: Partial<Record<Screen, TabId>> = { home: "home", plan: "plan", menu: "menu", patterns: "menu" };

const emptyDraft = (): SetupDraft => ({
  balance: "",
  payAmount: "",
  nextPayday: format(addDays(new Date(), 14), "yyyy-MM-dd"),
  payFrequency: "fortnightly",
  bills: [],
});

const asData = (draft: SetupDraft): AppData => ({
  ...defaultData,
  ...draft,
  balance: Number(draft.balance) || 0,
  payAmount: Number(draft.payAmount) || 0,
});

const newBill = (): Bill => ({ id: "", name: "", amount: 0, dayOfMonth: 1 });

export default function App() {
  const [data, setData] = useState<AppData>(defaultData);
  const [screen, setScreen] = useState<Screen | null>(null); // null until the saved numbers are in
  const [beat, setBeat] = useState(0);
  const [draft, setDraft] = useState<SetupDraft>(emptyDraft);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotifyState>(() => notifyState());
  const [confirmReset, setConfirmReset] = useState(false);

  const phone = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(() => window.innerHeight);
  useLayoutEffect(() => {
    const el = phone.current;
    if (!el) return;
    const read = () => setHeight(el.clientHeight);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // ---- which numbers the stack is showing ----
  const step = (screen === "s1" ? 1 : screen === "s2" ? 2 : screen === "s3" ? 3 : null) as SetupStep | null;
  const source = useMemo(() => (screen === "intro" ? INTRO : step ? asData(draft) : data), [screen, step, draft, data]);
  const stacked = useMemo(() => projectBudget(source), [source]);
  const projection = useMemo(() => projectBudget(data), [data]);
  const headsUp = useMemo(() => getHeadsUp(projection, projection.paydayLabel), [projection]);

  // The stack never unmounts. Behind Plan and Menu it simply waits as Home.
  const pose: Pose = screen && POSES.includes(screen) ? (screen as Pose) : "home";

  // ---- start ----
  useEffect(() => {
    let alive = true;
    initData().then((loaded) => {
      if (!alive) return;
      setCurrency(loaded.currency); // before first render so money formats correctly
      setData(loaded);
      setScreen(loaded.setupComplete ? "home" : "intro");
    });
    return () => {
      alive = false;
    };
  }, []);

  // The intro: your balance, then the bills, then what's really yours.
  useEffect(() => {
    if (screen !== "intro") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setBeat(2);
      return;
    }
    setBeat(0);
    const timers = [setTimeout(() => setBeat(1), 1700), setTimeout(() => setBeat(2), 3500)];
    return () => timers.forEach(clearTimeout);
  }, [screen]);

  useEffect(() => {
    scene.current?.scrollTo(0, 0);
  }, [pose]);

  const updateData = useCallback((patch: Partial<AppData>) => {
    setData((prev) => {
      const next = { ...prev, ...patch };
      persist(next);
      return next;
    });
  }, []);

  const replaceData = (next: AppData) => {
    setCurrency(next.currency);
    setData(next);
    persist(next);
    setScreen("home");
  };

  // ---- payday and alerts ----
  useEffect(() => {
    if (screen !== "home" || !data.setupComplete) return;
    const today = format(new Date(), "yyyy-MM-dd");
    if (isSameDay(parseISO(data.nextPayday), new Date()) && data.lastPaydayCelebrated !== today) setScreen("payday");
  }, [screen, data.setupComplete, data.nextPayday, data.lastPaydayCelebrated]);

  // On-open local notification: at most once a day, when there's a dip ahead.
  useEffect(() => {
    if (!data.setupComplete || notifPerm !== "granted" || !headsUp?.notify) return;
    const today = format(new Date(), "yyyy-MM-dd");
    if (data.lastNotified === today) return;
    sendHeadsUp(headsUp.message, headsUp.tag);
    updateData({ lastNotified: today });
  }, [data.setupComplete, data.lastNotified, notifPerm, headsUp, updateData]);

  // ---- setup ----
  const handleSample = () => {
    setBeat(2);
    replaceData(sampleData());
  };

  const handleFinish = (bills: Bill[]) => {
    replaceData({
      ...asData({ ...draft, bills }),
      setupComplete: true,
      welcomeSeen: true,
      onboardingComplete: true,
      signedUp: true,
      permissionsSeen: true,
      allSetSeen: true,
    });
  };

  const handleReset = () => {
    setConfirmReset(false);
    clearData().then(() => {
      setCurrency(defaultData.currency);
      setData({ ...defaultData });
      setDraft(emptyDraft());
      setScreen("intro");
    });
  };

  // ---- adding and editing ----
  const handleEntrySubmit = (entry: SheetEntry) => {
    const sign = entry.type === "spend" ? -1 : entry.type === "income" ? 1 : 0;
    updateData({
      balance: data.balance + sign * entry.amount,
      oneOffs: [...data.oneOffs, { id: generateId(), ...entry }],
    });
    setToast(entry.type === "spend" ? "Spend logged" : entry.type === "bill" ? "Bill added" : "Income added");
  };

  const handleSaveBill = (bill: Bill) => {
    const exists = data.bills.some((b) => b.id === bill.id);
    updateData({
      bills: exists
        ? data.bills.map((b) => (b.id === bill.id ? bill : b))
        : [...data.bills, { ...bill, id: generateId() }],
    });
    setToast(exists ? "Bill updated" : "Bill added");
  };

  const handleDeleteBill = (id: string) => {
    updateData({ bills: data.bills.filter((b) => b.id !== id) });
    setToast("Bill removed");
  };

  const handleSaveOneOff = (entry: OneOffEntry) => {
    updateData({ oneOffs: data.oneOffs.map((e) => (e.id === entry.id ? entry : e)) });
    setToast("Bill updated");
  };

  const handleDeleteOneOff = (id: string) => {
    updateData({ oneOffs: data.oneOffs.filter((e) => e.id !== id) });
    setToast("Bill removed");
  };

  const handleSavePaycheck = (p: { payAmount: number; payFrequency: PayFrequency; nextPayday: string }) => {
    updateData(p);
    setToast("Paycheck updated");
  };

  const handlePlateTap = (tap: PlateTap) => {
    if (tap.kind === "safe") return setScreen("explain");
    if (tap.kind === "more") return setScreen("plan");
    if (tap.kind === "account") return setEditTarget({ kind: "balance", balance: data.balance });
    if (tap.bill.oneOff) {
      const entry = data.oneOffs.find((e) => e.id === tap.bill.id);
      if (entry) setEditTarget({ kind: "oneOff", entry });
      return;
    }
    const bill = data.bills.find((b) => b.id === tap.bill.id);
    if (bill) setEditTarget({ kind: "bill", bill });
  };

  // ---- menu ----
  const handleExport = () => {
    exportData(data);
    setToast("Backup downloaded");
  };

  const handleImport = (text: string) => {
    try {
      replaceData(parseImport(text));
      setToast("Backup restored");
    } catch {
      setToast("Couldn't read that backup file");
    }
  };

  const handleEnableNotifications = async () => {
    const state = await requestNotify();
    setNotifPerm(state);
    if (state === "granted") setToast("Alerts are on");
    else if (state === "denied") setToast("Alerts are blocked. Allow them in your browser settings.");
  };

  const handleTestNotification = async () => {
    const ok = await sendTestNotification();
    setToast(ok ? "Test notification sent" : "Couldn't send a notification");
  };

  const clearToast = useCallback(() => setToast(null), []);

  const over = (name: Screen) => ({
    className: screen === name ? "screen on" : "screen",
    inert: screen !== name,
  });

  return (
    <div className="phone" ref={phone}>
      <main style={{ display: "contents" }}>
        <div className="scene" ref={scene} inert={screen !== pose}>
          <div className="light" />
          <IntroSlots
            on={screen === "intro"}
            beat={beat}
            onStart={() => {
              setDraft(emptyDraft());
              setScreen("s1");
            }}
            onSample={handleSample}
          />
          <SetupFlow
            step={step}
            draft={draft}
            setDraft={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            nextPayday={stacked.nextPayday}
            low={isLow(height)}
            onStep={(n) => setScreen(n === 0 ? "intro" : (`s${n}` as Screen))}
            onFinish={handleFinish}
          />
          {screen && (
            <>
              <HomeSlots
                on={screen === "home"}
                data={data}
                projection={projection}
                onAddBill={() => setEditTarget({ kind: "bill", bill: newBill() })}
                onPlan={() => setScreen("plan")}
              />
              <ExplainSlots
                on={screen === "explain"}
                balance={data.balance}
                projection={projection}
                onDone={() => setScreen("home")}
              />
              <Stack
                balance={source.balance}
                projection={stacked}
                pose={pose}
                beat={beat}
                height={height}
                onTap={handlePlateTap}
              />
            </>
          )}
        </div>

        <section {...over("plan")}>
          <PlanScreen data={data} projection={projection} onEdit={setEditTarget} />
        </section>
        <section {...over("menu")}>
          <MenuScreen
            data={data}
            onOpenInsights={() => setScreen("patterns")}
            onReset={() => setConfirmReset(true)}
            onClearSample={handleReset}
            onExport={handleExport}
            onImport={handleImport}
            notifPerm={notifPerm}
            onEnableNotifications={handleEnableNotifications}
            onTestNotification={handleTestNotification}
            onSetCurrency={(c: CurrencyCode) => {
              setCurrency(c); // so this very render formats with it
              updateData({ currency: c });
            }}
            onSetWeekStart={(w: WeekStart) => updateData({ weekStart: w })}
            onLoadDemo={(scenario) => replaceData(getDemoData(scenario))}
            onPreviewPayday={() => setScreen("payday")}
          />
        </section>
        <section {...over("patterns")}>
          <InsightsScreen data={data} onBack={() => setScreen("menu")} />
        </section>
        <section {...over("payday")}>
          <PaydayScreen
            projection={projection}
            onDismiss={() => {
              updateData({ lastPaydayCelebrated: format(new Date(), "yyyy-MM-dd") });
              setScreen("home");
            }}
          />
        </section>
      </main>

      <TabBar
        active={(screen && TAB[screen]) || "home"}
        visible={!!screen && !!TAB[screen]}
        onChange={setScreen}
        onAdd={() => setSheetOpen(true)}
      />

      <AnimatePresence>{toast && <Toast key={toast} message={toast} onDone={clearToast} />}</AnimatePresence>
      <EntrySheet open={sheetOpen} onClose={() => setSheetOpen(false)} onSubmit={handleEntrySubmit} />
      <EditSheet
        target={editTarget}
        onClose={() => setEditTarget(null)}
        onSaveBalance={(balance) => updateData({ balance })}
        onSavePaycheck={handleSavePaycheck}
        onSaveBill={handleSaveBill}
        onDeleteBill={handleDeleteBill}
        onSaveOneOff={handleSaveOneOff}
        onDeleteOneOff={handleDeleteOneOff}
      />
      <ConfirmSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        onExport={handleExport}
      />
    </div>
  );
}
