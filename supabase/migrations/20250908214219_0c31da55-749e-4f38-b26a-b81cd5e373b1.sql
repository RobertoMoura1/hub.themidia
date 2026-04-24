-- Fix the handle_new_user function to prevent foreign key errors
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  org_id_var uuid;
BEGIN
  -- Create default stage configurations for the new user
  INSERT INTO public.stage_configs (user_id, stage_name, stage_color, stage_order, email_id)
  VALUES 
    (NEW.id, 'Novo', '#3B82F6', 1, NEW.email),
    (NEW.id, 'Contato Realizado', '#F59E0B', 2, NEW.email),
    (NEW.id, 'Proposta Enviada', '#8B5CF6', 3, NEW.email),
    (NEW.id, 'Negociação', '#EF4444', 4, NEW.email),
    (NEW.id, 'Fechado', '#10B981', 5, NEW.email);

  -- Create default organization for the user
  INSERT INTO public.organizations (name)
  VALUES ('Organização de ' || COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email))
  RETURNING id INTO org_id_var;
  
  -- Add user as organization member
  INSERT INTO public.org_members (org_id, user_id, role)
  VALUES (org_id_var, NEW.id, 'owner');

  RETURN NEW;
END;
$function$;

-- Ensure the trigger exists and is properly configured
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Fix RLS policies for tables that need them
CREATE POLICY "Enable insert for authenticated users only" ON public.stage_configs
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable insert for authenticated users only" ON public.organizations
FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "Enable insert for authenticated users only" ON public.org_members
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);