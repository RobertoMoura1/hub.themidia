-- Drop everything that depends on the old function
DROP TRIGGER IF EXISTS trigger_create_lead_and_opportunity_from_inbox ON inbox_messages CASCADE;
DROP TRIGGER IF EXISTS trigger_create_lead_from_inbox ON inbox_messages CASCADE;
DROP FUNCTION IF EXISTS public.create_lead_from_inbox_message() CASCADE;
DROP FUNCTION IF EXISTS public.create_lead_and_opportunity_from_inbox() CASCADE;

-- Create updated function that creates both lead and opportunity
CREATE OR REPLACE FUNCTION public.create_lead_and_opportunity_from_inbox()
RETURNS TRIGGER AS $$
DECLARE
  clean_number text;
  admin_user uuid;
  admin_org_id uuid;
  existing_lead_id uuid;
  new_lead_id uuid;
BEGIN
  -- Only process inbound messages
  IF NEW.direction = 'inbound' THEN
    -- Clean WhatsApp suffix if present
    clean_number := REPLACE(NEW.lead_number, '@s.whatsapp.net', '');

    -- Get the first admin user and their organization
    SELECT ur.user_id, om.org_id
    INTO admin_user, admin_org_id
    FROM public.user_roles ur
    LEFT JOIN public.org_members om ON om.user_id = ur.user_id
    WHERE ur.role = 'admin'::app_role
    ORDER BY ur.created_at ASC
    LIMIT 1;

    -- Check if lead already exists
    SELECT id INTO existing_lead_id
    FROM public.leads 
    WHERE phone = clean_number
    LIMIT 1;

    IF existing_lead_id IS NULL THEN
      -- Create new lead
      INSERT INTO public.leads (
        name, 
        phone, 
        source, 
        status, 
        user_id, 
        notes
      ) VALUES (
        COALESCE(NEW.lead_name, 'Lead WhatsApp'),
        clean_number,
        'whatsapp',
        'novo',
        admin_user,
        'Criado automaticamente a partir do inbox'
      )
      RETURNING id INTO new_lead_id;
    ELSE
      new_lead_id := existing_lead_id;
    END IF;

    -- Create opportunity automatically (only if we don't already have one for this lead)
    IF NOT EXISTS (
      SELECT 1 FROM public.opportunities 
      WHERE lead_id = new_lead_id
    ) THEN
      INSERT INTO public.opportunities (
        title,
        stage,
        amount,
        user_id,
        org_id,
        lead_id,
        source,
        notes
      ) VALUES (
        'Oportunidade - ' || COALESCE(NEW.lead_name, 'Lead WhatsApp'),
        'novo',
        0,
        admin_user,
        admin_org_id,
        new_lead_id,
        'whatsapp',
        'Criada automaticamente a partir do inbox'
      );
    END IF;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
CREATE TRIGGER trigger_create_lead_and_opportunity_from_inbox
    AFTER INSERT ON inbox_messages
    FOR EACH ROW
    EXECUTE FUNCTION create_lead_and_opportunity_from_inbox();