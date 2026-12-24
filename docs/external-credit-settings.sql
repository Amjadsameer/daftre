-- Run once in the SQL editor of the external project used by this ledger.
-- No existing customers, transactions, or account records are changed.
CREATE TABLE IF NOT EXISTS public.credit_settings (
  owner_id uuid PRIMARY KEY DEFAULT auth.uid(),
  policy jsonb,
  limits jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT SELECT, INSERT, UPDATE ON public.credit_settings TO authenticated;
GRANT ALL ON public.credit_settings TO service_role;
ALTER TABLE public.credit_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owners read credit settings" ON public.credit_settings;
DROP POLICY IF EXISTS "Owners add credit settings" ON public.credit_settings;
DROP POLICY IF EXISTS "Owners update credit settings" ON public.credit_settings;
CREATE POLICY "Owners read credit settings" ON public.credit_settings FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Owners add credit settings" ON public.credit_settings FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Owners update credit settings" ON public.credit_settings FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
