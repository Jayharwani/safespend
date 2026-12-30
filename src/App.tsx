import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cents, calc } from "./logic/today";
import { paydayHasCome, settleBills } from "./logic/changes";
import { toDay } from "./logic/dates";
import { setCurrency } from "./logic/money";
import { comingReminders, reminderFor } from "./logic/reminders";
import { sampleData } from "./logic/sample";
import { amount, caption, names } from "./logic/words";
import { Intro } from "./screens/Intro";
import { Settings } from "./screens/Settings";
import { Setup, type Step } from "./screens/Setup";
import { Spending } from "./screens/Spending";
import { Today } from "./screens/Today";
import { shape } from "./shape/shape";
import { ShapeLayer } from "./shape/ShapeLayer";
import { AddBill, EditBill } from "./sheets/BillSheets";
import type { SheetName, SheetProps } from "./sheets/kinds";
import { ChangeBalance, ChangePayday, ChooseCurrency, ChooseWeekStart, DeleteEverything, PayCameIn, Why } from "./sheets/MoneySheets";
import { AddSpend, EditSpend } from "./sheets/SpendSheets";
import { readBackup, saveBackup } from "./store/backup";
import { claimReminder, emptyData, load, save, saveReminders, wipe } from "./store/db";
import { askToNotify, howToAllow, notify, notifyState, remindInBackground } from "./store/notify";
import { useToday } from "./store/useToday";
import type { AppData } from "./types";
import { Button } from "./ui/Basics";
import { NavBar, type Tab } from "./ui/NavBar";
import { Sheet } from "./ui/Sheet";
import { Snackbar, type Snack } from "./ui/Snackbar";
import { useBack } from "./ui/useBack";

type Screen = "intro" | "q1" | "q2" | "q3" | Tab;
const isTab = (s: Screen | null): s is Tab => s === "today" || s === "spending" || s === "settings";

