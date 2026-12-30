export type PayFrequency = "weekly" | "fortnightly" | "monthly";

export type CurrencyCode = "USD" | "INR" | "GBP" | "EUR";

export type WeekStart = "monday" | "sunday";

export type EntryType = "bill" | "income" | "spend";

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dayOfMonth: number;
}

export interface OneOffEntry {
  id: string;
  name: string;
  amount: number;
  date: string;
  type: EntryType;
}

export interface AppData {
  balance: number;
  payAmount: number;
  nextPayday: string;
  payFrequency: PayFrequency;
  bills: Bill[];
  oneOffs: OneOffEntry[];
  welcomeSeen: boolean;
  onboardingComplete: boolean;
  signedUp: boolean;
  permissionsSeen: boolean;
  allSetSeen: boolean;
  lastPaydayCelebrated: string;
  lastNotified: string;
  setupComplete: boolean;
  currency: CurrencyCode;
  weekStart: WeekStart;
  /** Set while the app is showing the built-in example. */
  sample?: boolean;
}

export interface UpcomingBill {
  /** The id of the monthly bill or one-time entry it comes from. */
  id: string;
  oneOff: boolean;
  name: string;
  amount: number;
  date: Date;
  dateLabel: string;
}

export type BudgetStatus = "healthy" | "tight" | "over";
export type TabId = "home" | "plan" | "menu";

export interface DayProjection {
  date: Date;
  dateLabel: string;
  balance: number;
  events: string[];
}

export interface BudgetProjection {
  safeToSpend: number;
  dailyAllowance: number;
  /** 0 on payday itself. */
  daysUntilPayday: number;
  /** The next payday still ahead, rolled forward from the saved one. */
  nextPayday: Date;
  paydayLabel: string;
  totalBillsBeforePayday: number;
  upcomingBills: UpcomingBill[];
  /** Due on or after payday, so they don't count yet. */
  laterBills: UpcomingBill[];
  status: BudgetStatus;
  lowestBalance: number;
  lowestBalanceDate: Date | null;
  lowestBalanceLabel: string;
  goesNegative: boolean;
  negativeDate: Date | null;
  negativeDateLabel: string;
  chartData: DayProjection[];
}
