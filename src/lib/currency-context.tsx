import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { currencyForCountry, formatCurrency, normalizeCountry } from './currency';

const fallback = currencyForCountry(null);
const CurrencyContext = createContext({ ...fallback, formatMoney: (value: unknown) => formatCurrency(value, fallback.symbol) });
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [country, setCountry] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    const detect = async () => {
      if (!navigator.onLine) return;
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch('/api/country', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) return;
        const data: unknown = await response.json();
        const detected = normalizeCountry(data && typeof data === 'object' && 'country' in data ? data.country : null);
        if (active && detected) setCountry(detected);
      } catch { /* Offline or unavailable geolocation must not block the ledger. */ }
    };
    void detect();
    window.addEventListener('online', detect);
    return () => { active = false; controller?.abort(); window.removeEventListener('online', detect); };
  }, []);
  const currency = currencyForCountry(country);
  return <CurrencyContext.Provider value={{ ...currency, formatMoney: (value) => formatCurrency(value, currency.symbol) }}>{children}</CurrencyContext.Provider>;
}
export const useCurrency = () => useContext(CurrencyContext);
