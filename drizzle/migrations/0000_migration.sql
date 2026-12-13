CREATE TABLE public.customers (
  id UUID PRIMARY KEY,
  owner_id UUID NOT NULL DEFAULT auth.uid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY,
  owner_id UUID NOT NULL DEFAULT auth.uid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('credit','debit')),
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  profit NUMERIC(12,2) NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX customers_owner_created_idx ON public.customers (owner_id, created_at DESC);
CREATE INDEX transactions_owner_created_idx ON public.transactions (owner_id, created_at DESC);
CREATE INDEX transactions_customer_id_idx ON public.transactions (customer_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers, public.transactions TO authenticated;
GRANT ALL ON public.customers, public.transactions TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage customers" ON public.customers FOR ALL TO authenticated
  USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Owners manage transactions" ON public.transactions FOR ALL TO authenticated
  USING (owner_id = (select auth.uid()))
  WITH CHECK (owner_id = (select auth.uid()) AND customer_id IN (select id from public.customers where owner_id = (select auth.uid())));