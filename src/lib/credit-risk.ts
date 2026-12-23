import type { Transaction } from './sync-engine';

export type CreditPolicy = { limit: number; days: number; warningPercent: number };
export type CreditStatus = 'unconfigured' | 'regular' | 'late' | 'high';
export type CreditMetrics = {
  balance: number; debt: number; openDays: number; closedDays: number[];
  averageDays: number | null; velocityRatio: number | null; utilization: number | null;
  status: CreditStatus; reasons: ('limit' | 'age' | 'utilization' | 'velocity')[];
};
export const statusLabels: Record<CreditStatus, string> = {
  unconfigured: 'حدّد قواعد السداد', regular: 'سداد منتظم', late: 'متأخر', high: 'عالي الخطورة',
};
export function validPolicy(policy: CreditPolicy | null): policy is CreditPolicy {
  return !!policy && Number.isFinite(policy.limit) && policy.limit > 0 &&
    Number.isInteger(policy.days) && policy.days > 0 &&
    Number.isFinite(policy.warningPercent) && policy.warningPercent > 0 && policy.warningPercent <= 100;
}
function day(date: Date) { return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000; }

/** One cycle starts when the signed balance becomes negative and closes at zero or credit.
 * Partial payments do not reset its age. Recent three fully closed cycles measure velocity.
 * Calendar days, not elapsed 24-hour intervals, avoid daylight-saving rounding errors.
 */
export function calculateCreditMetrics(transactions: Transaction[], customerId: string, policy: CreditPolicy | null, now = new Date()): CreditMetrics {
  const rows = transactions.filter(tx => tx.customer_id === customerId &&
    Number.isFinite(Number(tx.amount)) && Number(tx.amount) > 0 &&
    Number.isFinite(Date.parse(tx.created_at)) && Date.parse(tx.created_at) <= now.getTime())
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
  let cents = 0;
  let start: number | null = null;
  const closedDays: number[] = [];
  for (const tx of rows) {
    const date = day(new Date(tx.created_at));
    const previous = cents;
    cents += (tx.type === 'credit' ? 1 : -1) * Math.round(Number(tx.amount) * 100);
    if (previous >= 0 && cents < 0) start = date;
    if (previous < 0 && cents >= 0 && start !== null) {
      closedDays.push(Math.max(0, date - start));
      start = null;
    }
  }
  const balance = cents / 100;
  const debt = Math.max(0, -balance);
  const openDays = debt > 0 && start !== null ? Math.max(0, day(now) - start) : 0;
  const recent = closedDays.slice(-3);
  const averageDays = recent.length ? recent.reduce((sum, n) => sum + n, 0) / recent.length : null;
  const configured = validPolicy(policy);
  const utilization = configured ? debt / policy.limit * 100 : null;
  const velocityRatio = configured && averageDays !== null ? averageDays / policy.days : null;
  const reasons: CreditMetrics['reasons'] = [];
  let status: CreditStatus = configured ? 'regular' : 'unconfigured';
  if (configured && debt > 0) {
    const distressed = recent.filter(n => n >= policy.days * 2).length >= 2;
    if (debt > policy.limit) reasons.push('limit');
    if (openDays > policy.days) reasons.push('age');
    if ((utilization ?? 0) >= policy.warningPercent) reasons.push('utilization');
    if ((averageDays !== null && averageDays > policy.days) || (recent.length >= 2 && Math.max(...recent) - Math.min(...recent) > policy.days)) reasons.push('velocity');
    status = debt > policy.limit || openDays >= policy.days * 2 || distressed ? 'high' : reasons.length ? 'late' : 'regular';
    if (distressed && !reasons.includes('velocity')) reasons.push('velocity');
  }
  return { balance, debt, openDays, closedDays, averageDays, velocityRatio, utilization, status, reasons };
}
export function assessNewDebt(metrics: CreditMetrics, amount: number, policy: CreditPolicy | null) {
  const projectedDebt = Math.max(0, (Math.round(amount * 100) - Math.round(metrics.balance * 100)) / 100);
  const excess = validPolicy(policy) ? Math.max(0, projectedDebt - policy.limit) : 0;
  const nearLimit = validPolicy(policy) && projectedDebt > 0 && projectedDebt / policy.limit * 100 >= policy.warningPercent;
  const recent = metrics.closedDays.slice(-3);
  const slowRepayment = validPolicy(policy) && ((metrics.averageDays !== null && metrics.averageDays > policy.days) || (recent.length >= 2 && Math.max(...recent) - Math.min(...recent) > policy.days));
  return { projectedDebt, excess, nearLimit, slowRepayment, warn: validPolicy(policy) && projectedDebt > 0 && (excess > 0 || nearLimit || slowRepayment || metrics.status === 'late' || metrics.status === 'high') };
}
export function exceptionNote(note: string, reason: string, metrics: CreditMetrics, projectedDebt: number, policy: CreditPolicy) {
  if (!reason.trim()) throw new Error('Exception reason is required');
  return [note.trim(), `[CREDIT_EXCEPTION] ${reason.trim()} | open_days=${metrics.openDays}; projected_debt=${projectedDebt.toFixed(2)}; limit=${policy.limit}; allowed_days=${policy.days}`].filter(Boolean).join('\n');
}
