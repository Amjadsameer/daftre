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
  it.each([
    { owed: 100, deposits: 30, expected: 70 },
    { owed: 30, deposits: 100, expected: -70 },
    { owed: 50, deposits: 50, expected: 0 },
    { owed: 0, deposits: 0, expected: 0 },
    { owed: 100.5, deposits: 30.25, expected: 70.25 },
  ])("net amount is debts $owed minus deposits $deposits = $expected", ({ owed, deposits, expected }) => {
    const stats = calculateFinancialStats(
      [c("a"), c("b")],
      [t("a", "debit", owed, 999), t("b", "credit", deposits)],
    );
    expect(stats.netProfit).toBe(expected);
  });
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
