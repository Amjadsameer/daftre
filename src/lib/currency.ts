// Display only: monetary values and financial calculations are never converted.
const groups: Record<string, string> = {
  ILS: 'PS IL', JOD: 'JO', EGP: 'EG', SAR: 'SA', AED: 'AE', LBP: 'LB', SYP: 'SY',
  KWD: 'KW', QAR: 'QA', BHD: 'BH', OMR: 'OM', IQD: 'IQ', YER: 'YE',
  MAD: 'MA EH', DZD: 'DZ', TND: 'TN', LYD: 'LY', SDG: 'SD',
  USD: 'US EC SV PA PR', CAD: 'CA', AUD: 'AU', NZD: 'NZ', GBP: 'GB',
  EUR: 'AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES AD MC SM VA',
  TRY: 'TR', CHF: 'CH LI', SEK: 'SE', NOK: 'NO', DKK: 'DK', PLN: 'PL', CZK: 'CZ',
  HUF: 'HU', RON: 'RO', RUB: 'RU', UAH: 'UA', INR: 'IN', PKR: 'PK',
  BDT: 'BD', CNY: 'CN', JPY: 'JP', KRW: 'KR', HKD: 'HK', TWD: 'TW',
  SGD: 'SG', MYR: 'MY', IDR: 'ID', THB: 'TH', VND: 'VN', PHP: 'PH',
  BRL: 'BR', MXN: 'MX', ARS: 'AR', CLP: 'CL', COP: 'CO', PEN: 'PE',
  ZAR: 'ZA', NGN: 'NG', KES: 'KE', GHS: 'GH', ETB: 'ET', IRR: 'IR',
};
const symbols: Record<string, string> = {
  ILS: '₪', JOD: 'د.أ', EGP: 'ج.م', SAR: 'ر.س', AED: 'د.إ', LBP: 'ل.ل', SYP: 'ل.س',
  KWD: 'د.ك', QAR: 'ر.ق', BHD: 'د.ب', OMR: 'ر.ع', IQD: 'د.ع', YER: 'ر.ي',
  MAD: 'د.م', DZD: 'د.ج', TND: 'د.ت', LYD: 'د.ل', SDG: 'ج.س',
  USD: '$', CAD: 'CA$', AUD: 'A$', NZD: 'NZ$', GBP: '£', EUR: '€', TRY: '₺',
  CNY: 'CN¥', JPY: '¥', INR: '₹', KRW: '₩', RUB: '₽', UAH: '₴',
};
export function normalizeCountry(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const country = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(country) && country !== 'XX' && country !== 'T1' ? country : null;
}
export function currencyForCountry(country: unknown) {
  const normalized = normalizeCountry(country);
  const code = Object.entries(groups).find(([, countries]) => normalized && countries.split(' ').includes(normalized))?.[0] ?? 'ILS';
  return { code, symbol: symbols[code] ?? code };
}
export function formatCurrency(value: unknown, symbol: string) {
  return `${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${symbol}`;
}
export function countryFromRequest(request: Request): string | null {
  // Cloudflare supplies IP geolocation. Never use language, timezone or phone number.
  const cf = (request as Request & { cf?: { country?: unknown } }).cf;
  return normalizeCountry(cf?.country) ?? normalizeCountry(request.headers.get('cf-ipcountry'));
}
