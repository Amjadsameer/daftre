import LanguageButton from "./LanguageButton";
import { useLanguage } from "@/lib/language";
import {
  Wallet,
  Wifi,
  WifiOff,
  RefreshCw,
  Sun,
  Moon,
  Settings,
  LogOut,
} from 'lucide-react';
import { useTheme } from '@/lib/theme';

export default function Navbar({
  username,
  isOnline,
  pendingCount,
  syncing,
  onSyncNow,
  onOpenSettings,
  onLogout,
}: any) {
  const { t, language } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur">
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* الشعار */}
        <div className="flex items-center gap-2.5 min-w-0 w-full sm:w-auto">
          <div className="shrink-0 w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              {t("دفتر الديون التجاري")}
            </h1>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {t("مرحباً،")} {username}
            </p>
          </div>
        </div>

        {/* أدوات التحكم والحالة */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* حالة الاتصال والمزامنة */}
          <button
            type="button"
            onClick={onSyncNow}
            disabled={!isOnline || syncing}
            title={isOnline ? t("مزامنة الآن مع السيرفر") : t("وضع عدم الاتصال - الحفظ محلياً")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            {syncing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isOnline ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {syncing ? t("جاري الرفع...") : isOnline ? t("متصل") : t("أوفلاين")}
            </span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[11px] leading-none">
                {pendingCount}
              </span>
            )}
          </button>

          <LanguageButton />
          {/* الوضع الليلي والنهاري */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? t("الوضع النهاري") : t("الوضع الليلي")}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {/* إعدادات الحساب */}
          <button
            type="button"
            onClick={onOpenSettings}
            title={t("إعدادات الحساب")} aria-label={t("إعدادات الحساب")}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* تسجيل الخروج */}
          <button
            type="button"
            onClick={onLogout}
            title={t("تسجيل الخروج")}
            className="p-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
