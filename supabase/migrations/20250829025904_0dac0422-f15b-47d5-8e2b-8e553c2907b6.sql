-- Fix: recreate function/trigger to create leads from inbound inbox messages
-- - Cleans WhatsApp suffix
-- - Uses SECURITY INVOKER and sets stable search_path
-- - Ensures user_id is set (defaults to first admin from user_roles)

-- Drop existing trigger to avoid duplicates
DROP TRIGGER IF EXISTS trigger_create_lead_from_inbox ON public.inbox_messages;

-- Recreate function
CREATE OR REPLACE FUNCTION public.create_lead_from_inbox_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  clean_number text;
  admin_user uuid;
BEGIN
  -- Only process inbound messages
  IF NEW.direction = 'inbound' THEN
    -- Clean WhatsApp suffix if present
    clean_number := REPLACE(NEW.lead_number, '@s.whatsapp.net', '');

    -- Create lead only if it doesn't exist yet
    IF NOT EXISTS (
      SELECT 1 FROM public.leads WHERE phone = clean_number
    ) THEN
      -- Fallback user_id: pick the first admin user if available
      SELECT ur.user_id
      INTO admin_user
      FROM public.user_roles ur
      WHERE ur.role = 'admin'::app_role
      ORDER BY ur.created_at ASC
      LIMIT 1;

      INSERT INTO public.leads (
        name, phone, source, status, user_id, notes
      ) VALUES (
        COALESCE(NEW.lead_name, 'Lead WhatsApp'),
        clean_number,
        'whatsapp',
        'novo',
        admin_user,
        'Criado automaticamente a partir do inbox'
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER trigger_create_lead_from_inbox
AFTER INSERT ON public.inbox_messages
FOR EACH ROW
EXECUTE FUNCTION public.create_lead_from_inbox_message();