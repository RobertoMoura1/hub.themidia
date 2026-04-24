-- Remover todos os triggers existentes relacionados aos clientes
DROP TRIGGER IF EXISTS before_cliente_insert ON public.clientes;
DROP TRIGGER IF EXISTS after_cliente_insert ON public.clientes;
DROP TRIGGER IF EXISTS on_cliente_setup ON public.clientes;

-- Criar novas funções corrigidas
CREATE OR REPLACE FUNCTION public.handle_cliente_nome_empresa()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Se nome_empresa não foi fornecido ou está vazio, extrair do email
  IF NEW.nome_empresa IS NULL OR NEW.nome_empresa = '' OR NEW.nome_empresa = 'Empresa não informada' THEN
    NEW.nome_empresa := COALESCE(split_part(NEW.email, '@', 1), 'Empresa não informada');
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_cliente_settings_creation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Criar configurações do cliente após a inserção
  INSERT INTO public.cliente_settings (cliente_id)
  VALUES (NEW.id)
  ON CONFLICT (cliente_id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Criar novos triggers com nomes únicos
CREATE TRIGGER cliente_nome_empresa_trigger
  BEFORE INSERT OR UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.handle_cliente_nome_empresa();

CREATE TRIGGER cliente_settings_creation_trigger
  AFTER INSERT ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.handle_cliente_settings_creation();

-- Criar entradas em cliente_settings para clientes existentes que não têm
INSERT INTO public.cliente_settings (cliente_id)
SELECT c.id
FROM public.clientes c
LEFT JOIN public.cliente_settings cs ON c.id = cs.cliente_id
WHERE cs.cliente_id IS NULL;