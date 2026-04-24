-- Fix function search path security issue
CREATE OR REPLACE FUNCTION public.create_client_settings()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.aprovado = true AND OLD.aprovado = false THEN
    INSERT INTO public.cliente_settings (cliente_id)
    VALUES (NEW.id)
    ON CONFLICT (cliente_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;