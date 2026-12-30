import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { format, isSameDay, parseISO } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import type { AppData, Bill, OverlayScreen, PayFrequency, TabId } from "./types";
import { defaultData, generateId } from "./lib/storage";
import { initData, persist, clearData, exportData, parseImport } from "./lib/db";
import { currencySymbol, projectBudget, setCurrency } from "./lib/finance";
import type { CurrencyCode, WeekStart } from "./types";
import { getDemoData } from "./lib/demos";
import { getHeadsUp } from "./lib/headsup";
import {
  notifyState,
  requestNotify,
  sendTestNotification,
  sendHeadsUp,
  type NotifyState,
} from "./lib/notify";
import HeadsUpBanner from "./components/HeadsUpBanner";
import InstallHint from "./components/InstallHint";
import OfflineNotice from "./components/OfflineNotice";
import ConfirmSheet from "./components/ConfirmSheet";
import TabBar from "./components/TabBar";
import SplashIntro from "./components/SplashIntro";
import OnboardingScreen from "./components/OnboardingScreen";
import SignUpScreen from "./components/SignUpScreen";
import PermissionsScreen from "./components/PermissionsScreen";
import SetupFlow from "./components/SetupFlow";
import AllSetScreen from "./components/AllSetScreen";
import TodayScreen from "./components/TodayScreen";
import PlanScreen from "./components/PlanScreen";
import MenuScreen from "./components/MenuScreen";
import InsightsScreen from "./components/InsightsScreen";
import PaydayScreen from "./components/PaydayScreen";
import EntrySheet, { type SheetEntry } from "./components/EntrySheet";
import EditSheet, { type EditTarget } from "./components/EditSheet";
import Toast from "./components/Toast";
import SkyCanvas from "./stage/SkyCanvas";
import { stage } from "./stage/stage";

