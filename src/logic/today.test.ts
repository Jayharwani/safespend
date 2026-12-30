import { describe, expect, it } from "vitest";
import type { AppData } from "../types";
import { emptyData, migrate } from "../store/db";
import { readBackup } from "../store/backup";
import { addBill, addSpend, changeBill, changeSpend, deleteBill, deleteSpend, paydayHasCome, receivePay, setPayday, settleBills } from "./changes";
import { addDays, fromDay, toDay } from "./dates";
import { sampleData } from "./sample";
import { spending } from "./spending";
import { calc } from "./today";
import { amount, caption, inBar, sentence, spoken } from "./words";

const NOW = fromDay("2026-12-30");
const sample = (over: Partial<AppData> = {}): AppData => ({ ...sampleData(NOW), ...over });
const say = (d: AppData, now = NOW) => [inBar(calc(d, now)), sentence(calc(d, now), now)];

describe("the number for today", () => {
  it("is $85 for the sample", () => {
    const a = calc(sample(), NOW);
    expect([a.kept, a.days, a.left, a.state]).toEqual([1305, 14, 85, "good"]);
    expect(say(sample())).toEqual(["$85 to spend today", "Your bills are covered until payday."]);
    expect(spoken(a)).toBe("You can spend $85 today.");
  });

  it("goes to $61 after 24, and back to $85", () => {
    const after = addSpend(sample(), "Food", 24, NOW);
    expect(say(after)[0]).toBe("$61 left today");
    expect(after.balance).toBe(2476);
    const back = deleteSpend(after, after.oneOffs.at(-1)!.id);
    expect(say(back)[0]).toBe("$85 to spend today");
    expect(back).toEqual(sample());
  });

  it("shows $72 after 12.50, not $73", () => {
    expect(amount(calc(addSpend(sample(), "Coffee", 12.5, NOW), NOW))).toBe("$72");
  });

  it("is $75 for 1,800 with 745 of bills", () => {
    const d = sample({ balance: 1800, bills: [{ id: "a", name: "Rent", amount: 700, dayOfMonth: 1 }, { id: "b", name: "Phone", amount: 45, dayOfMonth: 8 }] });
    expect(amount(calc(d, NOW))).toBe("$75");
  });

  it("names Rent when there is $205 too little", () => {
    const a = calc(sample({ balance: 1100 }), NOW);
    expect([a.state, amount(a), caption(a), a.first?.name]).toEqual(["short", "$205", "short", "Rent"]);
    expect(sentence(a, NOW)).toBe("Rent is due on Friday and there is not enough for it.");
    expect(spoken(a)).toBe("You are $205 short.");
  });

  it("names the first bill that cannot be paid, not the last", () => {
    expect(calc(sample({ balance: 1230 }), NOW).first?.name).toBe("Wifi");
    expect(calc(sample({ balance: 1270 }), NOW).first?.name).toBe("Phone");
  });

  it("says to go easy when the daily amount is small", () => {
    expect(say(sample({ balance: 1480 }))).toEqual(["$12 to spend today", "Go easy until payday."]);
  });

  it("is used up at zero, and never shows less than zero", () => {
    const d = addSpend(sample(), "Shopping", 88, NOW);
    expect(say(d)).toEqual(["$0 left today", "That is all for today.\nYou get more tomorrow."]);
    expect(calc(d, NOW).state).toBe("used");
  });

  it("does not promise more tomorrow when there is none", () => {
    expect(say(sample({ balance: 1309 }))).toEqual(["$0 left today", "That is all until payday."]);
  });

  it("works without bills", () => {
    expect(say(sample({ bills: [] }))[0]).toBe("$178 to spend today");
  });

  it("works the day before payday", () => {
    const a = calc(sample({ nextPayday: "2026-12-31", bills: [] }), NOW);
    expect([a.days, a.left, a.tomorrow]).toEqual([1, 2500, null]);
  });

  it("survives a balance below zero", () => {
    expect(say(sample({ balance: -20.4, bills: [] }))).toEqual(["$21 short", "Your account is below zero."]);
  });

  it("does not count a bill on payday itself", () => {
    const d = addBill(sample({ bills: [] }), "Car", 100, 13);
    const a = calc(d, NOW);
    expect([a.kept, a.due.length, a.later.map((b) => [b.name, toDay(b.date)])]).toEqual([0, 0, [["Car", "2027-01-13"]]]);
  });

  it("counts a bill twice when it falls twice before payday", () => {
    const d = setPayday(sample({ bills: [{ id: "r", name: "Rent", amount: 100, dayOfMonth: 1 }] }), fromDay("2027-03-04"), "monthly");
    const a = calc(d, fromDay("2027-02-01"));
    expect(a.due.map((b) => toDay(b.date))).toEqual(["2027-02-01", "2027-03-01"]);
    expect(new Set(a.due.map((b) => b.key)).size).toBe(2);
  });

  it("puts a bill on day 31 on the last day of the month", () => {
    const d = setPayday(sample({ bills: [{ id: "r", name: "Rent", amount: 100, dayOfMonth: 31 }] }), fromDay("2027-03-05"), "monthly");
    expect(toDay(calc(d, fromDay("2027-02-10")).due[0].date)).toBe("2027-02-28");
  });

  it("keeps two bills with the same name apart", () => {
    let d = addBill(addBill(sample({ bills: [] }), "Other", 10, 2), "Other", 20, 3);
    const [a, b] = calc(d, NOW).due;
    d = changeBill(d, b, { amount: 25 });
    expect(calc(d, NOW).due.map((x) => x.amount)).toEqual([10, 25]);
    expect(calc(deleteBill(d, a), NOW).due.map((x) => x.amount)).toEqual([25]);
  });

  it("counts one-time bills from older versions, and can change them", () => {
    let d = sample({ bills: [], oneOffs: [{ id: "x", name: "Dentist", amount: 90, date: "2027-01-04", type: "bill" }] });
    expect(calc(d, NOW).kept).toBe(90);
    d = changeBill(d, calc(d, NOW).due[0], { amount: 95, day: fromDay("2027-01-06") });
    expect(calc(d, NOW).due.map((x) => [x.amount, toDay(x.date)])).toEqual([[95, "2027-01-06"]]);
  });

  it("adds up cents exactly", () => {
    let d = sample({ balance: 0.3, bills: [] });
    d = addSpend(addSpend(d, "a", 0.1, NOW), "b", 0.2, NOW);
    expect(d.balance).toBe(0);
    expect(calc(d, NOW).state).toBe("used");
    expect(changeSpend(d, d.oneOffs.at(-1)!.id, 0.05).balance).toBe(0.15);
  });

  it("never lets the days add up to more than there is", () => {
    for (let b = 1306; b < 5000; b += 37.77) {
      const a = calc(sample({ balance: b }), NOW);
      expect(a.limit * a.days).toBeLessThanOrEqual(a.free);
    }
  });

  it("holds steady while spending during the day", () => {
    let d = sample();
    for (const n of [3.35, 12.5, 20]) d = addSpend(d, "x", n, NOW);
    expect(calc(d, NOW).limit).toBe(85);
  });
});

