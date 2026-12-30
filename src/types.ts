export type PayFrequency = "weekly" | "fortnightly" | "monthly";
export type CurrencyCode = "USD" | "INR" | "GBP" | "EUR";
export type WeekStart = "monday" | "sunday";

/** A bill that comes back every month. */
export interface Bill {
  id: string;
  name: string;
  amount: number;
  dayOfMonth: number;
}

/** Something that happened, or falls due, once. */
export interface OneOffEntry {
  id: string;
  name: string;
  amount: number;
  /** YYYY-MM-DD, a local date. */
  date: string;
  type: "bill" | "income" | "spend";
}

/** The one saved record. Fields are only ever added, never renamed. */
export interface AppData {
  balance: number;
  payAmount: number;
  /** YYYY-MM-DD, a local date. */
  nextPayday: string;
  payFrequency: PayFrequency;
  bills: Bill[];
  oneOffs: OneOffEntry[];
  setupComplete: boolean;
  currency: CurrencyCode;
  weekStart: WeekStart;
  /** Set while the app is showing the sample money. */
  sample?: boolean;

  // Added in version 2
  /** Bills due before this day have already come off the balance. */
  settledOn: string;
  /** The payday that was picked. Later ones are counted from it, so the 31st stays the 31st. */
  payAnchor: string;
  reminders: boolean;
  /** The setup question to come back to. 0 means setup has not started. */
  setupStep: 0 | 1 | 2 | 3;

  // Not used any more. Kept so older backups and saved data stay whole.
  welcomeSeen: boolean;
  onboardingComplete: boolean;
  signedUp: boolean;
  permissionsSeen: boolean;
  allSetSeen: boolean;
  lastPaydayCelebrated: string;
  lastNotified: string;
}