export default function App() {
  const today = useToday();
  const [data, setData] = useState<AppData>(emptyData);
  const [screen, setScreen] = useState<Screen | null>(null); // null until the saved numbers are in
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [snack, setSnack] = useState<Snack | null>(null);
  const [again, setAgain] = useState(false);
  const [fab, setFab] = useState(false);
  const [toTop, setToTop] = useState(0);
  const [step, setStep] = useState<Step>(1);
  const [permission, setPermission] = useState(notifyState);
  const [refused, setRefused] = useState(false);
  const phone = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState("");

  setCurrency(data.currency); // before anything below writes money
  const answer = useMemo(() => calc(data, today), [data, today]);
  const example = useMemo(() => sampleData(today), [today]);
  const payWaiting = paydayHasCome(data, today);

  // ---- the saved record ----
  const now = useRef(data);
  const commit = useCallback((next: AppData) => {
    now.current = next;
    setCurrency(next.currency);
    setData(next);
    void save(next);
  }, []);

  // ---- moving between screens ----
  const at = useRef<Screen | null>(null);
  const go = useCallback((next: Screen) => {
    if (isTab(next) && next !== "today") shape.away();
    if (next === "today") shape.arrive(at.current);
    if (next.startsWith("q")) setStep(Number(next[1]) as Step);
    at.current = next;
    setScreen(next);
    setFab(next === "spending");
  }, []);

  useEffect(() => {
    let left = false;
    void load().then((saved) => {
      if (left) return;
      now.current = saved;
      setCurrency(saved.currency);
      setData(saved);
      go(saved.setupComplete ? "today" : saved.setupStep ? `q${saved.setupStep}` : "intro");
    });
    return () => {
      left = true;
    };
  }, [go]);

  // The first screen is there at once, without a fade. 3D starts when it can be seen.
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!screen || seen) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        setSeen(true);
        shape.begin();
      });
    });
    return () => cancelAnimationFrame(id);
  }, [screen, seen]);

  // The size of the phone, or of the frame around it on a laptop.
  useLayoutEffect(() => {
    const el = phone.current!;
    const read = () => {
      shape.measure();
      // Words can wrap differently once the font is in.
      setSize(`${el.clientWidth}x${el.clientHeight} ${document.fonts.status}`);
    };
    void document.fonts.ready.then(read);
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // ---- sheets ----
  const openNow = useRef<SheetName | null>(null);
  const [opened, setOpened] = useState(0); // every opening starts fresh, also while the last one slides away
  const open = useCallback((next: SheetName) => {
    const first = !openNow.current;
    openNow.current = next;
    if (first && isTab(at.current)) {
      const a = calc(now.current, today);
      if (at.current !== "today") shape.bring(a.state);
      shape.show(amount(a), caption(a)); // it may have scrolled into the top bar
    }
    setSheet(next);
    setOpened((n) => n + 1);
  }, [today]);
  const close = useCallback(() => {
    openNow.current = null;
    setSheet(null);
    setFab(at.current === "spending");
    if (at.current === "spending" || at.current === "settings") shape.away();
  }, []);

  /** Every change can be undone, by putting back exactly what was there. */
  const act = useCallback((text: string, next: AppData) => {
    if (!openNow.current) return; // the sheet is on its way out, so this is a second tap
    const before = now.current;
    commit(next);
    navigator.vibrate?.(10);
    close();
    setSnack({ text, undo: () => commit(before) });
  }, [commit, close]);

  // ---- days that pass ----
  useEffect(() => {
    if (!screen || !data.setupComplete || data.settledOn >= toDay(today)) return;
    const { data: next, paid } = settleBills(data, today);
    commit(next);
    if (!paid.length) return;
    const total = paid.reduce((t, b) => t + cents(b.amount), 0);
    setSnack({
      text: `${names(paid)} paid`,
      // Not the whole record: the day has still passed.
      undo: () => commit({ ...now.current, balance: (cents(now.current.balance) + total) / 100 }),
    });
  }, [screen, data, today, commit]);

  // On payday the app asks what came in, once per visit. After that, tap Payday.
  const asked = useRef<Date | null>(null);
  useEffect(() => {
    if (!payWaiting || screen !== "today" || sheet || snack || asked.current === today) return;
    const t = setTimeout(() => {
      asked.current = today;
      open({ kind: "pay" });
    }, 700);
    return () => clearTimeout(t);
  }, [payWaiting, screen, sheet, snack, today, open]);

  // ---- reminders ----
  const reminders = data.reminders && permission === "granted";
  useEffect(() => {
    if (!screen) return;
    void saveReminders(reminders ? comingReminders(data, today) : []);
    const r = reminders && reminderFor(data, today);
    if (r) void claimReminder(r.day).then((mine) => mine && notify(r.title, r.body, "headroom-day"));
  }, [screen, data, today, reminders]);

  const toggleReminders = async () => {
    if (reminders) {
      commit({ ...now.current, reminders: false });
      return void remindInBackground(false);
    }
    const state = await askToNotify();
    setPermission(state);
    setRefused(state !== "granted");
    if (state !== "granted") return;
    commit({ ...now.current, reminders: true });
    void remindInBackground(true);
    // One at a time: today's own reminder says enough.
    if (!reminderFor(now.current, today)) void notify("Reminders are on", "Headroom will tell you before you run low.", "headroom-on");
  };

  // ---- starting, and starting over ----
  const startSetup = () => {
    const { currency, weekStart } = now.current;
    commit({ ...emptyData(today), currency, weekStart, setupStep: 1 });
    go("q1");
  };
  const finishSetup = () => {
    commit({ ...now.current, setupComplete: true, setupStep: 0, settledOn: toDay(today) });
    go("today");
  };
  const deleteAll = () => {
    openNow.current = null;
    setSheet(null);
    setSnack(null);
    void wipe();
    void remindInBackground(false);
    now.current = emptyData(today);
    setData(now.current);
    setAgain(false);
    go("intro");
  };
  const restore = (text: string) => {
    try {
      const next = readBackup(text);
      const before = now.current;
      commit(next);
      setSnack({ text: "Backup restored", undo: () => commit(before) });
    } catch {
      setSnack({ text: "That file is not a Headroom backup" });
    }
  };

  // ---- the phone's back button ----
  const canGoBack = !!sheet || screen === "spending" || screen === "settings" || screen === "q2" || screen === "q3" || (screen === "intro" && again);
  useBack(canGoBack, () => {
    if (openNow.current) close();
    else if (screen === "q2") go("q1");
    else if (screen === "q3") go("q2");
    else if (screen === "intro") go("settings");
    else go("today");
  });

  const props: SheetProps = { data, today, answer, act, open, close };
  const inSetup = screen === "q3";
  const covered = !!sheet;
  const endSnack = useCallback(() => setSnack(null), []);
  const introAnswer = again && (answer.state === "good" || answer.state === "low") ? answer : calc(example, today);

  return (
    <div className={`phone ${seen ? "" : "starting"} ${covered ? "asking" : ""} ${snack ? "snacking" : ""}`} ref={phone}>
      <Today
        on={screen === "today"}
        covered={covered}
        answer={answer}
        hasBills={data.bills.length > 0 || answer.due.length > 0}
        payWaiting={payWaiting}
        today={today}
        size={size}
        toTop={toTop}
        open={open}
        onFab={setFab}
      />
      <Spending on={screen === "spending"} covered={covered} data={data} today={today} open={open} />
      <Settings
        on={screen === "settings"}
        covered={covered}
        data={{ ...data, reminders }}
        answer={answer}
        today={today}
        payWaiting={payWaiting}
        remindersNote={refused || permission === "denied" ? howToAllow(permission) : ""}
        open={open}
        onReminders={toggleReminders}
        onHow={() => {
          setAgain(true);
          go("intro");
        }}
        onOwnMoney={startSetup}
        onSave={() => {
          saveBackup(data);
          setSnack({ text: "Backup saved" });
        }}
        onRestore={restore}
      />
      <NavBar on={isTab(screen)} tab={screen} inert={covered} onTab={go} />
      <Button className={`fab ${fab && !covered ? "on" : ""}`} icon="add" inert={!fab || covered} onClick={() => open({ kind: "spend" })}>
        Add spend
      </Button>
      <Snackbar snack={snack} onDone={endSnack} />
      <ShapeLayer />
      <Intro
        on={screen === "intro"}
        again={again}
        number={amount(introAnswer)}
        onStart={again ? () => go("settings") : startSetup}
        onSample={() => {
          commit(example);
          go("today");
        }}
      />
      <Setup
        step={step}
        on={!!screen?.startsWith("q")}
        covered={covered}
        data={data}
        today={today}
        size={size}
        save={commit}
        open={open}
        onStep={(n) => (n ? go(`q${n}`) : go("intro"))}
        onDone={finishSetup}
      />
      <Sheet opened={sheet ? opened : 0} onClose={close}>
        {sheet?.kind === "spend" && (
          <AddSpend
            {...props}
            onSaved={() => {
              if (screen !== "today") return;
              setToTop((n) => n + 1);
              shape.notch();
            }}
          />
        )}
        {sheet?.kind === "editSpend" && <EditSpend {...props} id={sheet.id} />}
        {sheet?.kind === "why" && <Why {...props} />}
        {sheet?.kind === "balance" && <ChangeBalance {...props} />}
        {sheet?.kind === "payday" && <ChangePayday {...props} />}
        {sheet?.kind === "pay" && <PayCameIn {...props} />}
        {sheet?.kind === "bill" && (
          <AddBill
            {...props}
            name={sheet.name}
            save={
              inSetup
                ? (next) => {
                    commit(next);
                    navigator.vibrate?.(8);
                    close();
                  }
                : undefined
            }
          />
        )}
        {sheet?.kind === "editBill" && <EditBill {...props} bill={sheet.bill} />}
        {sheet?.kind === "currency" && <ChooseCurrency {...props} />}
        {sheet?.kind === "week" && <ChooseWeekStart {...props} />}
        {sheet?.kind === "wipe" && <DeleteEverything {...props} onDelete={deleteAll} />}
      </Sheet>
    </div>
  );
}
