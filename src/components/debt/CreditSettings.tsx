import { useEffect, useState } from 'react';
import { useLanguage } from '@/lib/language';
import { useCurrency } from '@/lib/currency-context';
import { validPolicy, type CreditPolicy } from '@/lib/credit-risk';

const DEFAULT_POLICY: CreditPolicy = { limit: 1000, days: 30, warningPercent: 80 };

export default function CreditSettings({
  policy,
  onApply,
}: {
  policy: CreditPolicy | null;
  onApply: (policy: CreditPolicy) => void;
}) {
  const { t } = useLanguage();
  const { symbol } = useCurrency();
  const initial = policy ?? DEFAULT_POLICY;
  const [limit, setLimit] = useState(String(initial.limit));
  const [days, setDays] = useState(String(initial.days));
  const [percent, setPercent] = useState(String(initial.warningPercent));
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    if (!policy) return;
    setLimit(String(policy.limit));
    setDays(String(policy.days));
    setPercent(String(policy.warningPercent));
  }, [policy]);

  const draft: CreditPolicy = {
    limit: Number(limit),
    days: Number(days),
    warningPercent: Number(percent),
  };
  const cls = 'w-full rounded-lg border border-input bg-background px-3 py-2';

  return (
    <details open={policy === null} className="rounded-2xl border border-border bg-card p-4">
      <summary className="cursor-pointer font-bold">{t('قواعد السداد والحد الائتماني')}</summary>
      <p className="my-3 text-sm text-muted-foreground">
        {t('يتم حفظ القواعد والحدود الفردية محلياً على هذا الجهاز لكل حساب. بدون إعدادات، نعرض الأيام فقط.')}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (validPolicy(draft)) {
            onApply(draft);
            setApplied(true);
          }
        }}
        className="space-y-3"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="credit-limit">{t('سقف الدين ({symbol})', { symbol })}</label>
            <input
              id="credit-limit"
              className={cls}
              type="number"
              min="0.01"
              step="0.01"
              required
              value={limit}
              onChange={(e) => {
                setLimit(e.target.value);
                setApplied(false);
              }}
            />
          </div>
          <div>
            <label htmlFor="credit-days">{t('أيام السداد المسموحة')}</label>
            <input
              id="credit-days"
              className={cls}
              type="number"
              min="1"
              step="1"
              required
              value={days}
              onChange={(e) => {
                setDays(e.target.value);
                setApplied(false);
              }}
            />
          </div>
          <div>
            <label htmlFor="credit-percent">{t('التنبيه عند نسبة (%)')}</label>
            <input
              id="credit-percent"
              className={cls}
              type="number"
              min="0.01"
              max="100"
              step="0.01"
              required
              value={percent}
              onChange={(e) => {
                setPercent(e.target.value);
                setApplied(false);
              }}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={!validPolicy(draft)}
          className="rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50"
        >
          {t('حفظ وتطبيق القواعد')}
        </button>
        {applied && (
          <p role="status" className="text-sm">
            {t('تم تطبيق قواعد السداد')}
          </p>
        )}
      </form>
    </details>
  );
}
