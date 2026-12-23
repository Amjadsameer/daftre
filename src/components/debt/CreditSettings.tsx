import { useState } from 'react';
import { useLanguage } from '@/lib/language';
import { useCurrency } from '@/lib/currency-context';
import { validPolicy, type CreditPolicy } from '@/lib/credit-risk';

export default function CreditSettings({ onApply }: { onApply: (policy: CreditPolicy) => void }) {
  const { t } = useLanguage();
  const { symbol } = useCurrency();
  const [limit, setLimit] = useState('');
  const [days, setDays] = useState('');
  const [percent, setPercent] = useState('');
  const [applied, setApplied] = useState(false);
  const policy = { limit: Number(limit), days: Number(days), warningPercent: Number(percent) };
  const cls = 'w-full rounded-lg border border-input bg-background px-3 py-2';
  return <details className="rounded-2xl border border-border bg-card p-4">
    <summary className="cursor-pointer font-bold">{t('قواعد السداد والحد الائتماني')}</summary>
    <p className="my-3 text-sm text-muted-foreground">{t('الإعدادات مؤقتة لهالجلسة لحد ما نحدد طريقة حفظها. بدون إعدادات، بنعرض الأيام فقط وما بنحكم على الزبون.')}</p>
    <form onSubmit={e => { e.preventDefault(); if (validPolicy(policy)) { onApply(policy); setApplied(true); } }} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label htmlFor="credit-limit">{t('سقف الدين ({symbol})', { symbol })}</label><input id="credit-limit" className={cls} type="number" min="0.01" step="0.01" required value={limit} onChange={e => { setLimit(e.target.value); setApplied(false); }} /></div>
        <div><label htmlFor="credit-days">{t('أيام السداد المسموحة')}</label><input id="credit-days" className={cls} type="number" min="1" step="1" required value={days} onChange={e => { setDays(e.target.value); setApplied(false); }} /></div>
        <div><label htmlFor="credit-percent">{t('التنبيه عند نسبة (%)')}</label><input id="credit-percent" className={cls} type="number" min="0.01" max="100" step="0.01" required value={percent} onChange={e => { setPercent(e.target.value); setApplied(false); }} /></div>
      </div>
      <button type="submit" disabled={!validPolicy(policy)} className="rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50">{t('طبّق القواعد لهالجلسة')}</button>
      {applied && <p role="status" className="text-sm">{t('تم تطبيق قواعد السداد')}</p>}
    </form>
  </details>;
}
