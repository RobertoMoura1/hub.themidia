-- Corrigir o trigger para funcionar corretamente
-- Separar as operações: BEFORE para nome da empresa, AFTER para cliente_settings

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

-- Remover trigger antigo e criar novos separados
DROP TRIGGER IF EXISTS on_cliente_setup ON public.clientes;

-- Trigger BEFORE INSERT para ajustar nome da empresa
CREATE TRIGGER before_cliente_insert
  BEFORE INSERT OR UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.handle_cliente_nome_empresa();

-- Trigger AFTER INSERT para criar cliente_settings  
CREATE TRIGGER after_cliente_insert
  AFTER INSERT ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.handle_cliente_settings_creation();