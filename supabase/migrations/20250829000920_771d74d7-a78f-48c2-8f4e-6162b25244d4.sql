-- Enable RLS on all tables if not already enabled
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cliente_settings ENABLE ROW LEVEL SECURITY;

-- Create admin access policies for clientes table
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

-- Admin policies for deals (deals use user_id, not cliente_id)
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

-- Admin policies for opportunities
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

-- Admin policies for cliente_settings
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