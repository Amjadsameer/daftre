// Offline-first local store + ordered sync queue for the external Supabase project.
import { supabase } from "@/integrations/external-supabase/client";

export type Customer = { id: string; name: string; phone: string; created_at: string };
export type Transaction = {
  id: string;
  customer_id: string;
  type: "credit" | "debit";
  amount: number;
  profit: number;
  note: string;
  created_at: string;
};
type Action = "ADD_CUSTOMER" | "DELETE_CUSTOMER" | "ADD_TRANSACTION" | "DELETE_TRANSACTION";
type Op = { op_id: string; action: Action; payload: Record<string, unknown> };
export type Snapshot = {
  customers: Customer[];
  transactions: Transaction[];
  pendingCount: number;
  lastSync: string | null;
};

const K = {
  CUSTOMERS: "app_customers",
  TRANSACTIONS: "app_transactions",
  QUEUE: "app_sync_queue",
  LAST_SYNC: "app_last_sync",
  OWNER: "app_owner_id",
};

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

export const emptySnapshot: Snapshot = { customers: [], transactions: [], pendingCount: 0, lastSync: null };

export function getLocalSnapshot(): Snapshot {
  return {
    customers: readJSON<Customer[]>(K.CUSTOMERS, []),
    transactions: readJSON<Transaction[]>(K.TRANSACTIONS, []),
    pendingCount: readJSON<Op[]>(K.QUEUE, []).length,
    lastSync: localStorage.getItem(K.LAST_SYNC),
  };
}

/** Local data belongs to one account; wipe it when a different account signs in. */
export function bindLocalDataToUser(userId: string) {
  const owner = localStorage.getItem(K.OWNER);
  if (owner && owner !== userId) clearLocalData();
  localStorage.setItem(K.OWNER, userId);
}

export function clearLocalData() {
  Object.values(K).forEach((k) => localStorage.removeItem(k));
}

function applyLocally(action: Action, payload: Record<string, unknown>) {
  const id = payload["id"];
  if (action === "ADD_CUSTOMER") {
    write(K.CUSTOMERS, [payload, ...readJSON<Customer[]>(K.CUSTOMERS, [])]);
  } else if (action === "DELETE_CUSTOMER") {
    write(K.CUSTOMERS, readJSON<Customer[]>(K.CUSTOMERS, []).filter((c) => c.id !== id));
    write(K.TRANSACTIONS, readJSON<Transaction[]>(K.TRANSACTIONS, []).filter((t) => t.customer_id !== id));
  } else if (action === "ADD_TRANSACTION") {
    write(K.TRANSACTIONS, [payload, ...readJSON<Transaction[]>(K.TRANSACTIONS, [])]);
  } else {
    write(K.TRANSACTIONS, readJSON<Transaction[]>(K.TRANSACTIONS, []).filter((t) => t.id !== id));
  }
}

function enqueue(action: Action, payload: Record<string, unknown>): Snapshot {
  const queue = readJSON<Op[]>(K.QUEUE, []);
  queue.push({ op_id: crypto.randomUUID(), action, payload });
  write(K.QUEUE, queue);
  applyLocally(action, payload);
  return getLocalSnapshot();
}

export function addCustomerLocal({ name, phone }: { name: string; phone: string }) {
  const customer: Customer = {
    id: crypto.randomUUID(),
    name: name.trim(),
    phone: phone.trim(),
    created_at: new Date().toISOString(),
  };
  return { customer, snapshot: enqueue("ADD_CUSTOMER", customer) };
}

export const deleteCustomerLocal = (id: string) => enqueue("DELETE_CUSTOMER", { id });

export function addTransactionLocal(d: {
  customerId: string;
  type: "credit" | "debit";
  amount: number;
  profit?: number;
  note?: string;
}) {
  const tx: Transaction = {
    id: crypto.randomUUID(),
    customer_id: d.customerId,
    type: d.type,
    amount: Number(d.amount),
    profit: Number(d.profit || 0),
    note: (d.note ?? "").trim(),
    created_at: new Date().toISOString(),
  };
  return { transaction: tx, snapshot: enqueue("ADD_TRANSACTION", tx) };
}

