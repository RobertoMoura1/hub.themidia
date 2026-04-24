-- Create function to automatically add new users to clientes table
CREATE OR REPLACE FUNCTION public.handle_new_user_to_clientes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Insert new user into clientes table
  INSERT INTO public.clientes (
    user_id,
    email,
    nome_empresa,
    responsavel,
    tipo_negocio,
    aprovado,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'company', 'Empresa não informada'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'outro',  -- Using 'outro' as default since it's allowed by the check constraint
    CASE WHEN NEW.email = 'themidiamkt@gmail.com' THEN true ELSE false END,
    now(),
    now()
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Create trigger to run after user signup
DROP TRIGGER IF EXISTS on_auth_user_created_add_to_clientes ON auth.users;
CREATE TRIGGER on_auth_user_created_add_to_clientes
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user_to_clientes();

-- Add existing user that wasn't added automatically
INSERT INTO public.clientes (
  user_id,
  email,
  nome_empresa,
  responsavel,
  tipo_negocio,
  aprovado,
  created_at,
  updated_at
) 
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'company', 'Empresa não informada'),
  COALESCE(u.raw_user_meta_data->>'full_name', u.email),
  'outro',  -- Using 'outro' as default
  CASE WHEN u.email = 'themidiamkt@gmail.com' THEN true ELSE false END,
  u.created_at,
  now()
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.clientes c WHERE c.user_id = u.id
);