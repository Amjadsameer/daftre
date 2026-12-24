import { supabase } from '@/integrations/external-supabase/client';
import { validPolicy, type CreditPolicy } from './credit-risk';

export type CreditSettingsData = { policy: CreditPolicy | null; limits: Record<string, number> };
type Patch = { policy?: CreditPolicy; limits: Record<string, number | null> };
const key = (id: string) => `daftre:credit-sync:${id}`;
const pendingKey = (id: string) => `${key(id)}:pending`;
function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}
function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
export function parseCreditSettings(value: unknown): CreditSettingsData {
  const data = object(value);
  const policy = data['policy'] as CreditPolicy | null;
  const limits: Record<string, number> = {};
  for (const [id, limit] of Object.entries(object(data['limits']))) {
    if (typeof limit === 'number' && Number.isFinite(limit) && limit > 0) limits[id] = limit;
  }
  return { policy: validPolicy(policy) ? policy : null, limits };
}
export function getCreditSettings(id: string): CreditSettingsData {
  return parseCreditSettings(read(key(id)) ?? {
    policy: read(`daftre:credit-policy:${id}`), limits: read(`daftre:customer-limits:${id}`),
  });
}
export const hasPendingCreditSettings = (id: string) => localStorage.getItem(pendingKey(id)) !== null;
function patchFor(id: string): Patch {
  const data = object(read(pendingKey(id)));
  const policy = data['policy'] as CreditPolicy | null;
  return { ...(validPolicy(policy) ? { policy } : {}), limits: object(data['limits']) as Patch['limits'] };
}
export function mergeCreditSettings(base: CreditSettingsData, patch: Patch): CreditSettingsData {
  const limits = { ...base.limits };
  for (const [id, limit] of Object.entries(patch.limits)) {
    if (limit === null) delete limits[id];
    else if (Number.isFinite(limit) && limit > 0) limits[id] = limit;
  }
  return { policy: patch.policy ?? base.policy, limits };
}
export function saveCreditSettings(id: string, change: { policy?: CreditPolicy; customerId?: string; limit?: number | null }) {
  if (change.policy && !validPolicy(change.policy)) throw new Error('Invalid policy');
  if (change.limit != null && (!Number.isFinite(change.limit) || change.limit <= 0)) throw new Error('Invalid limit');
  const patch = patchFor(id);
  if (change.policy) patch.policy = change.policy;
  if (change.customerId) patch.limits[change.customerId] = change.limit ?? null;
  // Queue first: a failed cache write must not lose a pending server update.
  localStorage.setItem(pendingKey(id), JSON.stringify(patch));
  const next = mergeCreditSettings(getCreditSettings(id), patch);
  localStorage.setItem(key(id), JSON.stringify(next));
  return next;
}
const flights = new Map<string, Promise<{ data: CreditSettingsData; error: boolean }>>();
export function syncCreditSettings(id: string) {
  const existing = flights.get(id);
  if (existing) return existing;
  const flight = performSync(id).finally(() => flights.delete(id));
  flights.set(id, flight);
  return flight;
}
async function performSync(id: string): Promise<{ data: CreditSettingsData; error: boolean }> {
  try {
    if (!navigator.onLine) return { data: getCreditSettings(id), error: false };
    const result = await supabase.from('credit_settings').select('policy,limits').eq('owner_id', id).maybeSingle();
    if (result.error) throw result.error;
    let remote = parseCreditSettings(result.data);
    // Migrate old device-only settings only when this account has no server settings.
    if (!result.data && !hasPendingCreditSettings(id)) {
      const legacy = getCreditSettings(id);
      if (legacy.policy || Object.keys(legacy.limits).length) {
        localStorage.setItem(pendingKey(id), JSON.stringify({ ...(legacy.policy ? { policy: legacy.policy } : {}), limits: legacy.limits }));
      }
    }
    while (hasPendingCreditSettings(id)) {
      const version = localStorage.getItem(pendingKey(id));
      const patch = patchFor(id);
      const next = mergeCreditSettings(remote, patch);
      const saved = await supabase.from('credit_settings').upsert({ owner_id: id, ...next }, { onConflict: 'owner_id' });
      if (saved.error) throw saved.error;
      remote = next;
      // A change made while uploading stays queued and is sent next.
      if (localStorage.getItem(pendingKey(id)) === version) localStorage.removeItem(pendingKey(id));
    }
    localStorage.setItem(key(id), JSON.stringify(remote));
    return { data: remote, error: false };
  } catch {
    return { data: getCreditSettings(id), error: true };
  }
}