describe("days that pass", () => {
  it("takes rent off once, so the number does not jump", () => {
    const before = calc(sample(), fromDay("2027-01-01"));
    const { data, paid } = settleBills(sample(), fromDay("2027-01-02"));
    expect(paid.map((b) => b.name)).toEqual(["Rent"]);
    expect(data.balance).toBe(1300);
    const after = calc(data, fromDay("2027-01-02"));
    expect(after.free).toBe(before.free);
    expect(settleBills(data, fromDay("2027-01-02")).paid).toEqual([]);
  });

  it("does not take a bill on its own day", () => {
    expect(settleBills(sample(), fromDay("2027-01-01")).paid).toEqual([]);
  });

  it("catches up after a month away", () => {
    expect(settleBills(sample(), fromDay("2027-02-04")).paid.map((b) => b.name)).toEqual(["Rent", "Wifi", "Phone", "Rent"]);
  });

  it("asks on payday, then moves to the next one", () => {
    expect(paydayHasCome(sample(), fromDay("2027-01-12"))).toBe(false);
    expect(paydayHasCome(sample(), fromDay("2027-01-13"))).toBe(true);
    const d = receivePay(sample(), 1200, fromDay("2027-01-13"));
    expect([d.balance, d.payAmount, d.nextPayday]).toEqual([3700, 1200, "2027-01-27"]);
    expect(receivePay(sample(), 1, fromDay("2027-01-20")).nextPayday).toBe("2027-01-27");
  });

  it("keeps bills before the next payday aside while pay is not in yet", () => {
    const d = sample({ balance: 500, bills: [{ id: "g", name: "Power", amount: 80, dayOfMonth: 20 }] });
    const a = calc(d, fromDay("2027-01-15"));
    expect([toDay(a.payday), a.kept]).toEqual(["2027-01-27", 80]);
  });
});

