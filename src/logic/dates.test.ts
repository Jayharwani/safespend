import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { calendarDays, daysBetween, dayInMonth, fromDay, monthlyDates, nextMonthly, onDay, paydayFrom, toDay, when } from "./dates";

const day = fromDay;
const list = (d: Date[]) => d.map(toDay);

// One zone west of UTC, one east of it, one with a half hour.
describe.each(["America/Los_Angeles", "Pacific/Auckland", "Asia/Kolkata", "UTC"])("dates in %s", (zone) => {
  beforeAll(() => void vi.stubEnv("TZ", zone));
  afterAll(() => void vi.unstubAllEnvs());

  it("really runs in that zone", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toMatch(zone === "Asia/Kolkata" ? /Kolkata|Calcutta/ : zone);
  });

  it("reads and writes the same day", () => {
    for (const d of ["2027-01-14", "2026-12-31", "2028-02-29"]) expect(toDay(day(d))).toBe(d);
    expect(day("2027-01-14").getDate()).toBe(14);
    expect(toDay(day("2027-01-14T00:00:00.000Z"))).toBe("2027-01-14");
  });

  it("counts days across a clock change", () => {
    expect(daysBetween(day("2026-03-01"), day("2026-04-30"))).toBe(60);
    expect(daysBetween(day("2026-03-07"), day("2026-03-09"))).toBe(2);
    expect(daysBetween(day("2026-10-31"), day("2026-11-02"))).toBe(2);
    expect(daysBetween(new Date(2026, 11, 30, 23, 59), new Date(2026, 11, 31, 0, 1))).toBe(1);
  });

  it("puts day 31 on the last day of a shorter month", () => {
    expect(toDay(dayInMonth(2027, 1, 31))).toBe("2027-02-28");
    expect(list(monthlyDates(31, day("2027-01-15"), day("2027-05-01")))).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]);
    expect(toDay(nextMonthly(31, day("2027-02-10")))).toBe("2027-02-28");
  });

  it("leaves out the last day and keeps the first", () => {
    expect(list(monthlyDates(5, day("2027-01-05"), day("2027-02-05")))).toEqual(["2027-01-05"]);
    expect(list(monthlyDates(1, day("2027-02-01"), day("2027-03-04")))).toEqual(["2027-02-01", "2027-03-01"]);
  });

  it("moves payday to the next date", () => {
    expect(toDay(paydayFrom(day("2027-01-14"), "weekly", day("2027-01-15")))).toBe("2027-01-21");
    expect(toDay(paydayFrom(day("2027-01-14"), "fortnightly", day("2027-01-15")))).toBe("2027-01-28");
    expect(toDay(paydayFrom(day("2027-01-14"), "fortnightly", day("2027-01-14")))).toBe("2027-01-14");
    expect(toDay(paydayFrom(day("2026-02-20"), "fortnightly", day("2026-04-01")))).toBe("2026-04-03");
  });

  it("keeps a monthly payday on the 31st after a short month", () => {
    const picked = day("2027-01-31");
    expect(toDay(paydayFrom(picked, "monthly", day("2027-02-01")))).toBe("2027-02-28");
    expect(toDay(paydayFrom(picked, "monthly", day("2027-03-01")))).toBe("2027-03-31");
    expect(toDay(paydayFrom(picked, "monthly", day("2028-01-31")))).toBe("2028-01-31");
  });

  it("says the day in words", () => {
    const today = day("2026-12-30");
    expect(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-05", "2027-01-06", "2027-01-08"].map((d) => when(day(d), today))).toEqual([
      "Today", "Tomorrow", "Friday", "Tuesday", "Wed, Jan 6", "Fri, Jan 8",
    ]);
    expect(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-08"].map((d) => onDay(day(d), today))).toEqual(["today", "tomorrow", "on Friday", "Fri, Jan 8"]);
  });

  it("shows a calendar that starts this week and reaches a month ahead", () => {
    for (let i = 0; i < 400; i++) {
      const today = new Date(2026, 0, 1 + i);
      for (const start of ["monday", "sunday"] as const) {
        const days = calendarDays(today, start);
        expect(days[0].getDay()).toBe(start === "monday" ? 1 : 0);
        expect(daysBetween(today, days[0])).toBeGreaterThan(-7);
        expect(daysBetween(today, days.at(-1)!)).toBeGreaterThanOrEqual(31);
      }
    }
  });
});
