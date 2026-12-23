import { describe, expect, it } from 'vitest';
import { assessNewDebt, calculateCreditMetrics, exceptionNote, validPolicy } from '@/lib/credit-risk';
import type { Transaction } from '@/lib/sync-engine';
const policy = { limit: 1000, days: 30, warningPercent: 80 };
const now = new Date('2026-12-23T12:00:00');
const tx = (id: string, date: string, type: 'credit' | 'debit', amount: number, customer_id = 'a'): Transaction => ({ id, created_at: `${date}T12:00:00`, type, amount, customer_id, profit: 0, note: '' });
const metrics = (rows: Transaction[], p = policy) => calculateCreditMetrics(rows, 'a', p, now);
describe('credit tracking', () => {
  it('partial payments do not reset open days', () => {
    const m = metrics([tx('1', '2026-11-11', 'debit', 100), tx('2', '2026-12-20', 'credit', 10)]);
    expect(m.openDays).toBe(42); expect(m.debt).toBe(90); expect(m.status).toBe('late');
  });
  it('settling resets days and a new debt starts a new cycle', () => {
    const rows = [tx('1', '2026-11-01', 'debit', 100), tx('2', '2026-11-15', 'credit', 100)];
    expect(metrics(rows).openDays).toBe(0); expect(metrics(rows).averageDays).toBe(14);
    expect(metrics([...rows, tx('3', '2026-12-20', 'debit', 20)]).openDays).toBe(3);
  });
  it('prepaid funds offset new debt and do not open a debt cycle', () => {
    const m = metrics([tx('1', '2026-11-01', 'credit', 100), tx('2', '2026-11-02', 'debit', 50)]);
    expect(m.openDays).toBe(0); expect(assessNewDebt(m, 70, policy).projectedDebt).toBe(20);
  });
  it('computes velocity from the most recent three closed debts, not partial payments', () => {
    const rows = [tx('1','2026-01-01','debit',100),tx('2','2026-02-20','credit',100),tx('3','2026-03-01','debit',100),tx('4','2026-03-15','credit',100),tx('5','2026-04-01','debit',100),tx('6','2026-04-15','credit',100),tx('7','2026-05-01','debit',100),tx('8','2026-05-08','credit',50),tx('9','2026-05-15','credit',50)];
    const m = metrics(rows.reverse()); expect(m.averageDays).toBe(14); expect(m.velocityRatio).toBeCloseTo(14 / 30);
  });
  it('new customers have no measured velocity', () => { expect(metrics([]).averageDays).toBeNull(); });
  it.each([{ amount: 799, status: 'regular' }, { amount: 800, status: 'late' }, { amount: 1000, status: 'late' }, { amount: 1001, status: 'high' }])('classifies utilization for $amount', ({ amount, status }) => {
    expect(metrics([tx('1', '2026-12-23', 'debit', amount)]).status).toBe(status);
  });
  it('double the allowed age is high risk', () => { expect(metrics([tx('1', '2026-10-24', 'debit', 10)]).status).toBe('high'); });
  it('repeated distressed closed cycles flag a new open debt', () => {
    const rows = [tx('1','2026-01-01','debit',10),tx('2','2026-03-10','credit',10),tx('3','2026-04-01','debit',10),tx('4','2026-06-10','credit',10),tx('5','2026-12-23','debit',10)];
    expect(metrics(rows).status).toBe('high');
  });
  it('does not invent a risk classification before rules are configured', () => {
    expect(calculateCreditMetrics([tx('1','2026-01-01','debit',100)], 'a', null, now).status).toBe('unconfigured');
    expect(validPolicy({ ...policy, limit: 0 })).toBe(false);
  });
  it('projects excess and warns on delay or near-limit but not a safe debt', () => {
    expect(assessNewDebt(metrics([]), 100, policy).warn).toBe(false);
    expect(assessNewDebt(metrics([]), 800, policy).warn).toBe(true);
    expect(assessNewDebt(metrics([tx('1','2026-11-11','debit',500)]), 850, policy)).toMatchObject({ excess: 350, projectedDebt: 1350, warn: true });
    expect(assessNewDebt(metrics([tx('1','2026-11-11','debit',10)]), 10, policy).warn).toBe(true);
  });
  it('checks slow repayment history even when the previous debt was just settled', () => {
    const m = metrics([tx('1','2026-10-01','debit',10),tx('2','2026-12-10','credit',10)]);
    expect(m.debt).toBe(0); expect(assessNewDebt(m, 10, policy)).toMatchObject({ warn: true, slowRepayment: true });
  });
  it('exception reason is required and preserves the original note and numeric audit', () => {
    const m = metrics([]); expect(() => exceptionNote('invoice', ' ', m, 1350, policy)).toThrow();
    expect(exceptionNote('invoice', 'approved by owner', m, 1350, policy)).toBe('invoice\n[CREDIT_EXCEPTION] approved by owner | open_days=0; projected_debt=1350.00; limit=1000; allowed_days=30');
  });
  it('handles decimal settlements without leaving a false open debt', () => {
    const m = metrics([tx('1','2026-12-20','debit',0.1),tx('2','2026-12-20','debit',0.2),tx('3','2026-12-23','credit',0.3)]); expect(m.debt).toBe(0); expect(m.openDays).toBe(0);
  });
  it('excludes other customers and invalid or future dates', () => { expect(metrics([tx('1','2026-12-24','debit',100),tx('2','2026-01-01','debit',100,'b'),tx('3','bad','debit',100)]).debt).toBe(0); });
});
