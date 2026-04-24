-- Enable RLS on all tables if not already enabled
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cliente_settings ENABLE ROW LEVEL SECURITY;

-- Create admin access policies for all tables
-- Admin can access all data (admin email: themidiamkt@gmail.com)

-- Clientes table policies
CREATE POLICY "Admin can view all clientes" 
ON public.clientes 
FOR SELECT 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can insert clientes" 
ON public.clientes 
FOR INSERT 
WITH CHECK (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can update all clientes" 
ON public.clientes 
FOR UPDATE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can delete all clientes" 
ON public.clientes 
FOR DELETE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Users can view and update their own cliente record
CREATE POLICY "Users can view own cliente" 
ON public.clientes 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own cliente" 
ON public.clientes 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Deals table policies
CREATE POLICY "Admin can view all deals" 
ON public.deals 
FOR SELECT 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can insert deals" 
ON public.deals 
FOR INSERT 
WITH CHECK (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can update all deals" 
ON public.deals 
FOR UPDATE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can delete all deals" 
ON public.deals 
FOR DELETE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Users can view and manage deals for their cliente
CREATE POLICY "Users can view own deals" 
ON public.deals 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = deals.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert own deals" 
ON public.deals 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = deals.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update own deals" 
ON public.deals 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = deals.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete own deals" 
ON public.deals 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = deals.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

-- Opportunities table policies
CREATE POLICY "Admin can view all opportunities" 
ON public.opportunities 
FOR SELECT 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can insert opportunities" 
ON public.opportunities 
FOR INSERT 
WITH CHECK (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can update all opportunities" 
ON public.opportunities 
FOR UPDATE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can delete all opportunities" 
ON public.opportunities 
FOR DELETE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Users can view and manage opportunities for their cliente
CREATE POLICY "Users can view own opportunities" 
ON public.opportunities 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = opportunities.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert own opportunities" 
ON public.opportunities 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = opportunities.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update own opportunities" 
ON public.opportunities 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = opportunities.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete own opportunities" 
ON public.opportunities 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = opportunities.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

-- Cliente settings table policies
CREATE POLICY "Admin can view all cliente_settings" 
ON public.cliente_settings 
FOR SELECT 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can insert cliente_settings" 
ON public.cliente_settings 
FOR INSERT 
WITH CHECK (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can update all cliente_settings" 
ON public.cliente_settings 
FOR UPDATE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Admin can delete all cliente_settings" 
ON public.cliente_settings 
FOR DELETE 
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Users can view and update their own cliente settings
CREATE POLICY "Users can view own cliente_settings" 
ON public.cliente_settings 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = cliente_settings.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update own cliente_settings" 
ON public.cliente_settings 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.clientes 
    WHERE clientes.id = cliente_settings.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);