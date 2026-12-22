import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { splitPhone, whatsappNumber } from '@/lib/whatsapp-phone';
import { LanguageProvider } from '@/lib/language';
import CustomerDetailsModal from '@/components/debt/CustomerDetailsModal';

afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe('WhatsApp calling code', () => {
  it('uses the selected country and removes the local leading zero', () => {
    expect(whatsappNumber('059 123 4567', '970')).toBe('970591234567');
    expect(whatsappNumber('059 123 4567', '972')).toBe('972591234567');
    expect(whatsappNumber('٠٥٩١٢٣٤٥٦٧', '+970')).toBe('970591234567');
  });
  it('does not duplicate an existing international code', () => {
    expect(whatsappNumber('+970591234567', '970')).toBe('970591234567');
    expect(whatsappNumber('00972591234567', '972')).toBe('972591234567');
    expect(whatsappNumber('970591234567', '970')).toBe('970591234567');
    expect(splitPhone('+962791234567')).toEqual({ code: '962', phone: '791234567' });
  });
  it('requires a code and a valid number instead of opening the wrong destination', () => {
    expect(splitPhone('0591234567').code).toBe('');
    expect(whatsappNumber('0591234567', '')).toBeNull();
    expect(whatsappNumber('+970591234567', '972')).toBeNull();
    expect(whatsappNumber('123', '970')).toBeNull();
  });
  it('allows another country calling code', () => {
    expect(whatsappNumber('07700900123', '+44')).toBe('447700900123');
  });
  it('opens only after confirmation and preserves the customer name and balance', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const customer = { id: 'customer-test', name: 'أحمد', phone: '+970591234567' };
    render(<LanguageProvider><CustomerDetailsModal customer={customer} transactions={[]} balance={-70} onClose={vi.fn()} onAddTransaction={vi.fn()} onDeleteTransaction={vi.fn()} onDeleteCustomer={vi.fn()} /></LanguageProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'ابعث الحساب على واتساب' }));
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByLabelText('رقم الموبايل')).toHaveValue('591234567');
    fireEvent.click(screen.getByRole('button', { name: 'فتح واتساب' }));
    const url = new URL(open.mock.calls[0]?.[0] as string);
    expect(url.pathname).toBe('/970591234567');
    expect(url.searchParams.get('text')).toBe('أهلين أحمد،\nهاي خلاصة حسابك عنا:\nعليك إلنا: 70 ₪\nيعطيك العافية!');
    expect(customer.phone).toBe('+970591234567');
  });
});