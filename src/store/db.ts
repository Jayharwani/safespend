import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AppData } from "../types";
import type { Reminder } from "../logic/reminders";
import { fromDay, paydayFrom, startOfDay, toDay } from "../logic/dates";

/**
 * Where the numbers are kept: one record in IndexedDB, on this phone only.
 * Every save writes the whole record at once, so a save that is cut off can
 * never leave half of it. If IndexedDB is blocked, localStorage is used.
 */

const DB_NAME = "headroom";
const STORE = "app";
const KEY = "data";
/** The reminders for the coming days, and the day of the last one. notification-sw.js reads these too. */
const REMINDERS = "reminders";
const REMINDED = "reminded";
const LEGACY_KEY = "safespend-data";
export const SCHEMA_VERSION = 2;

type Saved = Partial<AppData> & { schemaVersion?: number };

interface HeadroomDB extends DBSchema {
  app: { key: string; value: unknown };
}

export const emptyData = (now = new Date()): AppData => ({
  balance: 0,
  payAmount: 0,
  nextPayday: toDay(now),
  payFrequency: "fortnightly",
  bills: [],
  oneOffs: [],
  setupComplete: false,
  currency: "USD",
  weekStart: "monday",
  settledOn: toDay(now),
  payAnchor: toDay(now),
  reminders: false,
  setupStep: 0,
  welcomeSeen: false,
  onboardingComplete: false,
  signedUp: false,
  permissionsSeen: false,
  allSetSeen: false,
  lastPaydayCelebrated: "",
  lastNotified: "",
});

/** Brings anything saved by an older version up to date. Nothing is thrown away. */
export function migrate(raw: Saved | null | undefined, now = new Date()): AppData {
  const { schemaVersion = 1, ...saved } = raw ?? {};
  const data: AppData = { ...emptyData(now), ...saved };

  if (schemaVersion < 2) {
    // Older versions moved a payday that had passed without asking. Do that one
    // last time, so nobody is asked about a payday from months ago.
    const picked = fromDay(data.nextPayday);
    data.payAnchor = data.nextPayday.slice(0, 10);
    data.nextPayday = toDay(paydayFrom(picked, data.payFrequency, startOfDay(now)));
    // Older versions sent alerts whenever the phone allowed them.
    data.reminders = "Notification" in globalThis && Notification.permission === "granted";
  }
  return data;
}

let opening: Promise<IDBPDatabase<HeadroomDB>> | null = null;
const db = () =>
  (opening ??= openDB<HeadroomDB>(DB_NAME, 1, {
    upgrade(d) {
      if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
    },
  }));

function readLegacy(): Saved | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function dropLegacy() {
  try {
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* blocked, so there is nothing to remove */
  }
}

export async function load(): Promise<AppData> {
  try {
    const saved = (await (await db()).get(STORE, KEY)) as Saved | undefined;
    if (saved) return migrate(saved);
    const legacy = readLegacy();
    if (!legacy) return emptyData();
    const data = migrate(legacy);
    await save(data);
    dropLegacy();
    return data;
  } catch {
    return migrate(readLegacy());
  }
}

export async function save(data: AppData): Promise<void> {
  const record = { ...data, schemaVersion: SCHEMA_VERSION };
  try {
    await (await db()).put(STORE, record, KEY);
  } catch {
    try {
      localStorage.setItem(LEGACY_KEY, JSON.stringify(record));
    } catch {
      /* nowhere left to write */
    }
  }
}

export async function saveReminders(list: Reminder[]): Promise<void> {
  try {
    await (await db()).put(STORE, list, REMINDERS);
  } catch {
    /* reminders in the background need IndexedDB */
  }
}

/** True once a day: the first caller on a day may send that day's reminder. */
export async function claimReminder(day: string): Promise<boolean> {
  try {
    const tx = (await db()).transaction(STORE, "readwrite");
    if ((await tx.store.get(REMINDED)) === day) return false;
    await tx.store.put(day, REMINDED);
    await tx.done;
    return true;
  } catch {
    return false;
  }
}

export async function wipe(): Promise<void> {
  try {
    await (await db()).clear(STORE);
  } catch {
    /* blocked, so there is nothing to remove */
  }
  dropLegacy();
}
