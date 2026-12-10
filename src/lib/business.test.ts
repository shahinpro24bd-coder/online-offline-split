import { describe, expect, it } from "vitest";
import { invoiceTotal, isOverdue, monthlyIncome } from "./business";

describe("invoice rules", () => {
  it("total is amount minus discount, never negative", () => {
    expect(invoiceTotal({ amount: 2000, discount: 500, status: "unpaid" })).toBe(1500);
    expect(invoiceTotal({ amount: 300, discount: 500, status: "unpaid" })).toBe(0);
  });
  it("overdue only when unpaid and past due", () => {
    expect(isOverdue({ amount: 1, status: "unpaid", due_date: "2026-01-01" }, "2026-02-01")).toBe(true);
    expect(isOverdue({ amount: 1, status: "paid", due_date: "2026-01-01" }, "2026-02-01")).toBe(false);
    expect(isOverdue({ amount: 1, status: "unpaid", due_date: "2026-03-01" }, "2026-02-01")).toBe(false);
  });
  it("monthly income counts only paid invoices", () => {
    expect(
      monthlyIncome([
        { amount: 1000, discount: 100, status: "paid", paid_date: "2026-05-03" },
        { amount: 500, status: "paid", issue_date: "2026-05-20" },
        { amount: 900, status: "unpaid", issue_date: "2026-05-20" },
      ]),
    ).toEqual({ "2026-05": 1400 });
  });
});
