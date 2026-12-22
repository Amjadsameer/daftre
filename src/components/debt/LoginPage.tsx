import { useCurrency } from "@/lib/currency-context";
import LanguageButton from "./LanguageButton";
import { useLanguage } from "@/lib/language";
import { useState } from 'react';
import { Wallet, Lock, Mail, Sun, Moon, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/external-supabase/client';
import { useTheme } from '@/lib/theme';
import InstallAppButton from './InstallAppButton';

export default function LoginPage() {
  const { t, language } = useLanguage();
  const { symbol } = useCurrency();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [info, setInfo] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: username.trim(), password });
        if (error) throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: username.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw new Error(error.message);
        if (!data.session) setInfo("تم إنشاء الحساب. افتح الرابط المرسل إلى بريدك لتأكيده ثم سجّل الدخول.");
      }
    } catch (err: any) {
      setError(err?.message || "تأكد من اتصالك بالإنترنت وصحة البيانات");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="fixed top-4 left-4 z-20 flex items-center gap-2" dir="ltr">
        <LanguageButton />
        <button
        type="button"
        onClick={toggleTheme}
        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm"
        title={t("تبديل المظهر")}
      >
        {theme === 'dark' ? (
          <Sun className="w-5 h-5 text-amber-400" />
        ) : (
          <Moon className="w-5 h-5 text-slate-700" />
        )}
        </button>
        <div dir={language === "ar" ? "rtl" : "ltr"}>
          <InstallAppButton />
        </div>
      </div>

      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 mb-3">
            <Wallet className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold">{t("دفتر الديون التجاري")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t("ادخل على حسابك وتابع مصاري الزبائن ({symbol})", { symbol })}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{t(error)}</span>
          </div>
        )}

        {info && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t(info)}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-semibold mb-1.5">{t("البريد الإلكتروني")}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                type="email"
                dir="ltr"
                autoComplete="email"
                required
                value={username}
                onChange={(e: any) => setUsername(e.target.value)}
                placeholder="name@example.com"
                className="w-full ps-10 pe-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-semibold mb-1.5">{t("كلمة المرور")}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type="password"
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                value={password}
                onChange={(e: any) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full ps-10 pe-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold shadow-md shadow-emerald-600/20 transition"
          >
            {loading ? t("جاري المعالجة...") : mode === 'signin' ? t("دخول إلى النظام") : t("إنشاء حساب")}
          </button>
        </form>

        <button
          type="button"
          onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setInfo(''); }}
          className="mt-4 w-full text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
        >
          {mode === 'signin' ? t("ليس لديك حساب؟ أنشئ حساباً جديداً") : t("لديك حساب؟ سجّل الدخول")}
        </button>
      </div>
    </div>
  );
}
