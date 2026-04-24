-- Criar políticas RLS para as tabelas de dados
-- Política para dados_planilha_faturamento
CREATE POLICY "Admin can view faturamento data" 
ON public.dados_planilha_faturamento 
FOR SELECT 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can insert faturamento data" 
ON public.dados_planilha_faturamento 
FOR INSERT 
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can update faturamento data" 
ON public.dados_planilha_faturamento 
FOR UPDATE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can delete faturamento data" 
ON public.dados_planilha_faturamento 
FOR DELETE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Política para dados_planilha_metaads
CREATE POLICY "Admin can view metaads data" 
ON public.dados_planilha_metaads 
FOR SELECT 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can insert metaads data" 
ON public.dados_planilha_metaads 
FOR INSERT 
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can update metaads data" 
ON public.dados_planilha_metaads 
FOR UPDATE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can delete metaads data" 
ON public.dados_planilha_metaads 
FOR DELETE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);