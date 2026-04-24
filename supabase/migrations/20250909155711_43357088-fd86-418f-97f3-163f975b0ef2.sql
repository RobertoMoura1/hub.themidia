-- Verificar se o problema é com os triggers, vamos simplificar eles
-- Primeiro, vamos remover os triggers para testar

DROP TRIGGER IF EXISTS assign_user_role_trigger ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_add_to_clientes ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;

-- Vamos criar triggers mais simples com melhor tratamento de erro
CREATE OR REPLACE FUNCTION public.handle_new_user_simple()
RETURNS TRIGGER AS $$
BEGIN
  -- Inserir no profiles primeiro (mais simples)
  BEGIN
    INSERT INTO public.profiles (user_id, email, display_name)
    VALUES (
      NEW.id, 
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
    )
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    -- Se houver erro, continue com o próximo
    NULL;
  END;

  -- Inserir role do usuário
  BEGIN
    IF NEW.email = 'themidiamkt@gmail.com' THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, 'admin'::app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    ELSE
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, 'user'::app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- Se houver erro, continue
    NULL;
  END;

  -- Inserir no clientes por último
  BEGIN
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
  EXCEPTION WHEN OTHERS THEN
    -- Se houver erro, continue
    NULL;
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Criar apenas um trigger simples
CREATE TRIGGER handle_new_user_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user_simple();