import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider, translate } from '@/lib/language';
import LanguageButton from '@/components/debt/LanguageButton';
import LoginPage from '@/components/debt/LoginPage';

afterEach(() => { cleanup(); localStorage.clear(); });

describe('Language selection', () => {
  it('switches direction, remembers the language, and leaves ledger storage unchanged', async () => {
    localStorage.setItem('app_customers', '[{"name":"أحمد"}]');
    localStorage.setItem('app_sync_queue', '[{"type":"ADD_CUSTOMER"}]');
    const first = render(<LanguageProvider><LanguageButton /></LanguageProvider>);
    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    fireEvent.click(screen.getByRole('button', { name: 'Switch to English' }));
    await waitFor(() => expect(document.documentElement.dir).toBe('ltr'));
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem('app_language')).toBe('en');
    expect(localStorage.getItem('app_customers')).toBe('[{"name":"أحمد"}]');
    expect(localStorage.getItem('app_sync_queue')).toBe('[{"type":"ADD_CUSTOMER"}]');
    first.unmount();
    render(<LanguageProvider><LanguageButton /></LanguageProvider>);
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    fireEvent.click(screen.getByRole('button', { name: 'التبديل إلى العربية' }));
    await waitFor(() => expect(localStorage.getItem('app_language')).toBe('ar'));
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('keeps entered credentials when switching language', () => {
    render(<LanguageProvider><LoginPage /></LanguageProvider>);
    fireEvent.change(screen.getByLabelText(translate('ar', 'البريد الإلكتروني')), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(translate('ar', 'كلمة المرور')), { target: { value: 'test-only-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Switch to English' }));
    expect(screen.getByLabelText('Email')).toHaveValue('test@example.com');
    expect(screen.getByLabelText('Password')).toHaveValue('test-only-password');
  });

  it('preserves customer names and currency in translated share text', () => {
    expect(translate('en', 'الرصيد المستحق عليك (دين): {amount}', { amount: '70 ₪' })).toBe('Amount you owe (debt): 70 ₪');
    expect(translate('en', 'مرحباً {name}،\nملخص حسابك الحالي:\n{status}\nشكراً لتعاملك معنا.', { name: 'أحمد', status: '70 ₪' })).toBe('Hello أحمد,\nYour current account summary:\n70 ₪\nThank you for your business.');
  });
});
