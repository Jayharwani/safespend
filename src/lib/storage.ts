import type { AppData } from "../types";

/**
 * Pure data helpers. Persistence lives in db.ts (IndexedDB).
 */
export const defaultData: AppData = {
  balance: 0,
  payAmount: 0,
  nextPayday: new Date().toISOString().split("T")[0],
  payFrequency: "fortnightly",
  bills: [],
  oneOffs: [],
  welcomeSeen: false,
  onboardingComplete: false,
  signedUp: false,
  permissionsSeen: false,
  allSetSeen: false,
  lastPaydayCelebrated: "",
  lastNotified: "",
  setupComplete: false,
  currency: "USD",
  weekStart: "monday",
};

export function generateId(): string {
  // randomUUID only exists on https and localhost, so opening the app by its
  // network address (testing on a phone over Wi-Fi) needs another way.
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
