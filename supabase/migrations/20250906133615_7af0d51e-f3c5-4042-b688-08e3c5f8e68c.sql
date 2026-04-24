-- Primeiro, vamos limpar duplicatas existentes
-- Manter apenas uma oportunidade por lead_id quando houver duplicatas
DELETE FROM public.opportunities 
WHERE id NOT IN (
    SELECT DISTINCT ON (lead_id) id 
    FROM public.opportunities 
    WHERE lead_id IS NOT NULL
    ORDER BY lead_id, created_at DESC
);

-- Atualizar função para criar/atualizar oportunidades automaticamente
CREATE OR REPLACE FUNCTION public.create_lead_and_opportunity_from_inbox()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  clean_number text;
  admin_user uuid;
  admin_org_id uuid;
  existing_lead_id uuid;
  new_lead_id uuid;
  existing_opportunity_id uuid;
  lead_display_name text;
BEGIN
  -- Only process inbound messages
  IF NEW.direction = 'inbound' THEN
    -- Clean WhatsApp suffix if present
    clean_number := REPLACE(NEW.lead_number, '@s.whatsapp.net', '');
    
    -- Determine display name priority: lead_name > clean_number
    lead_display_name := COALESCE(NULLIF(NEW.lead_name, ''), clean_number, 'Lead WhatsApp');

    -- Get the first admin user and their organization
    SELECT ur.user_id, om.org_id
    INTO admin_user, admin_org_id
    FROM public.user_roles ur
    LEFT JOIN public.org_members om ON om.user_id = ur.user_id
    WHERE ur.role = 'admin'::app_role
    ORDER BY ur.created_at ASC
    LIMIT 1;

    -- Check if lead already exists by phone
    SELECT id INTO existing_lead_id
    FROM public.leads 
    WHERE phone = clean_number
    LIMIT 1;

    IF existing_lead_id IS NULL THEN
      -- Create new lead with proper name
      INSERT INTO public.leads (
        name, 
        phone, 
        source, 
        status, 
        user_id, 
        notes
      ) VALUES (
        lead_display_name,
        clean_number,
        'whatsapp',
        'novo',
        admin_user,
        'Criado automaticamente a partir do inbox'
      )
      RETURNING id INTO new_lead_id;
    ELSE
      new_lead_id := existing_lead_id;
      
      -- Update existing lead with better name if we have one
      IF NEW.lead_name IS NOT NULL AND NEW.lead_name != '' THEN
        UPDATE public.leads 
        SET name = NEW.lead_name,
            updated_at = now()
        WHERE id = existing_lead_id 
        AND (name IS NULL OR name = 'Lead WhatsApp' OR name = clean_number);
      END IF;
    END IF;

    -- Check if opportunity already exists for this lead
    SELECT id INTO existing_opportunity_id
    FROM public.opportunities 
    WHERE lead_id = new_lead_id
    LIMIT 1;

    IF existing_opportunity_id IS NULL THEN
      -- Create new opportunity with proper contact info
      INSERT INTO public.opportunities (
        title,
        contact,
        stage,
        amount,
        user_id,
        org_id,
        lead_id,
        owner_id,
        source,
        notes
      ) VALUES (
        'Oportunidade - ' || lead_display_name,
        COALESCE(NEW.lead_name, clean_number),
        'Novo',
        0,
        admin_user,
        admin_org_id,
        new_lead_id,
        admin_user,
        'whatsapp',
        'Criada automaticamente a partir do inbox'
      );
    ELSE
      -- Update existing opportunity with better contact info
      UPDATE public.opportunities 
      SET contact = COALESCE(NEW.lead_name, contact),
          title = CASE 
            WHEN NEW.lead_name IS NOT NULL AND NEW.lead_name != '' 
            THEN 'Oportunidade - ' || NEW.lead_name
            ELSE title
          END,
          updated_at = now()
      WHERE id = existing_opportunity_id
      AND (contact IS NULL OR contact = clean_number || '@s.whatsapp.net');
    END IF;

  END IF;

  RETURN NEW;
END;
$function$;

-- Criar trigger se não existir
DROP TRIGGER IF EXISTS create_lead_opportunity_trigger ON public.inbox_messages;
CREATE TRIGGER create_lead_opportunity_trigger
  AFTER INSERT ON public.inbox_messages
  FOR EACH ROW EXECUTE FUNCTION public.create_lead_and_opportunity_from_inbox();

-- Atualizar oportunidades existentes que têm contact em formato de WhatsApp para usar o nome real
UPDATE public.opportunities 
SET contact = (
  SELECT COALESCE(im.lead_name, l.name)
  FROM public.leads l
  LEFT JOIN public.inbox_messages im ON im.lead_number = l.phone || '@s.whatsapp.net'
  WHERE l.id = opportunities.lead_id
  AND im.lead_name IS NOT NULL
  LIMIT 1
)
WHERE contact LIKE '%@s.whatsapp.net'
AND lead_id IS NOT NULL;