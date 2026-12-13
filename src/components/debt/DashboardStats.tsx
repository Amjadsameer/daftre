import { TrendingUp, ArrowDownLeft, PiggyBank } from 'lucide-react';
import { formatILS } from '@/lib/sync-engine';

export default function DashboardStats({
  totalProfit,
  totalDebtsOwedToMe,
  totalCustomerDeposits,
}: any) {
  const cards = [
    {
      title: 'ربح البياع',
      subtitle: 'إجمالي الأرباح المسجلة',
      value: formatILS(totalProfit),
      icon: TrendingUp,
      accent: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-100 dark:bg-emerald-950/70',
      border: 'border-emerald-200/80 dark:border-emerald-900/50',
    },
    {
      title: 'الديون (لك عند الناس)',
      subtitle: 'مبالغ مستحقة على الزبائن',
      value: formatILS(totalDebtsOwedToMe),
      icon: ArrowDownLeft,
      accent: 'text-rose-600 dark:text-rose-400',
      iconBg: 'bg-rose-100 dark:bg-rose-950/70',
      border: 'border-rose-200/80 dark:border-rose-900/50',
    },
    {
      title: 'مصاري الناس عندك',
      subtitle: 'أرصدة موجبة / أمانات للزبائن',
      value: formatILS(totalCustomerDeposits),
      icon: PiggyBank,
      accent: 'text-sky-600 dark:text-sky-400',
      iconBg: 'bg-sky-100 dark:bg-sky-950/70',
      border: 'border-sky-200/80 dark:border-sky-900/50',
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      {cards.map((card: any) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`rounded-2xl bg-white dark:bg-slate-900 border ${card.border} p-4 sm:p-5 shadow-sm`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {card.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {card.subtitle}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl ${card.iconBg} ${card.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
            <p className={`text-2xl sm:text-3xl font-extrabold mt-4 ${card.accent}`} dir="ltr">
              {card.value}
            </p>
          </div>
        );
      })}
    </section>
  );
}
