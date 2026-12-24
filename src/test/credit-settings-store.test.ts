import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn(), eq: vi.fn() }));
vi.mock('@/integrations/external-supabase/client', () => ({ supabase: { from: () => ({ select: () => ({ eq: mocks.eq }), upsert: mocks.write }) } }));
import { getCreditSettings, hasPendingCreditSettings, saveCreditSettings, syncCreditSettings } from '@/lib/credit-settings-store';
const policy = { limit: 1000, days: 30, warningPercent: 80 };
beforeEach(() => {
  localStorage.clear(); vi.clearAllMocks();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  mocks.eq.mockReturnValue({ maybeSingle: mocks.read });
  mocks.read.mockResolvedValue({ data: null, error: null });
  mocks.write.mockResolvedValue({ error: null });
});
describe('account credit settings', () => {
  it('queues offline settings and keeps separate account caches', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    saveCreditSettings('a', { policy });
    await syncCreditSettings('a');
    expect(getCreditSettings('a').policy).toEqual(policy);
    expect(getCreditSettings('b').policy).toBeNull();
    expect(hasPendingCreditSettings('a')).toBe(true);
    expect(mocks.write).not.toHaveBeenCalled();
  });
  it('uploads queued settings scoped to the account and clears them only on success', async () => {
    saveCreditSettings('a', { policy });
    expect((await syncCreditSettings('a')).error).toBe(false);
    expect(mocks.eq).toHaveBeenCalledWith('owner_id', 'a');
    expect(mocks.write).toHaveBeenCalledWith({ owner_id: 'a', policy, limits: {} }, { onConflict: 'owner_id' });
    expect(hasPendingCreditSettings('a')).toBe(false);
  });
  it('loads saved rules from another device', async () => {
    mocks.read.mockResolvedValue({ data: { policy, limits: { c: 500 } }, error: null });
    await syncCreditSettings('a');
    expect(getCreditSettings('a')).toEqual({ policy, limits: { c: 500 } });
  });
  it('retains offline edits when the external table is missing', async () => {
    saveCreditSettings('a', { policy });
    mocks.read.mockResolvedValue({ data: null, error: { message: 'missing table' } });
    expect((await syncCreditSettings('a')).error).toBe(true);
    expect(hasPendingCreditSettings('a')).toBe(true);
    expect(getCreditSettings('a').policy).toEqual(policy);
  });
  it('retains the queue when a write fails', async () => {
    saveCreditSettings('a', { policy }); mocks.write.mockResolvedValue({ error: { message: 'offline' } });
    expect((await syncCreditSettings('a')).error).toBe(true);
    expect(hasPendingCreditSettings('a')).toBe(true);
  });
  it('merges individual limit changes and deletions without discarding other server limits', async () => {
    mocks.read.mockResolvedValue({ data: { policy, limits: { c: 500, d: 800, e: 700 } }, error: null });
    saveCreditSettings('a', { customerId: 'c', limit: null });
    saveCreditSettings('a', { customerId: 'd', limit: 900 });
    await syncCreditSettings('a');
    expect(getCreditSettings('a').limits).toEqual({ d: 900, e: 700 });
  });
  it('migrates existing device-only rules when no remote settings exist', async () => {
    localStorage.setItem('daftre:credit-policy:a', JSON.stringify(policy));
    localStorage.setItem('daftre:customer-limits:a', JSON.stringify({ c: 400 }));
    await syncCreditSettings('a');
    expect(mocks.write).toHaveBeenCalledWith({ owner_id: 'a', policy, limits: { c: 400 } }, { onConflict: 'owner_id' });
  });
  it('sends edits made during an in-flight upload instead of losing them', async () => {
    saveCreditSettings('a', { policy });
    mocks.write.mockImplementationOnce(async () => {
      saveCreditSettings('a', { customerId: 'c', limit: 300 });
      return { error: null };
    });
    await syncCreditSettings('a');
    expect(mocks.write).toHaveBeenCalledTimes(2);
    expect(getCreditSettings('a').limits).toEqual({ c: 300 });
    expect(hasPendingCreditSettings('a')).toBe(false);
  });
});
