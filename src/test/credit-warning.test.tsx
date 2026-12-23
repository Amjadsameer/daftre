import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CustomerDetailsModal from '@/components/debt/CustomerDetailsModal';
import { LanguageProvider } from '@/lib/language';
import { calculateCreditMetrics } from '@/lib/credit-risk';
const policy = { limit: 1000, days: 30, warningPercent: 80 };
afterEach(() => { cleanup(); localStorage.clear(); });
function setup() {
  const save = vi.fn();
  const customer = { id: 'a', name: 'أحمد', phone: '0591234567' };
  render(<LanguageProvider><CustomerDetailsModal customer={customer} transactions={[]} balance={0} policy={policy} metrics={calculateCreditMetrics([], 'a', policy)} customerLimit={null} onSetCustomerLimit={vi.fn()} onClose={vi.fn()} onAddTransaction={save} onDeleteTransaction={vi.fn()} onDeleteCustomer={vi.fn()} /></LanguageProvider>);
  return save;
}
describe('debt warning decisions', () => {
  it('safe debt records without warning', () => {
    const save = setup(); fireEvent.change(screen.getByLabelText('المبلغ (₪)'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'احفظ الدين' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ amount: 100, type: 'debit' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
  it('warning stops save, cancellation records nothing', () => {
    const save = setup(); fireEvent.change(screen.getByLabelText('المبلغ (₪)'), { target: { value: '1350' } });
    fireEvent.click(screen.getByRole('button', { name: 'احفظ الدين' }));
    expect(save).not.toHaveBeenCalled(); expect(screen.getByRole('alertdialog')).toHaveTextContent('رح يتجاوز السقف بـ 350');
    fireEvent.click(screen.getByRole('button', { name: 'إلغاء' })); expect(save).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
  it('exception requires a reason and records that reason with the debt', () => {
    const save = setup(); fireEvent.change(screen.getByLabelText('المبلغ (₪)'), { target: { value: '1350' } });
    fireEvent.click(screen.getByRole('button', { name: 'احفظ الدين' }));
    expect(screen.getByRole('button', { name: 'سجّل كاستثناء' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('سبب الاستثناء'), { target: { value: 'وعد يسدد بكرا' } });
    fireEvent.click(screen.getByRole('button', { name: 'سجّل كاستثناء' }));
    expect(save).toHaveBeenCalledOnce(); expect(save).toHaveBeenCalledWith(expect.objectContaining({ note: expect.stringContaining('[CREDIT_EXCEPTION] وعد يسدد بكرا'), amount: 1350 }));
  });
  it('payments are never blocked by the debt limit', () => {
    const save = setup(); fireEvent.click(screen.getByRole('button', { name: 'ضيف مصاري' }));
    fireEvent.change(screen.getByLabelText('المبلغ (₪)'), { target: { value: '1350' } });
    fireEvent.click(screen.getByRole('button', { name: 'احفظ المصاري بالحساب' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ type: 'credit', amount: 1350 }));
  });
});
