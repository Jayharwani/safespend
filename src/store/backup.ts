import type { AppData } from "../types";
import { toDay } from "../logic/dates";
import { migrate, SCHEMA_VERSION } from "./db";

/** Downloads everything as one JSON file. */
export function saveBackup(data: AppData) {
  const file = { app: "headroom", schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data };
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `headroom-backup-${toDay(new Date())}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const isNumber = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isEntry = (e: unknown): e is { amount: number; name: string } =>
  typeof e === "object" && e !== null && isNumber((e as { amount: unknown }).amount) && typeof (e as { name: unknown }).name === "string";
const isDay = (d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}/.test(d);

/** Reads a backup made by this version or any older one. Throws if it is something else. */
export function readBackup(text: string): AppData {
  const file = JSON.parse(text);
  const raw = file?.data ?? file;
  const ok =
    raw &&
    isNumber(raw.balance) &&
    isDay(raw.nextPayday) &&
    Array.isArray(raw.bills) &&
    raw.bills.every((b: unknown) => isEntry(b) && isNumber((b as { dayOfMonth?: unknown }).dayOfMonth)) &&
    (raw.oneOffs === undefined || (Array.isArray(raw.oneOffs) && raw.oneOffs.every((e: unknown) => isEntry(e) && isDay((e as { date?: unknown }).date))));
  if (!ok) throw new Error("Not a Headroom backup");
  return { ...migrate({ schemaVersion: file.schemaVersion, ...raw }), setupComplete: true };
}
