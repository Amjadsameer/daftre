import { useMemo, useState } from 'react';
import {
  X,
  PlusCircle,
  MinusCircle,
  Phone,
  Trash2,
  Share2,
} from 'lucide-react';
import { formatILS } from '@/lib/sync-engine';

export default function CustomerDetailsModal({
  customer,
  transactions,
  balance,
  onClose,
  onAddTransaction,
  onDeleteTransaction,
  onDeleteCustomer,
}: any) {
  const [txType, setTxType] = useState('debit'); // 'credit' (+ إيداع) | 'debit' (- خصم/دين)
  const [amount, setAmount] = useState('');
  const [profit, setProfit] = useState('');
  const [note, setNote] = useState('');

  const customerTxs = useMemo(() => {
    return transactions
      .filter((t: any) => t.customer_id === customer.id)
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [transactions, customer.id]);

  const handleSubmit = (e: any) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    const numProfit = parseFloat(profit || '0');
    if (isNaN(numAmount) || numAmount <= 0) return;

    onAddTransaction({
      customerId: customer.id,
      type: txType,
      amount: numAmount,
      profit: isNaN(numProfit) ? 0 : numProfit,
      note,
    });

    setAmount('');
    setProfit('');
    setNote('');
  };

  const handleWhatsAppShare = () => {
    const cleanPhone = customer.phone.replace(/[^0-9]/g, '');
    const statusText =
      balance < 0
        ? `الرصيد المستحق عليك (دين): ${formatILS(Math.abs(balance))}`
        : balance > 0
        ? `رصيدك المتوفر عندنا: ${formatILS(balance)}`
        : 'حسابك صافي (0 ₪)';

    const msg = `مرحباً ${customer.name}،
ملخص حسابك الحالي:
${statusText}
شكراً لتعاملك معنا.`;
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDeleteCustomerClick = () => {
    if (window.confirm(`هل أنت متأكد من حذف الزبون "${customer.name}" وجميع حركاته المالية؟`)) {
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
              onClick={handleWhatsAppShare}
              title="إرسال ملخص عبر واتساب"
              className="p-2 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100 transition"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDeleteCustomerClick}
              title="حذف الزبون"
              className="p-2 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 hover:bg-rose-100 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* المحتوى القابل للتمرير */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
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
                حالة الحساب الحالية
              </p>
              <p className="text-base font-bold mt-0.5">
                {balance < 0
                  ? 'عليه دين (لك عنده)'
                  : balance > 0
                  ? 'له مصاري عندك (رصيد موجب)'
                  : 'الحساب متوازن (صافي)'}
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
              {formatILS(Math.abs(balance))}
            </p>
          </div>

          {/* نموذج إضافة حركة مالية جديدة */}
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-3.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTxType('credit')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border transition ${
                  txType === 'credit'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                <span>إضافة فلوس (إيداع)</span>
              </button>
              <button
                type="button"
                onClick={() => setTxType('debit')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border transition ${
                  txType === 'debit'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <MinusCircle className="w-4 h-4" />
                <span>خصم / دين</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">المبلغ (₪)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e: any) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  ربح البياع من العملية (₪) - اختياري
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={profit}
                  onChange={(e: any) => setProfit(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">ملاحظة / تفاصيل</label>
              <input
                type="text"
                value={note}
                onChange={(e: any) => setNote(e.target.value)}
                placeholder="مثلاً: فاتورة بضاعة، دفعة نقدية..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              className={`w-full py-2.5 rounded-xl font-bold text-white transition ${
                txType === 'credit'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {txType === 'credit' ? 'تأكيد إضافة المبلغ للحساب' : 'تأكيد الخصم / تسجيل الدين'}
            </button>
          </form>

          {/* سجل الحركات */}
          <div>
            <h4 className="font-bold text-sm mb-2.5">
              سجل الحركات المالية ({customerTxs.length})
            </h4>
            {customerTxs.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                لا توجد حركات مسجلة لهذا الزبون بعد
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
                            {isCredit ? '+ إيداع' : '- خصم / دين'}
                          </span>
                          {Number(tx.profit) > 0 && (
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              ربح: {formatILS(tx.profit)}
                            </span>
                          )}
                        </div>
                        {tx.note && (
                          <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 truncate">
                            {tx.note}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-0.5" dir="ltr">
                          {new Date(tx.created_at).toLocaleString('ar-EG')}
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
                          {isCredit ? '+' : '-'} {formatILS(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('حذف هذه الحركة المالية؟')) {
                              onDeleteTransaction(tx.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="حذف الحركة"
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
