import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from "@/components/ui/alert-dialog";
import CreditSummary from "./CreditSummary";
import { assessNewDebt, exceptionNote, validPolicy } from "@/lib/credit-risk";
import { useLanguage } from "@/lib/language";
import { useMemo, useState } from 'react';
import {
  X,
  PlusCircle,
  MinusCircle,
  Phone,
  Trash2,
} from 'lucide-react';
import { useCurrency } from '@/lib/currency-context';
import { callingCountries, splitPhone, whatsappNumber } from '@/lib/whatsapp-phone';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function CustomerDetailsModal({
  customer,
  policy,
  metrics,
  customerLimit,
  onSetCustomerLimit,
  transactions,
  balance,
  onClose,
  onAddTransaction,
  onDeleteTransaction,
  onDeleteCustomer,
}: any) {
  const { t, language } = useLanguage();
  const { formatMoney, symbol } = useCurrency();
  const [txType, setTxType] = useState('debit'); // 'credit' (+ إيداع) | 'debit' (- خصم/دين)
  const [amount, setAmount] = useState('');
  const [profit, setProfit] = useState('');
  const [note, setNote] = useState('');
  const [warningOpen, setWarningOpen] = useState(false);
  const [exceptionReason, setExceptionReason] = useState('');
  const [limitInput, setLimitInput] = useState(customerLimit === null ? '' : String(customerLimit));
  const [limitApplied, setLimitApplied] = useState(false);
  const assessment = metrics ? assessNewDebt(metrics, Number(amount), policy) : null;
  const [shareOpen, setShareOpen] = useState(false);
  const [countryCode, setCountryCode] = useState(() => splitPhone(customer.phone || '').code);
  const [sharePhone, setSharePhone] = useState(() => splitPhone(customer.phone || '').phone);
  const [customCode, setCustomCode] = useState('');
  const [shareError, setShareError] = useState(false);

  const customerTxs = useMemo(() => {
    return transactions
      .filter((t: any) => t.customer_id === customer.id)
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [transactions, customer.id]);

  const saveTransaction = (savedNote: string) => {
    onAddTransaction({ customerId: customer.id, type: txType, amount: Number(amount), profit: Number(profit || 0), note: savedNote });
    setAmount(''); setProfit(''); setNote(''); setWarningOpen(false); setExceptionReason('');
  };
  const handleSubmit = (e: any) => {
    e.preventDefault();
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) return;
    if (txType === 'debit' && assessment?.warn) { setWarningOpen(true); setExceptionReason(''); return; }
    saveTransaction(note);
  };

  const handleWhatsAppShare = () => {
    const cleanPhone = whatsappNumber(sharePhone, countryCode === 'other' ? customCode : countryCode);
    if (!cleanPhone) { setShareError(true); return; }
    setShareError(false);
    const statusText =
      balance < 0
        ? t("الرصيد المستحق عليك (دين): {amount}", { amount: formatMoney(Math.abs(balance)) })
        : balance > 0
        ? t("رصيدك المتوفر عندنا: {amount}", { amount: formatMoney(balance) })
        : t("حسابك صافي ({amount})", { amount: formatMoney(0) });

    const msg = t("مرحباً {name}،\nملخص حسابك الحالي:\n{status}\nشكراً لتعاملك معنا.", { name: customer.name, status: statusText });
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDeleteCustomerClick = () => {
    if (window.confirm(t('هل أنت متأكد من حذف الزبون "{name}" وجميع حركاته المالية؟', { name: customer.name }))) {
      onDeleteCustomer(customer.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* الترويسة */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-lg">{customer.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" />
              <span dir="ltr">{customer.phone}</span>
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => { setShareOpen((value) => !value); setShareError(false); }}
              title={t("إرسال ملخص عبر واتساب")}
              aria-label={t("إرسال ملخص عبر واتساب")}
              aria-expanded={shareOpen}
              className="p-2 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleDeleteCustomerClick}
              title={t("حذف الزبون")}
              className="p-2 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 hover:bg-rose-100 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("إغلاق")}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* المحتوى القابل للتمرير */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {shareOpen && (
            <section aria-label={t('إرسال ملخص عبر واتساب')} className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
              <p className="text-sm">{t('اختار مقدمة البلد وتأكد من الرقم، بعدين افتح واتساب.')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0 space-y-1">
                  <label htmlFor="share-country" className="text-sm font-bold">{t('مقدمة البلد')}</label>
                  <Select value={countryCode} onValueChange={(value) => { setCountryCode(value); setShareError(false); }} dir={language === 'ar' ? 'rtl' : 'ltr'}>
                    <SelectTrigger id="share-country" aria-label={t('مقدمة البلد')}><SelectValue placeholder={t('مقدمة البلد')} /></SelectTrigger>
                    <SelectContent>
                      {callingCountries.map(({ code, name }) => <SelectItem key={code} value={code}>{t(name)} <span dir="ltr" className="inline-block">(+{code})</span></SelectItem>)}
                      <SelectItem value="other">{t('بلد ثاني')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="min-w-0 space-y-1">
                  <label htmlFor="share-phone" className="text-sm font-bold">{t('رقم الجوال')}</label>
                  <input id="share-phone" type="tel" dir="ltr" value={sharePhone} onChange={(e) => { setSharePhone(e.target.value); setShareError(false); }} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" />
                </div>
              </div>
              {countryCode === 'other' && <div className="space-y-1">
                <label htmlFor="share-custom-code" className="text-sm font-bold">{t('مقدمة ثانية')}</label>
                <input id="share-custom-code" type="tel" dir="ltr" placeholder="+…" value={customCode} onChange={(e) => { setCustomCode(e.target.value); setShareError(false); }} className="block h-9 w-full rounded-md border border-input bg-background px-3 text-sm" />
              </div>}
              {shareError && <p role="alert" className="text-sm text-destructive">{t('تأكد من مقدمة البلد ورقم الموبايل.')}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={handleWhatsAppShare} className="min-h-10 rounded-lg bg-primary text-primary-foreground px-4 text-sm font-bold">{t('فتح واتساب')}</button>
                <button type="button" onClick={() => setShareOpen(false)} className="min-h-10 rounded-lg border border-border px-4 text-sm">{t('إلغاء')}</button>
              </div>
            </section>
          )}
          {/* بطاقة الرصيد الحالي */}
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between ${
              balance < 0
                ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50'
                : balance > 0
                ? 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-900/50'
                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                {t("حالة الحساب الحالية")}
              </p>
              <p className="text-base font-bold mt-0.5">
                {balance < 0
                  ? t("عليه دين (لك عنده)")
                  : balance > 0
                  ? t("له مصاري عندك (رصيد موجب)")
                  : t("الحساب متوازن (صافي)")}
              </p>
            </div>
            <p
              className={`text-2xl sm:text-3xl font-extrabold ${
                balance < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : balance > 0
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
              dir="ltr"
            >
              {formatMoney(Math.abs(balance))}
            </p>
          </div>

          {metrics && <CreditSummary metrics={metrics} />}
          {validPolicy(policy) && <form className="rounded-xl border border-border p-4 space-y-2" onSubmit={e => {
            e.preventDefault(); const value = Number(limitInput);
            if (limitInput.trim() && (!Number.isFinite(value) || value <= 0)) return;
            onSetCustomerLimit(limitInput.trim() ? value : null); setLimitApplied(true); setWarningOpen(false);
          }}>
            <label htmlFor="customer-credit-limit" className="text-sm font-bold">{t('السقف الخاص لهالزبون ({symbol})', { symbol })}</label>
            <input id="customer-credit-limit" className="w-full rounded-lg border border-input bg-background p-2" type="number" min="0.01" step="0.01" value={limitInput} onChange={e => { setLimitInput(e.target.value); setLimitApplied(false); }} placeholder={t('اتركه فاضي لاستخدام سقف المحل')} />
            <button type="submit" className="rounded-lg border border-border px-3 py-2 text-sm font-bold">{t('طبّق سقف الزبون')}</button>
            {limitApplied && <p role="status" className="text-sm">{t('تم تطبيق سقف الزبون')}</p>}
          </form>}
          {/* نموذج إضافة حركة مالية جديدة */}
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-3.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setTxType('credit'); setWarningOpen(false); }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border transition ${
                  txType === 'credit'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t("إضافة فلوس (إيداع)")}</span>
              </button>
              <button
                type="button"
                onClick={() => { setTxType('debit'); setWarningOpen(false); }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border transition ${
                  txType === 'debit'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <MinusCircle className="w-4 h-4" />
                <span>{t("خصم / دين")}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label htmlFor="transaction-amount" className="block text-xs font-bold mb-1">{t("المبلغ ({symbol})", { symbol })}</label>
                <input
                  id="transaction-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e: any) => { setAmount(e.target.value); setWarningOpen(false); }}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{t("ملاحظة / تفاصيل")}</label>
              <input
                type="text"
                value={note}
                onChange={(e: any) => setNote(e.target.value)}
                placeholder={t("مثلاً: فاتورة بضاعة، دفعة نقدية...")}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {!validPolicy(policy) && txType === 'debit' && <p className="text-xs text-muted-foreground">{t('ما حددت قواعد السداد؛ الدين رح يتسجل بدون فحص السقف والتأخير.')}</p>}
            <button
              type="submit"
              className={`w-full py-2.5 rounded-xl font-bold text-white transition ${
                txType === 'credit'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {txType === 'credit' ? t("تأكيد إضافة المبلغ للحساب") : t("تأكيد الخصم / تسجيل الدين")}
            </button>
          </form>

          {assessment && validPolicy(policy) && <AlertDialog open={warningOpen} onOpenChange={setWarningOpen}><AlertDialogContent dir={language === "ar" ? "rtl" : "ltr"} className="w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto rounded-xl border-2 border-destructive bg-card p-4 space-y-3">
            <AlertDialogTitle className="font-bold text-destructive">{t('قبل ما تسجّل الدين')}</AlertDialogTitle>
            <AlertDialogDescription asChild><div className="space-y-1 text-sm">
              <p>{t('الدين بعد الحركة: {amount}', { amount: formatMoney(assessment.projectedDebt) })}</p>
              {assessment.excess > 0 && <p>{t('رح يتجاوز السقف بـ {amount}', { amount: formatMoney(assessment.excess) })}</p>}
              {metrics.openDays > policy.days && <p>{t('صارله {days} يوم بدون تسديد كامل؛ المسموح {allowed} يوم', { days: metrics.openDays, allowed: policy.days })}</p>}
              {assessment.nearLimit && <p>{t('قريب من السقف: {percent}٪ بعد الحركة', { percent: Number((assessment.projectedDebt / policy.limit * 100).toFixed(1)) })}</p>}
              {assessment.slowRepayment && <p>{t('سداد الديون السابقة بطيء أو مش مستقر')}</p>}
            </div></AlertDialogDescription>
            <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (!exceptionReason.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return; saveTransaction(exceptionNote(note, exceptionReason, metrics, assessment.projectedDebt, policy)); }}>
              <label htmlFor="credit-exception-reason" className="block text-sm font-bold">{t('سبب الاستثناء')}</label>
              <input id="credit-exception-reason" autoFocus required maxLength={500} value={exceptionReason} onChange={e => setExceptionReason(e.target.value)} placeholder={t('اكتب ليش وافقت على الدين رغم التنبيه')} className="w-full rounded-lg border border-input bg-background p-2" />
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={!exceptionReason.trim()} className="rounded-lg bg-destructive px-3 py-2 font-bold text-destructive-foreground disabled:opacity-50">{t('سجّل كاستثناء')}</button>
                <button type="button" onClick={() => { setWarningOpen(false); setExceptionReason(''); }} className="rounded-lg border border-border px-3 py-2">{t('غيّر الحركة')}</button>
                <button type="button" onClick={() => { setWarningOpen(false); setAmount(''); setExceptionReason(''); }} className="rounded-lg border border-border px-3 py-2">{t('إلغاء')}</button>
              </div>
            </form>
          </AlertDialogContent></AlertDialog>}
          {/* سجل الحركات */}
          <div>
            <h4 className="font-bold text-sm mb-2.5">
              {t("سجل الحركات المالية")} ({customerTxs.length})
            </h4>
            {customerTxs.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                {t("لا توجد حركات مسجلة لهذا الزبون بعد")}
              </p>
            ) : (
              <div className="space-y-2">
                {customerTxs.map((tx: any) => {
                  const isCredit = tx.type === 'credit';
                  return (
                    <div
                      key={tx.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                              isCredit
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            }`}
                          >
                            {isCredit ? t("+ إيداع") : t("- خصم / دين")}
                          </span>
                          {Number(tx.profit) > 0 && (
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              {t("ربح:")} {formatMoney(tx.profit)}
                            </span>
                          )}
                        </div>
                        {tx.note && (
                          <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 whitespace-pre-wrap break-words">
                            {tx.note}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-0.5" dir="ltr">
                          {new Date(tx.created_at).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-extrabold text-sm sm:text-base ${
                            isCredit
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                          dir="ltr"
                        >
                          {isCredit ? '+' : '-'} {formatMoney(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(t("حذف هذه الحركة المالية؟"))) {
                              onDeleteTransaction(tx.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title={t("حذف الحركة")}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