export default function App() {
  const [data, setData] = useState<AppData>(defaultData);
  const [hydrated, setHydrated] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [tab, setTab] = useState<TabId>("today");
  const [overlay, setOverlay] = useState<OverlayScreen>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showPayday, setShowPayday] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotifyState>(() => notifyState());
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const projection = useMemo(() => projectBudget(data), [data]);
  const headsUp = useMemo(() => getHeadsUp(projection, projection.paydayLabel), [projection]);

  // The animated intro plays until it calls onDone (introDone) AND data is
  // hydrated; the destination screen reveals beneath it via the exit.
  const splashActive = !introDone || !hydrated;

  // Hydrate from IndexedDB (migrating any legacy localStorage on first run).
  useEffect(() => {
    let alive = true;
    initData().then((loaded) => {
      if (alive) {
        setCurrency(loaded.currency); // before first render so money formats correctly
        stage.setSymbol(currencySymbol());
        setData(loaded);
        setHydrated(true);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  // Keep the active currency in sync when the preference changes.
  useEffect(() => {
    if (!hydrated) return;
    setCurrency(data.currency);
    stage.setSymbol(currencySymbol());
  }, [data.currency, hydrated]);

  useEffect(() => {
    if (!data.setupComplete || splashActive) return;
    const today = format(new Date(), "yyyy-MM-dd");
    const isPayday =
      projection.daysUntilPayday === 0 || isSameDay(parseISO(data.nextPayday), new Date());
    if (isPayday && data.lastPaydayCelebrated !== today) {
      setShowPayday(true);
    }
  }, [data.setupComplete, data.nextPayday, data.lastPaydayCelebrated, projection.daysUntilPayday, splashActive]);

  // On-open local notification: fire at most once per day when there's a
  // notify-worthy heads-up (a projected dip, or payday) and permission is on.
  useEffect(() => {
    if (!hydrated || !data.setupComplete || splashActive) return;
    if (notifPerm !== "granted" || !headsUp?.notify) return;
    const today = format(new Date(), "yyyy-MM-dd");
    if (data.lastNotified === today) return;
    sendHeadsUp(headsUp.message, headsUp.tag);
    updateData({ lastNotified: today });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, data.setupComplete, splashActive, notifPerm, headsUp]);

  const updateData = useCallback((patch: Partial<AppData>) => {
    setData((prev) => {
      const next = { ...prev, ...patch };
      persist(next);
      return next;
    });
  }, []);

  const handleSetupComplete = (patch: Partial<AppData>) => {
    updateData({ ...patch, setupComplete: true, allSetSeen: false });
  };

  const handleEntrySubmit = (entry: SheetEntry) => {
    if (entry.type === "spend") {
      updateData({
        balance: data.balance - entry.amount,
        oneOffs: [
          ...data.oneOffs,
          { id: generateId(), name: entry.name, amount: entry.amount, date: entry.date, type: "spend" },
        ],
      });
      setToast("Spend logged");
      stage.hop();
    } else if (entry.type === "bill") {
      updateData({
        oneOffs: [
          ...data.oneOffs,
          { id: generateId(), name: entry.name, amount: entry.amount, date: entry.date, type: "bill" },
        ],
      });
      setToast("Bill added");
    } else {
      updateData({
        balance: data.balance + entry.amount,
        oneOffs: [
          ...data.oneOffs,
          { id: generateId(), name: entry.name, amount: entry.amount, date: entry.date, type: "income" },
        ],
      });
      setToast("Income added");
    }
  };

  const handleSaveBill = (bill: Bill) => {
    const exists = data.bills.some((b) => b.id === bill.id);
    if (exists) {
      updateData({ bills: data.bills.map((b) => (b.id === bill.id ? bill : b)) });
      setToast("Bill updated");
    } else {
      updateData({ bills: [...data.bills, { ...bill, id: generateId() }] });
      setToast("Bill added");
    }
  };

  const handleDeleteBill = (id: string) => {
    updateData({ bills: data.bills.filter((b) => b.id !== id) });
    setToast("Bill removed");
  };

  const handleSavePaycheck = (p: {
    payAmount: number;
    payFrequency: PayFrequency;
    nextPayday: string;
  }) => {
    updateData(p);
    setToast("Paycheck updated");
  };

  const handleReset = () => {
    setConfirmReset(false);
    clearData().then(() => {
      setData({ ...defaultData });
      setTab("today");
      setOverlay(null);
      setIntroDone(false); // replay the intro on the way back to setup
    });
  };

  const clearToast = useCallback(() => setToast(null), []);

  const handleIntroDone = () => {
    setIntroDone(true);
  };

  const handleLoadDemo = (scenario: "healthy" | "tight" | "danger") => {
    const demo = getDemoData(scenario);
    setData(demo);
    persist(demo);
    setTab("today");
  };

  const handleExport = () => {
    exportData(data);
    setToast("Backup downloaded");
  };

  const handleImport = (text: string) => {
    try {
      const imported = parseImport(text);
      setData(imported);
      persist(imported);
      setTab("today");
      setOverlay(null);
      setToast("Backup restored");
    } catch {
      setToast("Couldn't read that backup file");
    }
  };

  const dismissPayday = () => {
    updateData({ lastPaydayCelebrated: format(new Date(), "yyyy-MM-dd") });
    setShowPayday(false);
  };

  const handleEnableNotifications = async () => {
    const state = await requestNotify();
    setNotifPerm(state);
    if (state === "granted") setToast("Alerts are on");
    else if (state === "denied") setToast("Alerts are blocked. Allow them in your browser settings.");
  };

  const handleTestNotification = async () => {
    if (notifyState() !== "granted") {
      const state = await requestNotify();
      setNotifPerm(state);
      if (state !== "granted") {
        setToast("Allow notifications first");
        return;
      }
    }
    const ok = await sendTestNotification();
    setToast(ok ? "Test notification sent" : "Couldn't send a notification");
  };

  // Onboarding "Turn on alerts": the friendly pre-ask before the system prompt.
  const handleOnboardingAllow = async () => {
    const state = await requestNotify();
    setNotifPerm(state);
    updateData({ permissionsSeen: true });
  };

  const renderRoutes = (): { id: string; screen: ReactNode } => {
    if (!data.onboardingComplete) {
      const done = () => updateData({ onboardingComplete: true, welcomeSeen: true });
      return { id: "onboarding", screen: <OnboardingScreen onComplete={done} onSkip={done} /> };
    }
    if (!data.signedUp) {
      return { id: "signup", screen: <SignUpScreen onGuest={() => updateData({ signedUp: true })} /> };
    }
    if (!data.permissionsSeen) {
      return {
        id: "permissions",
        screen: (
          <PermissionsScreen
            onAllow={handleOnboardingAllow}
            onSkip={() => updateData({ permissionsSeen: true })}
          />
        ),
      };
    }
    if (!data.setupComplete) {
      return { id: "setup", screen: <SetupFlow onComplete={handleSetupComplete} /> };
    }
    if (!data.allSetSeen) {
      return {
        id: "allset",
        screen: (
          <AllSetScreen data={data} projection={projection} onContinue={() => updateData({ allSetSeen: true })} />
        ),
      };
    }
    if (showPayday) {
      return {
        id: "payday",
        screen: <PaydayScreen data={data} projection={projection} onDismiss={dismissPayday} />,
      };
    }
    if (overlay === "insights") {
      return { id: "insights", screen: <InsightsScreen data={data} onBack={() => setOverlay(null)} /> };
    }
    return {
      id: tab,
      screen: (
        <main className="screen">
          {tab === "today" && (
            <TodayScreen
              data={data}
              projection={projection}
              onEditBalance={() => setEditTarget({ kind: "balance", balance: data.balance })}
              banner={
                <>
                  {/* When it's only tight, the headline already says so. */}
                  {headsUp && headsUp.level !== "tight" && !bannerDismissed && (
                    <HeadsUpBanner
                      headsUp={headsUp}
                      onAdjust={() => setTab("plan")}
                      onDismiss={() => setBannerDismissed(true)}
                    />
                  )}
                  <OfflineNotice />
                  <InstallHint />
                </>
              }
            />
          )}
          {tab === "plan" && <PlanScreen data={data} projection={projection} onEdit={setEditTarget} />}
          {tab === "menu" && (
            <MenuScreen
              data={data}
              projection={projection}
              onOpenInsights={() => setOverlay("insights")}
              onReset={() => setConfirmReset(true)}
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
              onLoadDemo={handleLoadDemo}
              onPreviewPayday={() => setShowPayday(true)}
            />
          )}
        </main>
      ),
    };
  };

  const route = splashActive ? null : renderRoutes();
  const inTabs = route?.id === tab;

  return (
    <>
      <SkyCanvas />

      {route && (
        <motion.div
          key={route.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.32, ease: "easeOut" }}
        >
          {route.screen}
        </motion.div>
      )}
      {inTabs && <TabBar active={tab} onChange={setTab} onAdd={() => setSheetOpen(true)} />}

      <EntrySheet open={sheetOpen} onClose={() => setSheetOpen(false)} onSubmit={handleEntrySubmit} />
      <EditSheet
        target={editTarget}
        onClose={() => setEditTarget(null)}
        onSaveBalance={(balance) => updateData({ balance })}
        onSavePaycheck={handleSavePaycheck}
        onSaveBill={handleSaveBill}
        onDeleteBill={handleDeleteBill}
      />
      <ConfirmSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        onExport={handleExport}
      />

      <AnimatePresence>{toast && <Toast key={toast} message={toast} onDone={clearToast} />}</AnimatePresence>
      <AnimatePresence>{splashActive && <SplashIntro onDone={handleIntroDone} />}</AnimatePresence>
    </>
  );
}
