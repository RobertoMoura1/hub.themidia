-- Create clientes table
CREATE TABLE public.clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_empresa TEXT NOT NULL,
  tipo_negocio TEXT CHECK (tipo_negocio IN ('ecommerce', 'servico', 'outro')) NOT NULL,
  responsavel TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT,
  site TEXT,
  aprovado BOOLEAN DEFAULT false,
  observacoes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create cliente_settings table
CREATE TABLE public.cliente_settings (
  cliente_id UUID PRIMARY KEY REFERENCES public.clientes(id) ON DELETE CASCADE,
  webhook_analise_conversa TEXT,
  webhook_eventos_trafego TEXT,
  whatsapp_webhook TEXT,
  url_planilha_investimento TEXT,
  url_calendario_editorial TEXT,
  tipo_dashboard TEXT CHECK (tipo_dashboard IN ('ecommerce', 'padrao')) DEFAULT 'padrao',
  calendario_ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cliente_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for clientes
CREATE POLICY "Admin can view all clients" ON public.clientes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE auth.users.id = auth.uid() 
      AND auth.users.email = 'themidiamkt@gmail.com'
    )
  );

CREATE POLICY "Users can view their own client data" ON public.clientes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Anyone can create client record" ON public.clientes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin can update clients" ON public.clientes
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE auth.users.id = auth.uid() 
      AND auth.users.email = 'themidiamkt@gmail.com'
    )
  );

CREATE POLICY "Admin can delete clients" ON public.clientes
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE auth.users.id = auth.uid() 
      AND auth.users.email = 'themidiamkt@gmail.com'
    )
  );

-- RLS Policies for cliente_settings
CREATE POLICY "Admin can manage all client settings" ON public.cliente_settings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE auth.users.id = auth.uid() 
      AND auth.users.email = 'themidiamkt@gmail.com'
    )
  );

CREATE POLICY "Users can view their own settings" ON public.cliente_settings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.clientes 
      WHERE clientes.id = cliente_settings.cliente_id 
      AND clientes.user_id = auth.uid()
    )
  );

-- Create triggers for updated_at
CREATE TRIGGER update_clientes_updated_at
  BEFORE UPDATE ON public.clientes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_cliente_settings_updated_at
  BEFORE UPDATE ON public.cliente_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to automatically create client settings when client is approved
CREATE OR REPLACE FUNCTION public.create_client_settings()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.aprovado = true AND OLD.aprovado = false THEN
    INSERT INTO public.cliente_settings (cliente_id)
    VALUES (NEW.id)
    ON CONFLICT (cliente_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_client_approved
  AFTER UPDATE ON public.clientes
  FOR EACH ROW
  EXECUTE FUNCTION public.create_client_settings();