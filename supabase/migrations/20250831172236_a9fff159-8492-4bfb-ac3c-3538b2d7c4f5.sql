-- 1) LEADS: criar/ajustar colunas esperadas pelo trigger
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS client_number text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lead_number   text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lead_name     text;

-- Remove NOT NULL constraint from name column if it exists
ALTER TABLE public.leads ALTER COLUMN name DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_leads_pair
  ON public.leads (client_number, lead_number);

-- 2) INBOX_MESSAGES: garantir campos que o n8n envia
ALTER TABLE public.inbox_messages ADD COLUMN IF NOT EXISTS client_number text;
ALTER TABLE public.inbox_messages ADD COLUMN IF NOT EXISTS lead_number   text;
ALTER TABLE public.inbox_messages ADD COLUMN IF NOT EXISTS lead_name     text;
ALTER TABLE public.inbox_messages ADD COLUMN IF NOT EXISTS direction     text;
ALTER TABLE public.inbox_messages ADD COLUMN IF NOT EXISTS message       text;
ALTER TABLE public.inbox_messages ADD COLUMN IF NOT EXISTS stage         text DEFAULT 'Novo';

-- 3) OPPORTUNITIES: vínculo com o lead (se ainda não fez)
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS lead_id uuid,
  ADD COLUMN IF NOT EXISTS stage text DEFAULT 'Novo',
  ADD COLUMN IF NOT EXISTS amount numeric DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'opportunities_lead_fk') THEN
    ALTER TABLE public.opportunities
      ADD CONSTRAINT opportunities_lead_fk
      FOREIGN KEY (lead_id) REFERENCES public.leads(id)
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END$$;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_opportunities_lead
  ON public.opportunities(lead_id);

-- 4) Trigger (seu funil automático). Recria ajustado:
CREATE OR REPLACE FUNCTION public.fn_inbox_to_lead_and_opportunity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_lead_id uuid;
  v_stage   text := coalesce(nullif(NEW.stage,''), 'Novo');
  v_contact text := coalesce(nullif(NEW.lead_name,''), NEW.lead_number, NEW.client_number);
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

  INSERT INTO public.leads (client_number, lead_number, lead_name, user_id)
  VALUES (NEW.client_number, NEW.lead_number, nullif(NEW.lead_name,''), admin_user)
  ON CONFLICT (client_number, lead_number) DO UPDATE
    SET lead_name = coalesce(excluded.lead_name, public.leads.lead_name)
  RETURNING id INTO v_lead_id;

  INSERT INTO public.opportunities (lead_id, user_id, org_id, title, contact, amount, stage, source, notes)
  VALUES (v_lead_id, admin_user, admin_org_id, 'Oportunidade - Lead WhatsApp', v_contact, 0, v_stage, 'whatsapp', 'Criada automaticamente a partir do inbox')
  ON CONFLICT (lead_id) DO UPDATE
    SET contact = coalesce(public.opportunities.contact, excluded.contact),
        stage   = coalesce(excluded.stage, public.opportunities.stage),
        updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inbox_to_lead ON public.inbox_messages;
CREATE TRIGGER trg_inbox_to_lead
AFTER INSERT ON public.inbox_messages
FOR EACH ROW EXECUTE FUNCTION public.fn_inbox_to_lead_and_opportunity();