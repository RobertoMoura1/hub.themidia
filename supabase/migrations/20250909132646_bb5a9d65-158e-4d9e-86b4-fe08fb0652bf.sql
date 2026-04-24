-- Função para extrair nome da empresa do email e criar configurações
CREATE OR REPLACE FUNCTION public.handle_cliente_setup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Se nome_empresa não foi fornecido ou está vazio, extrair do email
  IF NEW.nome_empresa IS NULL OR NEW.nome_empresa = '' OR NEW.nome_empresa = 'Empresa não informada' THEN
    NEW.nome_empresa := COALESCE(split_part(NEW.email, '@', 1), 'Empresa não informada');
  END IF;
  
  -- Após inserir o cliente, criar as configurações automaticamente
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.cliente_settings (cliente_id)
    VALUES (NEW.id)
    ON CONFLICT (cliente_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Criar trigger para executar a função antes de inserir/atualizar clientes
DROP TRIGGER IF EXISTS on_cliente_setup ON public.clientes;
CREATE TRIGGER on_cliente_setup
  BEFORE INSERT OR UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.handle_cliente_setup();

-- Atualizar função existente para usar o nome antes do @ também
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
$$;