-- Criar política para restringir acesso apenas a usuários aprovados
-- Primeiro, remover a política atual muito permissiva
DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.clientes;

-- Criar nova política que só permite acesso para usuários aprovados
CREATE POLICY "Only approved clients can access" 
ON public.clientes 
FOR ALL 
USING (aprovado = true AND auth.uid() = user_id)
WITH CHECK (aprovado = true AND auth.uid() = user_id);

-- Política para admins gerenciarem todos os clientes
CREATE POLICY "Admins can manage all clients" 
ON public.clientes 
FOR ALL 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text)
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Política para permitir inserção de novos cadastros (não aprovados ainda)
CREATE POLICY "Allow signup for new users" 
ON public.clientes 
FOR INSERT 
WITH CHECK (auth.uid() = user_id AND aprovado = false);