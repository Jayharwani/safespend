import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { addDays, format } from "date-fns";
import { AnimatePresence } from "framer-motion";
import type { AppData, Bill, EntryType, TabId, UpcomingBill } from "./types";
import { defaultData } from "./lib/storage";
import { initData, persist, clearData, exportData, parseImport } from "./lib/db";
import { projectBudget, setCurrency } from "./lib/finance";
import { isUntouchedSample, sampleData } from "./lib/sample";
import { getHeadsUp } from "./lib/headsup";
import { notifyState, requestNotify, sendHeadsUp, sendWelcome, type NotifyState } from "./lib/notify";
import Stack, { isLow, type PlateTap, type Pose } from "./components/Stack";
import IntroSlots, { INTRO } from "./components/IntroSlots";
import SetupFlow, { type SetupDraft, type SetupStep } from "./components/SetupFlow";
import HomeSlots from "./components/HomeSlots";
import ExplainSlots from "./components/ExplainSlots";
import Screen from "./components/Screen";
import PlanScreen from "./components/PlanScreen";
import MenuScreen from "./components/MenuScreen";
import InsightsScreen from "./components/InsightsScreen";
import TabBar from "./components/TabBar";
import ConfirmSheet from "./components/ConfirmSheet";
import EntrySheet from "./components/EntrySheet";
import EditSheet, { type EditTarget } from "./components/EditSheet";
import Toast, { type ToastMessage } from "./components/Toast";

/** The stack in one of its poses, or a screen that slides over it. */
type View = Pose | "plan" | "menu" | "patterns";
const POSES: View[] = ["intro", "s1", "s2", "s3", "home", "explain"];
const TAB: Partial<Record<View, TabId>> = { home: "home", plan: "plan", menu: "menu", patterns: "menu" };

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

/** Lets the sheet slide away first, so you see the number roll. */
const SHEET_AWAY = 300;
const THEN_TOAST = 820;
const buzz = () => navigator.vibrate?.(8);

