-- Opção recomendada (limpa): opportunities.lead_id → leads.id
-- Garante a "entidade lead" única (um par client_number + lead_number → 1 lead)

CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_number text NOT NULL,
  lead_number text NOT NULL,
  lead_name text,
  created_at timestamptz DEFAULT now(),
  UNIQUE (client_number, lead_number)
);

-- FK no opportunities
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS lead_id uuid;

-- Remove the external_key column and index since we're using proper FK now
DROP INDEX IF EXISTS uniq_opps_external_key;
ALTER TABLE public.opportunities DROP COLUMN IF EXISTS external_key;

ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_lead_fk
  FOREIGN KEY (lead_id) REFERENCES public.leads(id)
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Cria um índice unique para permitir o upsert por lead_id na opportunities
CREATE UNIQUE INDEX IF NOT EXISTS uniq_opportunities_lead ON public.opportunities(lead_id);

-- Trigger: toda nova mensagem cria/garante o lead e vincula a oportunidade
CREATE OR REPLACE FUNCTION public.fn_inbox_to_lead_and_opportunity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_lead_id uuid;
  admin_user uuid;
  admin_org_id uuid;
BEGIN
  -- Get the first admin user and their organization
  SELECT ur.user_id, om.org_id
  INTO admin_user, admin_org_id
  FROM public.user_roles ur
  LEFT JOIN public.org_members om ON om.user_id = ur.user_id
  WHERE ur.role = 'admin'::app_role
  ORDER BY ur.created_at ASC
  LIMIT 1;

  -- UPSERT do lead a partir de inbox_messages
  INSERT INTO public.leads (client_number, lead_number, lead_name)
  VALUES (NEW.client_number, NEW.lead_number, nullif(NEW.lead_name,''))
  ON CONFLICT (client_number, lead_number) DO UPDATE
    SET lead_name = coalesce(excluded.lead_name, public.leads.lead_name)
  RETURNING id INTO v_lead_id;

  -- Se já existe oportunidade para esse lead, atualiza; senão cria
  INSERT INTO public.opportunities (
    lead_id, 
    user_id, 
    org_id, 
    title, 
    contact, 
    amount, 
    stage, 
    source, 
    notes
  )
  VALUES (
    v_lead_id,
    admin_user,
    admin_org_id,
    'Oportunidade - Lead WhatsApp',
    coalesce(nullif(NEW.lead_name,''), NEW.lead_number),
    0,
    coalesce(nullif(NEW.stage,''), 'Novo'),
    'whatsapp',
    'Criada automaticamente a partir do inbox'
  )
  ON CONFLICT (lead_id) DO UPDATE
    SET contact = coalesce(public.opportunities.contact, excluded.contact),
        stage   = coalesce(excluded.stage, public.opportunities.stage),
        updated_at = now();

  RETURN NEW;
END;
$$;

-- Remove triggers antigos
DROP TRIGGER IF EXISTS trg_inbox_to_opportunity_ins ON public.inbox_messages;
DROP TRIGGER IF EXISTS trg_inbox_to_opportunity_upd ON public.inbox_messages;
DROP TRIGGER IF EXISTS trg_inbox_to_opportunity ON public.inbox_messages;

-- Novo trigger
CREATE TRIGGER trg_inbox_to_lead
AFTER INSERT ON public.inbox_messages
FOR EACH ROW EXECUTE FUNCTION public.fn_inbox_to_lead_and_opportunity();

-- Defaults & segurança
ALTER TABLE public.opportunities
  ALTER COLUMN stage SET DEFAULT 'Novo',
  ALTER COLUMN amount SET DEFAULT 0;