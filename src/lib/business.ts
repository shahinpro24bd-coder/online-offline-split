/** Money and status rules for the admin panel's invoices. */
export type InvoiceLike = {
  amount: number | string | null;
  discount?: number | string | null;
  status: string;
  due_date?: string | null;
  paid_date?: string | null;
  issue_date?: string | null;
};

export const taka = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;

/** Amount the patient pays: amount minus discount, never below zero. */
export function invoiceTotal(i: InvoiceLike): number {
  return Math.max(0, Number(i.amount ?? 0) - Number(i.discount ?? 0));
}

/** Unpaid and past its due date. */
export function isOverdue(i: InvoiceLike, today = new Date().toISOString().slice(0, 10)): boolean {
  return i.status !== "paid" && i.status !== "cancelled" && !!i.due_date && i.due_date < today;
}

/** Paid income per month (YYYY-MM), from the paid date or issue date. */
export function monthlyIncome(rows: InvoiceLike[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) {
    if (r.status !== "paid") continue;
    const month = (r.paid_date || r.issue_date || "").slice(0, 7);
    if (!month) continue;
    out[month] = (out[month] ?? 0) + invoiceTotal(r);
  }
  return out;
}
