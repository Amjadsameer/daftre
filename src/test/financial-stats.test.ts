import { describe, expect, it } from "vitest";
import { calculateFinancialStats, type Customer, type Transaction } from "@/lib/sync-engine";

const c = (id: string): Customer => ({ id, name: id, phone: "0", created_at: "" });
const t = (customer_id: string, type: "credit" | "debit", amount: number, profit = 0): Transaction => ({
  id: Math.random().toString(),
  customer_id,
  type,
  amount,
  profit,
  note: "",
  created_at: "",
});

describe("calculateFinancialStats", () => {
  it("debit lowers balance, credit raises it; totals split by sign; profit sums", () => {
    const s = calculateFinancialStats(
      [c("a"), c("b")],
      [t("a", "debit", 100, 10), t("a", "credit", 30), t("b", "credit", 50, 5)],
    );
    expect(s.balances["a"]).toBe(-70);
    expect(s.balances["b"]).toBe(50);
    expect(s.totalDebtsOwedToMe).toBe(70);
    expect(s.totalCustomerDeposits).toBe(50);
    expect(s.totalProfit).toBe(15);
  });
});