export const deleteTransactionLocal = (id: string) => enqueue("DELETE_TRANSACTION", { id });

async function pushOp(op: Op) {
  const p = op.payload;
  const id = String(p["id"]);
  if (op.action === "ADD_CUSTOMER") {
    return supabase.from("customers").upsert({
      id,
      name: String(p["name"]),
      phone: String(p["phone"]),
      created_at: String(p["created_at"]),
    });
  }
  if (op.action === "DELETE_CUSTOMER") return supabase.from("customers").delete().eq("id", id);
  if (op.action === "ADD_TRANSACTION") {
    return supabase.from("transactions").upsert({
      id,
      customer_id: String(p["customer_id"]),
      type: String(p["type"]),
      amount: Number(p["amount"]),
      profit: Number(p["profit"] ?? 0),
      note: String(p["note"] ?? ""),
      created_at: String(p["created_at"]),
    });
  }
  return supabase.from("transactions").delete().eq("id", id);
}

let syncing = false;

export async function syncWithServer(): Promise<{ synced: boolean; snapshot: Snapshot }> {
  if (!navigator.onLine || syncing) return { synced: false, snapshot: getLocalSnapshot() };
  syncing = true;
  try {
    let queue = readJSON<Op[]>(K.QUEUE, []);
    // Push in order; stop at the first failure so later ops never run before earlier ones.
    while (queue.length > 0) {
      const op = queue[0];
      if (!op) break;
      const { error } = await pushOp(op);
      if (error) {
        console.warn("تعذر رفع عملية:", error.message);
        break;
      }
      queue = queue.slice(1);
      write(K.QUEUE, queue);
    }
    if (queue.length === 0) {
      const [c, t] = await Promise.all([
        supabase.from("customers").select("id,name,phone,created_at").order("created_at", { ascending: false }),
        supabase
          .from("transactions")
          .select("id,customer_id,type,amount,profit,note,created_at")
          .order("created_at", { ascending: false }),
      ]);
      if (!c.error && !t.error) {
        write(K.CUSTOMERS, c.data ?? []);
        write(
          K.TRANSACTIONS,
          (t.data ?? []).map((r) => ({ ...r, amount: Number(r.amount), profit: Number(r.profit) })),
        );
        localStorage.setItem(K.LAST_SYNC, new Date().toISOString());
      }
    }
    return { synced: true, snapshot: getLocalSnapshot() };
  } catch (err) {
    console.warn("تعذر الاتصال بالسيرفر، البيانات محفوظة محلياً:", err);
    return { synced: false, snapshot: getLocalSnapshot() };
  } finally {
    syncing = false;
  }
}

export function calculateFinancialStats(customers: Customer[], transactions: Transaction[]) {
  const balances: Record<string, number> = {};
  let totalProfit = 0;
  customers.forEach((c) => {
    balances[c.id] = 0;
  });
  transactions.forEach((tx) => {
    const amount = Number(tx.amount || 0);
    const prev = balances[tx.customer_id] ?? 0;
    balances[tx.customer_id] = tx.type === "credit" ? prev + amount : prev - amount;
    totalProfit += Number(tx.profit || 0);
  });
  let totalDebtsOwedToMe = 0;
  let totalCustomerDeposits = 0;
  Object.values(balances).forEach((b) => {
    if (b < 0) totalDebtsOwedToMe += Math.abs(b);
    else if (b > 0) totalCustomerDeposits += b;
  });
  const netProfit = totalDebtsOwedToMe - totalCustomerDeposits;
  return { balances, totalProfit, totalDebtsOwedToMe, totalCustomerDeposits, netProfit };
}

export function formatILS(value: unknown) {
  const num = Number(value || 0);
  return `${num.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₪`;
}
