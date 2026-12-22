import { createFileRoute } from "@tanstack/react-router";
import DebtApp from "@/components/debt/DebtApp";
import { LanguageProvider } from "@/lib/language";
import { ThemeProvider } from "@/lib/theme";

export const Route = createFileRoute("/")({
  // The ledger lives in the browser (offline-first), so this page renders client-side only.
  ssr: false,
  head: () => ({
    meta: [
      { title: "دفتر الديون التجاري" },
      { name: "description", content: "إدارة حسابات وديون الزبائن بالشيكل مع عمل بدون إنترنت ومزامنة تلقائية" },
      { property: "og:title", content: "دفتر الديون التجاري" },
      { property: "og:description", content: "إدارة حسابات وديون الزبائن بالشيكل مع عمل بدون إنترنت ومزامنة تلقائية" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <ThemeProvider>
      <LanguageProvider><DebtApp /></LanguageProvider>
    </ThemeProvider>
  );
}
