import { useLanguage } from "@/lib/language";
import { useState } from 'react';
import { X, UserPlus } from 'lucide-react';

export default function AddCustomerModal({ onClose, onSave }: any) {
  const { t, language } = useLanguage();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handleSubmit = (e: any) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onSave({ name, phone });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <UserPlus className="w-5 h-5 text-emerald-500" />
            <span>{t("إضافة زبون جديد")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1.5">{t("اسم الزبون")}</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e: any) => setName(e.target.value)}
              placeholder={t("مثلاً: أحمد محمود")}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">{t("رقم الجوال")}</label>
            <input
              type="tel"
              required
              dir="ltr"
              value={phone}
              onChange={(e: any) => setPhone(e.target.value)}
              placeholder="059xxxxxxx"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-start focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition"
            >
              {t("حفظ الزبون")}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {t("إلغاء")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
