import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { arabic, english } from "./translations";

type Language = "ar" | "en";
type Params = Record<string, string | number>;
export function translate(language: Language, text: string, params: Params = {}) {
  const template = language === "en" ? english[text] ?? text : arabic[text] ?? text;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => String(params[key] ?? match));
}
const LanguageContext = createContext({
  language: "ar" as Language,
  toggleLanguage: () => {},
  t: (text: string, params?: Params) => translate("ar", text, params),
});
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("ar");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setLanguage(localStorage.getItem("app_language") === "en" ? "en" : "ar"); } catch { /* Default to Arabic when storage is unavailable. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.title = translate(language, "دفتر الديون التجاري");
    try { localStorage.setItem("app_language", language); } catch { /* Switching still works without storage. */ }
  }, [language, ready]);
  return <LanguageContext.Provider value={{ language, toggleLanguage: () => setLanguage((value) => value === "ar" ? "en" : "ar"), t: (text, params) => translate(language, text, params) }}>{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
