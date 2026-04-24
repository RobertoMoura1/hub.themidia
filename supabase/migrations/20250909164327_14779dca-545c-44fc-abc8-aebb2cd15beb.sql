-- Primeiro remover o trigger duplicado e criar as constraints necessárias
DROP TRIGGER IF EXISTS handle_new_user_trigger ON auth.users;

-- Verificar e criar constraints únicas que estão faltando
-- Para a tabela clientes (user_id deve ser único)
ALTER TABLE public.clientes 
DROP CONSTRAINT IF EXISTS clientes_user_id_unique;

ALTER TABLE public.clientes 
ADD CONSTRAINT clientes_user_id_unique UNIQUE (user_id);

-- Para a tabela user_roles (combinação user_id + role deve ser única)
ALTER TABLE public.user_roles 
DROP CONSTRAINT IF EXISTS user_roles_user_id_role_unique;

ALTER TABLE public.user_roles 
ADD CONSTRAINT user_roles_user_id_role_unique UNIQUE (user_id, role);

-- Para a tabela profiles (user_id deve ser único)
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_user_id_unique;

ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_user_id_unique UNIQUE (user_id);

-- Agora recriar a função simplificada
CREATE OR REPLACE FUNCTION public.handle_new_user_simple()
RETURNS TRIGGER AS $$
BEGIN
  -- Inserir no profiles primeiro
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (
    NEW.id, 
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Inserir role do usuário
  IF NEW.email = 'themidiamkt@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'user'::app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  -- Inserir no clientes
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
    COALESCE(
      NEW.raw_user_meta_data->>'company',
      split_part(NEW.email, '@', 1)
    ),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'outro',
    CASE WHEN NEW.email = 'themidiamkt@gmail.com' THEN true ELSE false END,
    now(),
    now()
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Criar o trigger
CREATE TRIGGER handle_new_user_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user_simple();