-- Create function to auto-approve admin email
CREATE OR REPLACE FUNCTION public.auto_approve_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Auto-approve if email is themidiamkt@gmail.com
  IF NEW.email = 'themidiamkt@gmail.com' THEN
    NEW.aprovado = true;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger to auto-approve admin on insert
DROP TRIGGER IF EXISTS auto_approve_admin_trigger ON public.clientes;
CREATE TRIGGER auto_approve_admin_trigger
  BEFORE INSERT ON public.clientes
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_approve_admin();

-- Create trigger to auto-approve admin on update
DROP TRIGGER IF EXISTS auto_approve_admin_update_trigger ON public.clientes;
CREATE TRIGGER auto_approve_admin_update_trigger
  BEFORE UPDATE ON public.clientes
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_approve_admin();