describe("saved data", () => {
  const old = {
    balance: 812.4, payAmount: 1500, nextPayday: "2026-06-19", payFrequency: "fortnightly" as const, setupComplete: true, currency: "GBP" as const,
    bills: [{ id: "1", name: "Electricity", amount: 90, dayOfMonth: 5 }],
    oneOffs: [{ id: "2", name: "Lunch", amount: 9.5, date: "2026-06-10", type: "spend" as const }],
  };

  it("from an older version opens with the same bills and balance", () => {
    const d = migrate({ ...old, schemaVersion: 1 }, NOW);
    expect([d.balance, d.bills, d.oneOffs, d.currency]).toEqual([old.balance, old.bills, old.oneOffs, "GBP"]);
    expect(d.nextPayday).toBe("2027-01-01");
    expect(d.settledOn).toBe("2026-12-30");
    expect(settleBills(d, NOW).paid).toEqual([]);
    expect(paydayHasCome(d, NOW)).toBe(false);
  });

  it("comes back whole from a backup", () => {
    const d = sample();
    expect(readBackup(JSON.stringify({ app: "headroom", schemaVersion: 2, data: d }))).toEqual(d);
    expect(readBackup(JSON.stringify(old)).bills).toEqual(old.bills);
    for (const bad of ["{}", "[]", "null", "nope", '{"balance":1}', '{"balance":1,"nextPayday":"2026-01-01","bills":[{"name":"x"}]}']) expect(() => readBackup(bad)).toThrow();
  });

  it("starts empty", () => {
    expect(migrate(undefined, NOW)).toEqual(emptyData(NOW));
  });
});

describe("spending", () => {
  it("matches the sample week", () => {
    const s = spending(sample(), "week", NOW);
    expect([s.total, s.words, s.bars.map((b) => b.total)]).toEqual([134, "Less than last week", [18, 0, 42, 27, 12, 35, 0]]);
    expect(s.bars.map((b) => b.short).join(" ")).toBe("Thu Fri Sat Sun Mon Tue Wed");
    expect(spending(sample(), "month", NOW).bars.map((b) => [b.short, b.total])).toEqual([["3w ago", 212], ["2w ago", 174], ["1w ago", 196], ["Now", 134]]);
  });

  it("compares only with a whole week before", () => {
    const from = (n: number) => sample({ oneOffs: [0, n].map((ago, i) => ({ id: `${i}`, name: "Food", amount: 10, date: toDay(addDays(NOW, -ago)), type: "spend" })) });
    expect(spending(from(5), "week", NOW).words).toBe("This week");
    expect(spending(from(9), "week", NOW).words).toBe("This week");
    expect(spending(from(13), "week", NOW).words).toBe("About the same as last week");
    expect(spending(from(20), "week", NOW).words).toBe("More than last week");
    expect(spending(from(40), "month", NOW).empty).toBe(false);
    expect(spending(sample({ oneOffs: [] }), "week", NOW).empty).toBe(true);
  });
});
