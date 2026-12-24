import { getCreditSettings, saveCreditSettings, syncCreditSettings, hasPendingCreditSettings } from "@/lib/credit-settings-store";
import { calculateCreditMetrics, type CreditPolicy } from "@/lib/credit-risk";
import { CurrencyProvider } from "@/lib/currency-context";
import { useLanguage } from "@/lib/language";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  return (
    <CurrencyProvider>
      <DebtLedger />
    </CurrencyProvider>
  );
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

  const [creditSyncStatus, setCreditSyncStatus] = useState("إعدادات السداد محفوظة على الجهاز");
  const userId = user?.id;
  const currentUserId = useRef<string | undefined>(undefined);
  const runSync = useCallback(async () => {
    if (!navigator.onLine) return;
    if (!userId) return;
    setSyncing(true);
    setCreditSyncStatus("جاري مزامنة قواعد السداد...");
    try {
      const [result, credit] = await Promise.all([syncWithServer(), syncCreditSettings(userId)]);
      if (currentUserId.current !== userId) return;
      setSnapshot(result.snapshot);
      setCreditPolicy(credit.data.policy);
      setCustomerLimits(credit.data.limits);
      setCreditSyncStatus(credit.error ? "تعذرت مزامنة قواعد السداد. تأكد من تجهيز جدول الإعدادات؛ تغييراتك محفوظة على الجهاز." : "قواعد السداد متزامنة مع حسابك");
    } finally { if (currentUserId.current === userId) setSyncing(false); }
  }, [userId]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    supabase.auth.getSession().then(({ data }) => {
      currentUserId.current = data.session?.user.id;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        currentUserId.current = session?.user.id;
        setUser(session?.user ?? null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) {
      setCreditPolicy(null);
      setCustomerLimits({});
      return;
    }
    const credit = getCreditSettings(userId);
    setCreditPolicy(credit.policy);
    setCustomerLimits(credit.limits);
    bindLocalDataToUser(userId);
    setSnapshot(getLocalSnapshot());
    if (navigator.onLine) runSync();
  }, [userId, runSync]);

  const saveCredit = (change: Parameters<typeof saveCreditSettings>[1]) => {
    if (!userId) return;
    try {
      const next = saveCreditSettings(userId, change);
      setCreditPolicy(next.policy);
      setCustomerLimits(next.limits);
      setCreditSyncStatus("قواعد السداد محفوظة على الجهاز وبانتظار المزامنة");
      if (navigator.onLine) void runSync();
      return true;
    } catch {
      setCreditSyncStatus("تعذر حفظ القواعد على الجهاز. جرّب مرة ثانية.");
      return false;
    }
  };
  const handleApplyPolicy = (policy: CreditPolicy) => saveCredit({ policy });
  const handleSetCustomerLimit = (customerId: string, limit: number | null) => saveCredit({ customerId, limit });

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
  const policyFor = (id: string) =>
    creditPolicy ? { ...creditPolicy, limit: customerLimits[id] ?? creditPolicy.limit } : null;
  const creditMetrics = Object.fromEntries(
    snapshot.customers.map((c) => [c.id, calculateCreditMetrics(snapshot.transactions, c.id, policyFor(c.id))]),
  );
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
      (snapshot.pendingCount > 0 || (userId && hasPendingCreditSettings(userId))) &&
      !window.confirm(
        t("لديك {count} عمليات لم يتم رفعها للسيرفر بعد. هل تريد تسجيل الخروج؟", {
          count: snapshot.pendingCount + (userId && hasPendingCreditSettings(userId) ? 1 : 0),
        }),
      )
    )
      return;
    await supabase.auth.signOut();
    clearLocalData();
    setSnapshot(emptySnapshot);
  };

  if (!authReady) return <div className="min-h-screen" />;
  if (!user) return <LoginPage />;

  return (
    <div dir={language === "ar" ? "rtl" : "ltr"} className="min-h-screen flex flex-col">
      <Navbar
        username={user.email ?? ""}
        isOnline={isOnline}
        pendingCount={snapshot.pendingCount + (userId && hasPendingCreditSettings(userId) ? 1 : 0)}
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
          onSetCustomerLimit={(limit: number | null) => handleSetCustomerLimit(selectedCustomer.id, limit)}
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
        <SettingsModal email={user.email ?? ""} isOnline={isOnline} policy={creditPolicy} onApplyPolicy={handleApplyPolicy} creditSyncStatus={creditSyncStatus} onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
