-- Criar trigger para sincronização automática usando lead_number como referência única
-- Remove triggers antigos que podem criar conflito
DROP TRIGGER IF EXISTS tr_inbox_to_lead_and_opportunity ON inbox_messages;
DROP TRIGGER IF EXISTS tr_upsert_opportunity_from_inbox ON inbox_messages;

-- Criar função para sincronização usando lead_number como chave única
CREATE OR REPLACE FUNCTION public.sync_inbox_to_crm_by_lead_number()
RETURNS TRIGGER AS $$
DECLARE
  v_lead_id uuid;
  v_opportunity_id uuid;
  v_admin_user_id uuid;
  v_admin_org_id uuid;
  v_clean_number text;
  v_lead_name text;
  v_stage text;
BEGIN
  -- Só processar mensagens inbound
  IF NEW.direction != 'inbound' THEN
    RETURN NEW;
  END IF;

  -- Limpar número WhatsApp
  v_clean_number := REPLACE(NEW.lead_number, '@s.whatsapp.net', '');
  v_lead_name := COALESCE(NULLIF(NEW.lead_name, ''), v_clean_number, 'Lead WhatsApp');
  v_stage := COALESCE(NULLIF(NEW.stage, ''), 'Novo');

  -- Obter usuário admin e organização
  SELECT ur.user_id, om.org_id
  INTO v_admin_user_id, v_admin_org_id
  FROM public.user_roles ur
  LEFT JOIN public.org_members om ON om.user_id = ur.user_id
  WHERE ur.role = 'admin'::app_role
  ORDER BY ur.created_at ASC
  LIMIT 1;

  -- Buscar ou criar lead usando lead_number como chave única
  SELECT id INTO v_lead_id
  FROM public.leads
  WHERE lead_number = NEW.lead_number
  LIMIT 1;

  IF v_lead_id IS NULL THEN
    -- Criar novo lead
    INSERT INTO public.leads (
      name,
      phone,
      lead_number,
      lead_name,
      client_number,
      source,
      status,
      user_id,
      notes
    ) VALUES (
      v_lead_name,
      v_clean_number,
      NEW.lead_number,
      v_lead_name,
      NEW.client_number,
      'whatsapp',
      'novo',
      v_admin_user_id,
      'Criado automaticamente a partir do inbox'
    )
    RETURNING id INTO v_lead_id;
  ELSE
    -- Atualizar lead existente com informações mais recentes
    UPDATE public.leads
    SET 
      name = CASE 
        WHEN v_lead_name != 'Lead WhatsApp' AND v_lead_name != v_clean_number 
        THEN v_lead_name 
        ELSE name 
      END,
      lead_name = CASE 
        WHEN v_lead_name != 'Lead WhatsApp' AND v_lead_name != v_clean_number 
        THEN v_lead_name 
        ELSE lead_name 
      END,
      phone = COALESCE(phone, v_clean_number),
      client_number = COALESCE(client_number, NEW.client_number),
      updated_at = now()
    WHERE id = v_lead_id;
  END IF;

  -- Buscar oportunidade existente para este lead
  SELECT id INTO v_opportunity_id
  FROM public.opportunities
  WHERE lead_id = v_lead_id
  LIMIT 1;

  IF v_opportunity_id IS NULL THEN
    -- Criar nova oportunidade
    INSERT INTO public.opportunities (
      title,
      contact,
      stage,
      amount,
      lead_id,
      user_id,
      org_id,
      source,
      notes
    ) VALUES (
      'Oportunidade - ' || v_lead_name,
      v_lead_name,
      v_stage,
      0,
      v_lead_id,
      v_admin_user_id,
      v_admin_org_id,
      'whatsapp',
      'Criada automaticamente a partir do inbox'
    );
  ELSE
    -- Atualizar oportunidade existente
    UPDATE public.opportunities
    SET 
      contact = CASE 
        WHEN v_lead_name != 'Lead WhatsApp' AND v_lead_name != v_clean_number 
        THEN v_lead_name 
        ELSE contact 
      END,
      title = CASE 
        WHEN v_lead_name != 'Lead WhatsApp' AND v_lead_name != v_clean_number 
        THEN 'Oportunidade - ' || v_lead_name 
        ELSE title 
      END,
      stage = COALESCE(NULLIF(NEW.stage, ''), stage),
      updated_at = now()
    WHERE id = v_opportunity_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Criar trigger para executar a função
CREATE TRIGGER tr_sync_inbox_to_crm_by_lead_number
  AFTER INSERT OR UPDATE ON public.inbox_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_inbox_to_crm_by_lead_number();

-- Adicionar índice único no lead_number para performance
CREATE INDEX IF NOT EXISTS idx_leads_lead_number ON public.leads(lead_number);
CREATE INDEX IF NOT EXISTS idx_opportunities_lead_id ON public.opportunities(lead_id);