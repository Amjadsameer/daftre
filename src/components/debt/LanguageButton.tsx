import { Languages } from "lucide-react";
import { useLanguage } from "@/lib/language";

export default function LanguageButton() {
  const { language, toggleLanguage } = useLanguage();
  return (
    <button type="button" onClick={toggleLanguage} aria-label={language === "ar" ? "Switch to English" : "التبديل إلى العربية"} className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary px-2.5 py-2 text-xs font-bold text-secondary-foreground transition hover:bg-accent" dir="ltr">
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span lang={language === "ar" ? "en" : "ar"}>{language === "ar" ? "EN" : "عربي"}</span>
    </button>
  );
}
