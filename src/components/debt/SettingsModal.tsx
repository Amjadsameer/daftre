import CreditSettings from "./CreditSettings";
import type { CreditPolicy } from "@/lib/credit-risk";
import { useLanguage } from "@/lib/language";
import { useState } from "react";
import { X, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/external-supabase/client";

const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500";

export default function SettingsModal({
  email,
  isOnline,
  onClose,
  policy,
  onApplyPolicy,
  creditSyncStatus,
}: {
  email: string;
  isOnline: boolean;
  onClose: () => void;
  policy: CreditPolicy | null;
  onApplyPolicy: (policy: CreditPolicy) => boolean | void;
  creditSyncStatus: string;
}) {
  const { t, language } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!isOnline) return setError("يجب أن تكون متصلاً بالإنترنت لتغيير كلمة المرور.");
    if (newPassword !== confirmPassword) return setError("كلمة المرور الجديدة وتأكيدها غير متطابقتين.");
    setLoading(true);
    try {
      // Re-check the current password before allowing a change.
      const check = await supabase.auth.signInWithPassword({ email, password: currentPassword });
      if (check.error) throw new Error("كلمة المرور الحالية غير صحيحة");
      const { error: upErr } = await supabase.auth.updateUser({ password: newPassword });
      if (upErr) throw new Error(upErr.message);
      setSuccess("تم تحديث كلمة المرور بنجاح");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء التحديث");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-label={t("إعدادات الحساب")} dir={language === "ar" ? "rtl" : "ltr"} className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <span>{t("إعدادات الحساب")}</span>
          </div>
          <button type="button" onClick={onClose} aria-label={t("إغلاق")} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 pb-0">
          <CreditSettings policy={policy} onApply={onApplyPolicy} />
          <p role="status" className="mt-3 text-sm text-muted-foreground">{t(creditSyncStatus)}</p>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <h2 className="font-bold">{t("تغيير كلمة المرور")}</h2>
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{t(error)}</span>
            </div>
          )}
          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t(success)}</span>
            </div>
          )}
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t("الحساب:")} <span dir="ltr">{email}</span>
          </p>
          <div>
            <label className="block text-sm font-semibold mb-1">{t("كلمة المرور الحالية")}</label>
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">{t("كلمة المرور الجديدة")}</label>
            <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">{t("تأكيد كلمة المرور الجديدة")}</label>
            <input type="password" required minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputCls} />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <button type="submit" disabled={loading || !isOnline} className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold transition">
              {loading ? t("جاري الحفظ...") : t("حفظ التغييرات")}
            </button>
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition">
              {t("إغلاق")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
