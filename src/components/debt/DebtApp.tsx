import CreditSettings from "./CreditSettings";
import { calculateCreditMetrics, type CreditPolicy } from "@/lib/credit-risk";
import { CurrencyProvider } from "@/lib/currency-context";
import { useLanguage } from "@/lib/language";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/external-supabase/client";
import Navbar from "./Navbar";
import LoginPage from "./LoginPage";
import DashboardStats from "./DashboardStats";
import CustomerList from "./CustomerList";
import AddCustomerModal from "./AddCustomerModal";
import CustomerDetailsModal from "./CustomerDetailsModal";
import SettingsModal from "./SettingsModal";
import {
  addCustomerLocal,
  addTransactionLocal,
  bindLocalDataToUser,
  calculateFinancialStats,
  clearLocalData,
  deleteCustomerLocal,
  deleteTransactionLocal,
  emptySnapshot,
  getLocalSnapshot,
  syncWithServer,
  type Snapshot,
} from "@/lib/sync-engine";

export default function DebtApp() {
  return <CurrencyProvider><DebtLedger /></CurrencyProvider>;
}

function DebtLedger() {
  const { t, language } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot);
  const [creditPolicy, setCreditPolicy] = useState<CreditPolicy | null>(null);
  const [customerLimits, setCustomerLimits] = useState<Record<string, number>>({});
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const runSync = useCallback(async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    const result = await syncWithServer();
    setSnapshot(result.snapshot);
    setSyncing(false);
  }, []);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    // getSession reads the stored session, so the app opens offline too.
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        setUser(session?.user ?? null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    setCreditPolicy(null);
    setCustomerLimits({});
    if (!userId) return;
    bindLocalDataToUser(userId);
    setSnapshot(getLocalSnapshot());
    if (navigator.onLine) runSync();
  }, [userId, runSync]);

  useEffect(() => {
    const on = () => {
      setIsOnline(true);
      if (userId) runSync();
    };
    const off = () => setIsOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, [userId, runSync]);

  const stats = useMemo(
    () => calculateFinancialStats(snapshot.customers, snapshot.transactions),
    [snapshot.customers, snapshot.transactions],
  );
  const policyFor = (id: string) => creditPolicy ? { ...creditPolicy, limit: customerLimits[id] ?? creditPolicy.limit } : null;
  const creditMetrics = Object.fromEntries(snapshot.customers.map(c => [c.id, calculateCreditMetrics(snapshot.transactions, c.id, policyFor(c.id))]));
  const selectedCustomer = useMemo(
    () => snapshot.customers.find((c) => c.id === selectedCustomerId) || null,
    [snapshot.customers, selectedCustomerId],
  );

  const after = (s: Snapshot) => {
    setSnapshot(s);
    if (navigator.onLine) runSync();
  };

  const handleLogout = async () => {
    if (
      snapshot.pendingCount > 0 &&
      !window.confirm(t("لديك {count} عمليات لم يتم رفعها للسيرفر بعد. هل تريد تسجيل الخروج؟", { count: snapshot.pendingCount }))
    )
      return;
    await supabase.auth.signOut();
    clearLocalData();
    setSnapshot(emptySnapshot);
  };

  if (!authReady) return <div className="min-h-screen" />;
  if (!user) return <LoginPage />;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        username={user.email ?? ""}
        isOnline={isOnline}
        pendingCount={snapshot.pendingCount}
        syncing={syncing}
        onSyncNow={runSync}
        onOpenSettings={() => setShowSettings(true)}
        onLogout={handleLogout}
      />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-5 space-y-5">
        {!isOnline && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-semibold">
            {t("أنت تعمل الآن بدون إنترنت — يتم حفظ جميع الزبائن والحركات محلياً وسيتم رفعها تلقائياً فور عودة الاتصال.")}
          </div>
        )}
        <DashboardStats
          netProfit={stats.netProfit}
          totalDebtsOwedToMe={stats.totalDebtsOwedToMe}
          totalCustomerDeposits={stats.totalCustomerDeposits}
        />
        <CreditSettings onApply={setCreditPolicy} />
        <CustomerList
          creditMetrics={creditMetrics}
          customers={snapshot.customers}
          balances={stats.balances}
          onAddCustomer={() => setShowAddCustomer(true)}
          onSelectCustomer={(c: { id: string }) => setSelectedCustomerId(c.id)}
        />
      </main>
      {showAddCustomer && (
        <AddCustomerModal
          onClose={() => setShowAddCustomer(false)}
          onSave={(d: { name: string; phone: string }) => after(addCustomerLocal(d).snapshot)}
        />
      )}
      {selectedCustomer && (
        <CustomerDetailsModal
          policy={policyFor(selectedCustomer.id)}
          metrics={creditMetrics[selectedCustomer.id]}
          customerLimit={customerLimits[selectedCustomer.id] ?? null}
          onSetCustomerLimit={(limit: number | null) => setCustomerLimits(previous => { const next = { ...previous }; if (limit === null) delete next[selectedCustomer.id]; else next[selectedCustomer.id] = limit; return next; })}
          customer={selectedCustomer}
          transactions={snapshot.transactions}
          balance={stats.balances[selectedCustomer.id] ?? 0}
          onClose={() => setSelectedCustomerId(null)}
          onAddTransaction={(d: Parameters<typeof addTransactionLocal>[0]) => after(addTransactionLocal(d).snapshot)}
          onDeleteTransaction={(id: string) => after(deleteTransactionLocal(id))}
          onDeleteCustomer={(id: string) => after(deleteCustomerLocal(id))}
        />
      )}
      {showSettings && (
        <SettingsModal email={user.email ?? ""} isOnline={isOnline} onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
