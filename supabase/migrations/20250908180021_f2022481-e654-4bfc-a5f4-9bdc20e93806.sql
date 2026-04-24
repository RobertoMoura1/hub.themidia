-- 1) Function to stamp owner_email from JWT email
CREATE OR REPLACE FUNCTION public.set_owner_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.owner_email IS NULL OR NEW.owner_email = '' THEN
    NEW.owner_email := coalesce(auth.jwt() ->> 'email', NEW.owner_email);
  END IF;
  RETURN NEW;
END;
$$;

-- 2) Add owner_email to faturamento and metaads tables
ALTER TABLE public.dados_planilha_faturamento
  ADD COLUMN IF NOT EXISTS owner_email text;

ALTER TABLE public.dados_planilha_metaads
  ADD COLUMN IF NOT EXISTS owner_email text;

-- 3) Ensure RLS enabled
ALTER TABLE public.dados_planilha_faturamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dados_planilha_metaads ENABLE ROW LEVEL SECURITY;

-- 4) Triggers to auto-fill owner_email on insert
DROP TRIGGER IF EXISTS trg_set_owner_email_faturamento ON public.dados_planilha_faturamento;
CREATE TRIGGER trg_set_owner_email_faturamento
BEFORE INSERT ON public.dados_planilha_faturamento
FOR EACH ROW EXECUTE FUNCTION public.set_owner_email();

DROP TRIGGER IF EXISTS trg_set_owner_email_metaads ON public.dados_planilha_metaads;
CREATE TRIGGER trg_set_owner_email_metaads
BEFORE INSERT ON public.dados_planilha_metaads
FOR EACH ROW EXECUTE FUNCTION public.set_owner_email();

-- 5) Replace permissive policies with email-based ownership + admin override
-- dados_planilha_faturamento
DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.dados_planilha_faturamento;
DROP POLICY IF EXISTS "Users manage own faturamento" ON public.dados_planilha_faturamento;
DROP POLICY IF EXISTS "Admin manage faturamento" ON public.dados_planilha_faturamento;

CREATE POLICY "Users manage own faturamento"
ON public.dados_planilha_faturamento
FOR ALL
TO authenticated
USING (owner_email = (auth.jwt() ->> 'email'))
WITH CHECK (owner_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Admin manage faturamento"
ON public.dados_planilha_faturamento
FOR ALL
TO authenticated
USING ((auth.jwt() ->> 'email') = 'themidiamkt@gmail.com')
WITH CHECK ((auth.jwt() ->> 'email') = 'themidiamkt@gmail.com');

-- dados_planilha_metaads
DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.dados_planilha_metaads;
DROP POLICY IF EXISTS "Users manage own metaads" ON public.dados_planilha_metaads;
DROP POLICY IF EXISTS "Admin manage metaads" ON public.dados_planilha_metaads;

CREATE POLICY "Users manage own metaads"
ON public.dados_planilha_metaads
FOR ALL
TO authenticated
USING (owner_email = (auth.jwt() ->> 'email'))
WITH CHECK (owner_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Admin manage metaads"
ON public.dados_planilha_metaads
FOR ALL
TO authenticated
USING ((auth.jwt() ->> 'email') = 'themidiamkt@gmail.com')
WITH CHECK ((auth.jwt() ->> 'email') = 'themidiamkt@gmail.com');

-- 6) Admin can view all opportunities (read-only)
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin can view all opportunities" ON public.opportunities;
CREATE POLICY "Admin can view all opportunities"
ON public.opportunities
FOR SELECT
TO authenticated
USING ((auth.jwt() ->> 'email') = 'themidiamkt@gmail.com');