export default function App() {
  const [data, setData] = useState<AppData>(defaultData);
  const [screen, setScreen] = useState<View | null>(null); // null until the saved numbers are in
  const [beat, setBeat] = useState(0);
  const [draft, setDraft] = useState<SetupDraft>(emptyDraft);
  const [adding, setAdding] = useState<EntryType | null>(null);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [alerts, setAlerts] = useState<NotifyState>(() => notifyState());
  const [confirmReset, setConfirmReset] = useState(false);

  const phone = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [{ width, height }, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [sentenceEnd, setSentenceEnd] = useState(140);
  useLayoutEffect(() => {
    const el = phone.current;
    if (!el) return;
    const read = () => setSize({ width: el.clientWidth, height: el.clientHeight });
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
    setToast(null);
    setScreen("home");
  };

  /** Puts back exactly what was there, not a sum worked out in reverse. */
  const undoTo = (before: AppData) => () => {
    buzz();
    setCurrency(before.currency);
    setData((now) => {
      const back = { ...before, lastNotified: now.lastNotified };
      persist(back);
      return back;
    });
  };

  /** Saves at once. What you see is: sheet away, number rolls, then the toast. */
  const save = (patch: Partial<AppData>, text: string, to?: View) => {
    const before = data;
    persist({ ...before, ...patch });
    buzz();
    setToast(null);
    setTimeout(() => {
      updateData(patch);
      if (to) setScreen(to);
    }, SHEET_AWAY);
    setTimeout(() => setToast({ text, undo: undoTo(before) }), THEN_TOAST);
  };

  // At most one alert a day, sent when you open the app.
  useEffect(() => {
    if (!data.setupComplete || data.sample || alerts !== "granted") return;
    const today = format(new Date(), "yyyy-MM-dd");
    const headsUp = getHeadsUp(projection, data.balance);
    if (!headsUp || data.lastNotified === today) return;
    sendHeadsUp(headsUp.message, headsUp.tag);
    updateData({ lastNotified: today });
  }, [data, projection, alerts, updateData]);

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
    setToast(null);
    clearData().then(() => {
      setCurrency(defaultData.currency);
      setData({ ...defaultData });
      setDraft(emptyDraft());
      setScreen("intro");
    });
  };

  // ---- opening the right sheet ----
  const editBill = ({ id, oneOff }: UpcomingBill) => {
    const entry = oneOff && data.oneOffs.find((e) => e.id === id);
    const bill = !oneOff && data.bills.find((b) => b.id === id);
    if (entry) setEditTarget({ kind: "oneOff", entry });
    if (bill) setEditTarget({ kind: "bill", bill });
  };

  const handlePlateTap = (tap: PlateTap) => {
    if (tap.kind === "safe") setScreen("explain");
    else if (tap.kind === "more") setScreen("plan");
    else if (tap.kind === "account") setEditTarget({ kind: "balance" });
    else editBill(tap.bill);
  };

  // ---- menu ----
  const handleExport = () => {
    exportData(data);
    setToast({ text: "Backup saved" });
  };

  const handleImport = (text: string) => {
    try {
      const restored = parseImport(text);
      replaceData({ ...restored, setupComplete: true });
      setToast({ text: "Backup restored", undo: undoTo(data) });
    } catch {
      setToast({ text: "That file is not a Headroom backup" });
    }
  };

  const handleAlerts = async () => {
    const state = await requestNotify();
    setAlerts(state);
    if (state !== "granted") return;
    setToast({ text: "Alerts are on" });
    sendWelcome();
  };

  /** Settings change on the spot, so an older Undo would take them back too. */
  const changeSetting = (patch: Partial<AppData>) => {
    if (patch.currency) setCurrency(patch.currency); // so this very render formats with it
    setToast(null);
    updateData(patch);
  };

  const clearToast = useCallback(() => setToast(null), []);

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
            onStep={(n) => setScreen(n === 0 ? "intro" : (`s${n}` as View))}
            onFinish={handleFinish}
          />
          {screen && (
            <>
              <HomeSlots
                on={screen === "home"}
                data={data}
                projection={projection}
                onAddBill={() => setAdding("bill")}
                onPlan={() => setScreen("plan")}
              />
              <ExplainSlots
                on={screen === "explain"}
                balance={data.balance}
                projection={projection}
                onDone={() => setScreen("home")}
                onSentence={setSentenceEnd}
              />
              <Stack
                balance={source.balance}
                projection={stacked}
                pose={pose}
                beat={beat}
                width={width}
                height={height}
                sentenceEnd={sentenceEnd}
                onTap={handlePlateTap}
              />
            </>
          )}
        </div>

        <Screen on={screen === "plan"}>
          <PlanScreen
            data={data}
            projection={projection}
            onBalance={() => setEditTarget({ kind: "balance" })}
            onPaycheck={() => setEditTarget({ kind: "paycheck" })}
            onBill={editBill}
            onAddBill={() => setAdding("bill")}
          />
        </Screen>
        <Screen on={screen === "menu"}>
          <MenuScreen
            data={data}
            alerts={alerts}
            onOpenPatterns={() => setScreen("patterns")}
            onClearSample={() => (isUntouchedSample(data) ? handleReset() : setConfirmReset(true))}
            onAlerts={handleAlerts}
            onExport={handleExport}
            onImport={handleImport}
            onReset={() => setConfirmReset(true)}
            onCurrency={(currency) => changeSetting({ currency })}
            onWeekStart={(weekStart) => changeSetting({ weekStart })}
          />
        </Screen>
        <Screen on={screen === "patterns"}>
          <InsightsScreen
            data={data}
            projection={projection}
            onBack={() => setScreen("menu")}
            onAddSpend={() => setAdding("spend")}
          />
        </Screen>
      </main>

      <TabBar
        active={(screen && TAB[screen]) || "home"}
        visible={!!screen && !!TAB[screen]}
        onChange={setScreen}
        onAdd={() => setAdding("spend")}
      />

      <AnimatePresence>{toast && <Toast key={toast.text} {...toast} onDone={clearToast} />}</AnimatePresence>
      <EntrySheet
        type={adding}
        data={data}
        onType={setAdding}
        onClose={() => setAdding(null)}
        onSave={(patch, text) => save(patch, text, "home")}
      />
      <EditSheet target={editTarget} data={data} onClose={() => setEditTarget(null)} onSave={save} />
      <ConfirmSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        onExport={handleExport}
      />
    </div>
  );
}
