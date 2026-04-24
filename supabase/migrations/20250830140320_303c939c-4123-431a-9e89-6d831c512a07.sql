-- 1) Preparar chave única de integração
-- opportunities: coluna para amarrar com a conversa/lead
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS external_key text;

-- evita duplicar oportunidades para o mesmo lead
CREATE UNIQUE INDEX IF NOT EXISTS uniq_opps_external_key
  ON public.opportunities (external_key);

-- 2) Função que cria/atualiza oportunidade ao receber lead/mensagem
CREATE OR REPLACE FUNCTION public.fn_upsert_opportunity_from_inbox()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_external_key text;
  v_contact text;
  v_stage text;
  admin_user uuid;
  admin_org_id uuid;
BEGIN
  -- Monta uma chave única para a oportunidade
  v_external_key := coalesce(NEW.lead_number, '') || '|' || coalesce(NEW.client_number, '');

  -- Nome do contato: prioriza lead_name; se não tiver, usa o número
  v_contact := nullif(NEW.lead_name, '');
  IF v_contact IS NULL THEN
    v_contact := coalesce(NEW.lead_number, NEW.client_number);
  END IF;

  -- Stage: se vier do inbox_messages usa; senão, cai em 'Novo'
  v_stage := coalesce(nullif(NEW.stage, ''), 'Novo');

  -- Get the first admin user and their organization
  SELECT ur.user_id, om.org_id
  INTO admin_user, admin_org_id
  FROM public.user_roles ur
  LEFT JOIN public.org_members om ON om.user_id = ur.user_id
  WHERE ur.role = 'admin'::app_role
  ORDER BY ur.created_at ASC
  LIMIT 1;

  -- Se não existe oportunidade para esse lead, cria
  IF NOT EXISTS (
    SELECT 1 FROM public.opportunities o
    WHERE o.external_key = v_external_key
  ) THEN
    INSERT INTO public.opportunities (
      external_key,
      user_id,
      org_id,
      title,
      company,
      contact,
      amount,
      stage,
      source,
      notes
    ) VALUES (
      v_external_key,
      admin_user,
      admin_org_id,
      'Oportunidade - Lead WhatsApp',
      null,
      v_contact,
      0,
      v_stage,
      'whatsapp',
      'Criada automaticamente a partir do inbox'
    );
  ELSE
    -- Já existe? Atualiza dados úteis (ex.: stage e contact)
    UPDATE public.opportunities
       SET contact = coalesce(public.opportunities.contact, v_contact),
           stage   = coalesce(v_stage, public.opportunities.stage),
           updated_at = now()
     WHERE external_key = v_external_key;
  END IF;

  RETURN NEW;
END;
$$;

-- 3) Triggers (insert e mudanças relevantes)
-- Quando chegar uma nova mensagem/lead, cria/atualiza a oportunidade
DROP TRIGGER IF EXISTS trg_inbox_to_opportunity_ins ON public.inbox_messages;
CREATE TRIGGER trg_inbox_to_opportunity_ins
AFTER INSERT ON public.inbox_messages
FOR EACH ROW EXECUTE FUNCTION public.fn_upsert_opportunity_from_inbox();

-- (Opcional) se o stage do lead mudar no inbox_messages, reflita na oportunidade
DROP TRIGGER IF EXISTS trg_inbox_to_opportunity_upd ON public.inbox_messages;
CREATE TRIGGER trg_inbox_to_opportunity_upd
AFTER UPDATE OF stage, lead_name ON public.inbox_messages
FOR EACH ROW WHEN (NEW.stage IS DISTINCT FROM OLD.stage OR NEW.lead_name IS DISTINCT FROM OLD.lead_name)
EXECUTE FUNCTION public.fn_upsert_opportunity_from_inbox();

-- 4) Defaults e validade do pipeline (recomendado)
ALTER TABLE public.opportunities
  ALTER COLUMN stage SET DEFAULT 'Novo',
  ALTER COLUMN amount SET DEFAULT 0;

-- (Opcional) trava valores aceitos para evitar erro de digitação
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_name = 'opportunities_stage_check'
  ) THEN
    ALTER TABLE public.opportunities
    ADD CONSTRAINT opportunities_stage_check
    CHECK (stage IN ('Novo','Qualificado','Proposta','Negociação','Ganho','Perdido','Fechado'));
  END IF;
END$$;