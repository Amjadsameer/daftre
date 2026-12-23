import { CreditBadge } from "./CreditSummary";
import { useLanguage } from "@/lib/language";
import { useMemo, useState } from 'react';
import { Search, UserPlus, Phone, ChevronLeft } from 'lucide-react';
import { useCurrency } from '@/lib/currency-context';

export default function CustomerList({
  customers,
  balances,
  creditMetrics,
  onAddCustomer,
  onSelectCustomer,
}: any) {
  const { t, language } = useLanguage();
  const { formatMoney, symbol } = useCurrency();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'debt' | 'credit'

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c: any) => {
      const matchesSearch =
        !q || c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
      if (!matchesSearch) return false;

      const bal = balances[c.id] || 0;
      if (filter === 'debt') return bal < 0;
      if (filter === 'credit') return bal > 0;
      return true;
    });
  }, [customers, balances, query, filter]);

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      {/* شريط البحث والفلترة */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">
            {t("قائمة الزبائن")} ({customers.length})
          </h2>
          <button
            type="button"
            onClick={onAddCustomer}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>{t("إضافة زبون جديد")}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e: any) => setQuery(e.target.value)}
              placeholder={t("ابحث باسم الزبون أو رقم الجوال...")}
              className="w-full ps-10 pe-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {[
              { id: 'all', label: t("الكل") },
              { id: 'debt', label: t("عليهم دين") },
              { id: 'credit', label: t("لهم مصاري") },
            ].map((tab: any) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* قائمة الزبائن */}
      {filteredCustomers.length === 0 ? (
        <div className="p-10 text-center text-slate-500 dark:text-slate-400">
          <p className="font-semibold">{t("لا يوجد زبائن مطابقين للعرض")}</p>
          <p className="text-xs mt-1">{t("اضغط على \"إضافة زبون جديد\" للبدء")}</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {filteredCustomers.map((customer: any) => {
            const bal = balances[customer.id] || 0;
            const isDebt = bal < 0;
            const isCredit = bal > 0;

            return (
              <li key={customer.id}>
                <button
                  type="button"
                  onClick={() => onSelectCustomer(customer)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition text-start"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-base truncate">{customer.name}</p>
                    {creditMetrics?.[customer.id] && <div className="mt-1 space-y-1"><CreditBadge metrics={creditMetrics[customer.id]} />{bal < 0 && <p className="text-xs text-muted-foreground">{t("الأيام المفتوحة: {days}", { days: creditMetrics[customer.id].openDays })}</p>}</div>}
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span dir="ltr">{customer.phone}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-end">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                          isDebt
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                            : isCredit
                            ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                        dir="ltr"
                      >
                        {formatMoney(Math.abs(bal))}
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 text-center">
                        {isDebt ? t("عليه دين") : isCredit ? t("له رصيد") : t("حساب صافي")}
                      </p>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-slate-400 ltr:rotate-180" />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
