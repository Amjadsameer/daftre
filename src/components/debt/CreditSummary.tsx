import { useLanguage } from '@/lib/language';
import { useCurrency } from '@/lib/currency-context';
import { statusLabels, type CreditMetrics } from '@/lib/credit-risk';
export function CreditBadge({ metrics }: { metrics: CreditMetrics }) {
  const { t } = useLanguage();
  const color = metrics.status === 'high' ? 'bg-destructive/10 text-destructive' : metrics.status === 'late' ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' : metrics.status === 'regular' ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200' : 'bg-muted text-muted-foreground';
  return <span className={`inline-block rounded-md px-2 py-1 text-xs font-bold ${color}`}>{t(statusLabels[metrics.status])}</span>;
}
export default function CreditSummary({ metrics }: { metrics: CreditMetrics }) {
  const { t } = useLanguage();
  const { formatMoney } = useCurrency();
  return <section aria-label={t('متابعة السداد')} className="rounded-xl border border-border bg-card p-4 space-y-2 text-sm">
    <div className="flex flex-wrap items-center gap-2"><h4 className="font-bold">{t('متابعة السداد')}</h4><CreditBadge metrics={metrics} /></div>
    <p>{t('الدين الحالي: {amount}', { amount: formatMoney(metrics.debt) })}</p>
    <p>{t('الأيام المفتوحة: {days}', { days: metrics.openDays })}</p>
    <p>{metrics.averageDays === null ? t('لسه ما في ديون سابقة مسددة لقياس سرعة السداد') : t('متوسط السداد: {days} يوم (آخر {count} ديون مسددة)', { days: Number(metrics.averageDays.toFixed(1)), count: Math.min(3, metrics.closedDays.length) })}</p>
    {metrics.velocityRatio !== null && <p>{t('مدة السداد مقارنة بالمسموح: {ratio}×', { ratio: Number(metrics.velocityRatio.toFixed(2)) })}</p>}
    {metrics.utilization !== null && <p>{t('استغلال السقف: {percent}٪', { percent: Number(metrics.utilization.toFixed(1)) })}</p>}
  </section>;
}
