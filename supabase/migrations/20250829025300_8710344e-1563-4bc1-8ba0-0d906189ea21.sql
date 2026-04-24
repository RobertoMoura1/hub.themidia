-- Create function to automatically create leads from inbox messages
CREATE OR REPLACE FUNCTION public.create_lead_from_inbox_message()
RETURNS TRIGGER AS $$
BEGIN
  -- Only process inbound messages
  IF NEW.direction = 'inbound' THEN
    -- Check if a lead with this phone number already exists
    IF NOT EXISTS (
      SELECT 1 FROM public.leads 
      WHERE phone = NEW.lead_number
    ) THEN
      -- Create new lead from the inbox message
      INSERT INTO public.leads (
        name,
        phone,
        source,
        status,
        user_id,
        notes
      ) VALUES (
        COALESCE(NEW.lead_name, 'Lead WhatsApp'),
        NEW.lead_number,
        'whatsapp',
        'novo',
        null, -- Since inbox messages don't have user_id, we'll set it to null
        'Criado automaticamente a partir do inbox'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to run the function after inserting new inbox messages
CREATE TRIGGER trigger_create_lead_from_inbox
  AFTER INSERT ON public.inbox_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.create_lead_from_inbox_message();