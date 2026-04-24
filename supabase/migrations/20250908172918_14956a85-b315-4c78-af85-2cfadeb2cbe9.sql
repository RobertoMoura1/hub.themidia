-- Ajustar políticas RLS para sistema multilogin
-- Cada cliente só vê seus próprios dados

-- 1. Atualizar políticas da tabela daily_sales
DROP POLICY IF EXISTS "Allow all for authenticated users" ON daily_sales;

CREATE POLICY "Users can only access their own daily sales"
ON daily_sales FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 2. Atualizar políticas da tabela content_calendar  
DROP POLICY IF EXISTS "Allow all for authenticated users" ON content_calendar;

CREATE POLICY "Users can only access their own content calendar"
ON content_calendar FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 3. Atualizar políticas da tabela leads
DROP POLICY IF EXISTS "Allow all for authenticated users" ON leads;

CREATE POLICY "Users can only access their own leads"
ON leads FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 4. Atualizar políticas da tabela opportunities
DROP POLICY IF EXISTS "Allow all for authenticated users" ON opportunities;

CREATE POLICY "Users can only access their own opportunities"
ON opportunities FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 5. Atualizar políticas da tabela opportunity_stage_history
DROP POLICY IF EXISTS "Allow all for authenticated users" ON opportunity_stage_history;

CREATE POLICY "Users can only access their own opportunity history"
ON opportunity_stage_history FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM opportunities o 
    WHERE o.id = opportunity_stage_history.opportunity_id 
    AND o.user_id = auth.uid()
  )
);

-- 6. Atualizar políticas da tabela stage_configs
DROP POLICY IF EXISTS "Allow all for authenticated users" ON stage_configs;

CREATE POLICY "Users can only access their own stage configs"
ON stage_configs FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 7. Atualizar políticas da tabela org_members
DROP POLICY IF EXISTS "Allow all for authenticated users" ON org_members;

CREATE POLICY "Users can only access organizations they belong to"
ON org_members FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 8. Atualizar políticas da tabela organizations
DROP POLICY IF EXISTS "Allow all for authenticated users" ON organizations;

CREATE POLICY "Users can only access their organizations"
ON organizations FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM org_members om 
    WHERE om.org_id = organizations.id 
    AND om.user_id = auth.uid()
  )
);

-- 9. Atualizar políticas da tabela user_roles
DROP POLICY IF EXISTS "Allow all for authenticated users" ON user_roles;

CREATE POLICY "Users can only access their own roles"
ON user_roles FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 10. Atualizar políticas da tabela cliente_settings para filtrar por cliente logado
DROP POLICY IF EXISTS "Allow all for authenticated users" ON cliente_settings;

CREATE POLICY "Users can only access their own client settings"
ON cliente_settings FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM clientes c 
    WHERE c.id = cliente_settings.cliente_id 
    AND c.user_id = auth.uid()
  )
);

-- Criar função para inserir dados iniciais quando um novo usuário se cadastra
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Criar configurações iniciais de stage para o novo usuário
  INSERT INTO public.stage_configs (user_id, stage_name, stage_color, stage_order)
  VALUES 
    (NEW.id, 'Novo', '#3B82F6', 1),
    (NEW.id, 'Contato Realizado', '#F59E0B', 2),
    (NEW.id, 'Proposta Enviada', '#8B5CF6', 3),
    (NEW.id, 'Negociação', '#EF4444', 4),
    (NEW.id, 'Fechado', '#10B981', 5);

  -- Criar organização padrão para o usuário
  INSERT INTO public.organizations (name)
  VALUES ('Organização de ' || COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email))
  RETURNING id INTO NEW.id; -- usando uma variável temporária
  
  -- Adicionar usuário como membro da organização
  INSERT INTO public.org_members (org_id, user_id, role)
  VALUES (
    (SELECT id FROM organizations WHERE name = 'Organização de ' || COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email) ORDER BY created_at DESC LIMIT 1),
    NEW.id,
    'owner'
  );

  RETURN NEW;
END;
$$;

-- Criar trigger para executar a função quando um usuário é criado
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Inserir usuário admin padrão se não existir
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'admin'::app_role
FROM auth.users u
WHERE u.email = 'themidiamkt@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;