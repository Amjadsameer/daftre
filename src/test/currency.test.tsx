import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { countryFromRequest, currencyForCountry, formatCurrency } from '@/lib/currency';
import { CurrencyProvider, useCurrency } from '@/lib/currency-context';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function Amount() { const { formatMoney } = useCurrency(); return <p>{formatMoney(100)}</p>; }
describe('IP currency display', () => {
  it.each([['PS', '₪'], ['IL', '₪'], ['JO', 'د.أ'], ['EG', 'ج.م'], ['SA', 'ر.س'], ['AE', 'د.إ'], ['US', '$'], ['GB', '£'], ['DE', '€']])('maps %s to %s', (country, symbol) => {
    expect(currencyForCountry(country).symbol).toBe(symbol);
  });
  it('changes only the symbol and preserves positive, negative and fractional amounts', () => {
    expect(formatCurrency(100, 'د.أ')).toBe('100 د.أ');
    expect(formatCurrency(-70.25, '$')).toBe('-70.25 $');
    expect(formatCurrency(0, '€')).toBe('0 €');
  });
  it('uses shekels when country is unavailable or unsupported', () => {
    for (const value of [null, 'XX', 'T1', 'invalid', 'ZZ']) expect(currencyForCountry(value).symbol).toBe('₪');
  });
  it('reads IP-country metadata, not language or a client query', () => {
    const request = new Request('https://example.test/api/country?country=US', { headers: { 'cf-ipcountry': 'JO', 'accept-language': 'en-US' } });
    expect(countryFromRequest(request)).toBe('JO');
    expect(countryFromRequest(new Request('https://example.test/api/country?country=US'))).toBeNull();
    Object.assign(request, { cf: { country: 'EG' } });
    expect(countryFromRequest(request)).toBe('EG');
  });
  it('updates displayed amounts from the endpoint without touching ledger storage', async () => {
    localStorage.setItem('app_transactions', '[{"amount":100}]');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ country: 'JO' })));
    render(<CurrencyProvider><Amount /></CurrencyProvider>);
    await waitFor(() => expect(screen.getByText('100 د.أ')).toBeInTheDocument());
    expect(localStorage.getItem('app_transactions')).toBe('[{"amount":100}]');
    localStorage.clear();
  });
  it('keeps the ledger usable when country detection fails', async () => {
    const fetch = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetch);
    render(<CurrencyProvider><Amount /></CurrencyProvider>);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.getByText('100 ₪')).toBeInTheDocument();
  });
});
