-- Create opportunities table
CREATE TABLE public.opportunities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  company TEXT,
  contact TEXT,
  amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  stage TEXT NOT NULL CHECK (stage IN ('Novo', 'Qualificado', 'Proposta', 'Negociação', 'Ganho', 'Perdido')),
  probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  expected_date DATE,
  source TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create deals table for completed deals
CREATE TABLE public.deals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  opportunity_id UUID REFERENCES public.opportunities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('won', 'lost')),
  closed_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

-- Create policies for opportunities
CREATE POLICY "Users can view their own opportunities" 
ON public.opportunities 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own opportunities" 
ON public.opportunities 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own opportunities" 
ON public.opportunities 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own opportunities" 
ON public.opportunities 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create policies for deals
CREATE POLICY "Users can view their own deals" 
ON public.deals 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own deals" 
ON public.deals 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own deals" 
ON public.deals 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own deals" 
ON public.deals 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_opportunities_user_id ON public.opportunities(user_id);
CREATE INDEX idx_opportunities_stage ON public.opportunities(stage);
CREATE INDEX idx_opportunities_created_at ON public.opportunities(created_at);
CREATE INDEX idx_deals_user_id ON public.deals(user_id);
CREATE INDEX idx_deals_opportunity_id ON public.deals(opportunity_id);
CREATE INDEX idx_deals_closed_date ON public.deals(closed_date);

-- Insert sample data for testing
INSERT INTO public.opportunities (user_id, title, company, contact, amount, stage, probability, expected_date, source, notes) VALUES
('00000000-0000-0000-0000-000000000000', 'Consultoria Digital Marketing', 'TechStart Ltda', 'Carlos Silva', 15000, 'Novo', 20, '2024-02-15', 'Website', 'Interessado em consultoria'),
('00000000-0000-0000-0000-000000000000', 'Plataforma E-commerce', 'Loja Virtual SA', 'Ana Santos', 45000, 'Novo', 30, '2024-02-20', 'Indicação', 'Precisa de plataforma completa'),
('00000000-0000-0000-0000-000000000000', 'Sistema CRM Personalizado', 'Vendas Corp', 'João Pedro', 25000, 'Qualificado', 50, '2024-02-10', 'LinkedIn', 'Em processo de qualificação'),
('00000000-0000-0000-0000-000000000000', 'Automação de Processos', 'Industrial Tech', 'Maria Costa', 35000, 'Proposta', 70, '2024-02-05', 'Facebook Ads', 'Proposta enviada'),
('00000000-0000-0000-0000-000000000000', 'App Mobile Corporativo', 'Mobile Solutions', 'Pedro Lima', 60000, 'Negociação', 80, '2024-01-30', 'Google Ads', 'Negociando valores'),
('00000000-0000-0000-0000-000000000000', 'Dashboard Analytics', 'Data Corp', 'Lucas Oliveira', 20000, 'Ganho', 100, '2024-01-25', 'Referência', 'Deal fechado'),
('00000000-0000-0000-0000-000000000000', 'Portal Institucional', 'Empresa XYZ', 'Fernanda Rocha', 12000, 'Perdido', 0, '2024-01-20', 'Cold Email', 'Cliente desistiu');

-- Insert corresponding deals for won/lost opportunities
INSERT INTO public.deals (opportunity_id, user_id, amount, status, closed_date) 
SELECT id, user_id, amount, 'won', '2024-01-25' 
FROM public.opportunities 
WHERE stage = 'Ganho';

INSERT INTO public.deals (opportunity_id, user_id, amount, status, closed_date) 
SELECT id, user_id, amount, 'lost', '2024-01-20' 
FROM public.opportunities 
WHERE stage = 'Perdido';