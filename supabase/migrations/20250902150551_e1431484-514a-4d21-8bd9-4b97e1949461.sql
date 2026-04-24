-- Criar tabela para acompanhamento de vendas diárias
CREATE TABLE public.daily_sales (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  total_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Evitar duplicação de registros para o mesmo usuário na mesma data
  UNIQUE(user_id, date)
);

-- Habilitar RLS
ALTER TABLE public.daily_sales ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para usuários visualizarem apenas seus próprios dados
CREATE POLICY "Users can view their own sales data" 
ON public.daily_sales 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sales data" 
ON public.daily_sales 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sales data" 
ON public.daily_sales 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sales data" 
ON public.daily_sales 
FOR DELETE 
USING (auth.uid() = user_id);

-- Política para admin
CREATE POLICY "Admin can manage all sales data" 
ON public.daily_sales 
FOR ALL 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_daily_sales_updated_at
BEFORE UPDATE ON public.daily_sales
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();