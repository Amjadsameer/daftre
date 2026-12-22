import { useLanguage } from "@/lib/language";
import { ArrowDownLeft, PiggyBank, Wallet } from 'lucide-react';
import { useCurrency } from '@/lib/currency-context';

export default function DashboardStats({
  totalDebtsOwedToMe,
  totalCustomerDeposits,
  netProfit,
}: { totalDebtsOwedToMe: number; totalCustomerDeposits: number; netProfit: number }) {
  const { t, language } = useLanguage();
  const { formatMoney, symbol } = useCurrency();
  const cards = [
    {
      title: t("الديون (لك عند الناس)"),
      subtitle: t("مبالغ مستحقة على الزبائن"),
      value: formatMoney(totalDebtsOwedToMe),
      icon: ArrowDownLeft,
      accent: 'text-rose-600 dark:text-rose-400',
      iconBg: 'bg-rose-100 dark:bg-rose-950/70',
      border: 'border-rose-200/80 dark:border-rose-900/50',
    },
    {
      title: t("مصاري الناس عندك"),
      subtitle: t("أرصدة موجبة / أمانات للزبائن"),
      value: formatMoney(totalCustomerDeposits),
      icon: PiggyBank,
      accent: 'text-sky-600 dark:text-sky-400',
      iconBg: 'bg-sky-100 dark:bg-sky-950/70',
      border: 'border-sky-200/80 dark:border-sky-900/50',
    },
  ];

  return (
    <section aria-label={t("ملخص الحسابات")} className="grid grid-cols-2 gap-3 sm:gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`min-w-0 rounded-2xl bg-white dark:bg-slate-900 border ${card.border} p-3 sm:p-5 shadow-sm`}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1.5 sm:gap-3">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                  {card.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {card.subtitle}
                </p>
              </div>
              <div className={`p-1.5 sm:p-2.5 rounded-xl ${card.iconBg} ${card.accent}`}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </div>
            </div>
            <p className={`break-words text-xl sm:text-3xl font-extrabold mt-4 ${card.accent}`} dir="ltr">
              {card.value}
            </p>
          </div>
        );
      })}
      <div className="col-span-2 min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-border p-4 sm:p-5 shadow-sm">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold">{t("الربح الإجمالي")}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t("اللي إلك عند الناس − مصاري الناس عندك")}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-secondary text-secondary-foreground">
            <Wallet className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
        <p className={`break-words text-2xl sm:text-3xl font-extrabold mt-4 ${netProfit < 0 ? 'text-rose-600 dark:text-rose-400' : netProfit > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-200'}`} dir="ltr">
          {formatMoney(netProfit)}
        </p>
      </div>
    </section>
  );
}
